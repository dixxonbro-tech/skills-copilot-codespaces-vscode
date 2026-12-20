/**
 * upQue — iQ Workspace Document, Chart, Slide & Printable Artifact Studio
 *
 * Pure-Node artifact generators (PDF, OOXML DOCX, OOXML PPTX, SVG Chart,
 * Printable Event Flyer, and Printable Pages / ROS / Contracts) with zero
 * native binary or Chromium dependencies so they run cleanly on serverless
 * Vercel and Windows/Linux dev environments alike.
 *
 * Artifacts are persisted per-tenant in MongoDB (`ique_workspace_artifacts`)
 * and linked to `ique_environments` for tenant-isolated listing/downloads.
 */

import { crc32 } from 'node:zlib';
import type { Db } from 'mongodb';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { escapeHtml } from '@/lib/security';

export interface WorkspaceArtifactRecord {
  id: string;
  environment_id: string;
  agency_id: string;
  owner_id: string;
  user_id: string;
  name: string;
  path: string;
  mime_type: string;
  size_bytes: number;
  content_base64: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentSectionInput {
  heading?: string;
  body?: string;
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export function slugifyFilename(title: string, fallback: string, ext: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const base = clean || fallback;
  const safeExt = ext.replace(/^\.+/, '');
  return base.endsWith(`.${safeExt}`) ? base : `${base}.${safeExt}`;
}

function normalizeWorkspacePath(rawFilename: string | undefined, title: string, fallback: string, ext: string): {
  name: string;
  path: string;
} {
  const safeExt = ext.replace(/^\.+/, '');
  let baseName = rawFilename?.trim()
    ? rawFilename.trim().replace(/\\/g, '/').split('/').pop() || ''
    : '';
  baseName = baseName.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/^-+/, '');
  if (!baseName) {
    baseName = slugifyFilename(title, fallback, safeExt);
  }
  if (!baseName.toLowerCase().endsWith(`.${safeExt}`)) {
    baseName = `${baseName.replace(/\.[^.]+$/, '')}.${safeExt}`;
  }
  return { name: baseName, path: `workspace/${baseName}` };
}

// ── Minimal Pure-Node Store ZIP Builder (for .docx & .pptx) ──────────────────

function makeDosDateTime(date = new Date()): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);
  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

export function buildZipBuffer(entries: Array<{ name: string; data: Buffer | string }>): Buffer {
  const { dosTime, dosDate } = makeDosDateTime();
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const checksum = crc32(dataBuf) >>> 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // local file header sig
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0, 6); // flags
    localHeader.writeUInt16LE(0, 8); // compression: 0 (store)
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(dataBuf.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra len

    localParts.push(localHeader, nameBuf, dataBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // central directory sig
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0, 8); // flags
    centralHeader.writeUInt16LE(0, 10); // store
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(dataBuf.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + dataBuf.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, endRecord]);
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ── 1. Binary Adobe PDF Generator (%PDF-1.4) ────────────────────────────────

function toPdfAscii(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfString(text: string): string {
  return toPdfAscii(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = toPdfAscii(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if (!line) {
      line = w;
    } else if (line.length + 1 + w.length <= maxChars) {
      line += ' ' + w;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function buildPdfBuffer(opts: {
  title: string;
  subtitle?: string;
  agencyName?: string;
  sections: DocumentSectionInput[];
}): Buffer {
  interface PdfLine {
    text: string;
    font: 'F1' | 'F2'; // F1 = Helvetica, F2 = Helvetica-Bold
    size: number;
    leading: number;
    indent: number;
    color?: string;
  }

  const lines: PdfLine[] = [];
  lines.push({
    text: opts.agencyName ? `${opts.agencyName.toUpperCase()}  |  UPQUE` : 'UPQUE PRODUCTION DOCUMENT',
    font: 'F2',
    size: 9,
    leading: 16,
    indent: 54,
    color: '0.39 0.40 0.95',
  });

  for (const t of wrapText(opts.title, 55)) {
    lines.push({ text: t, font: 'F2', size: 20, leading: 26, indent: 54, color: '0.07 0.07 0.10' });
  }

  if (opts.subtitle) {
    for (const st of wrapText(opts.subtitle, 82)) {
      lines.push({ text: st, font: 'F1', size: 11, leading: 16, indent: 54, color: '0.35 0.35 0.42' });
    }
  }

  lines.push({ text: `Generated: ${new Date().toISOString().slice(0, 10)}`, font: 'F1', size: 9, leading: 18, indent: 54, color: '0.45 0.45 0.50' });
  lines.push({ text: '________________________________________________________________________________', font: 'F1', size: 9, leading: 18, indent: 54, color: '0.80 0.82 0.88' });

  for (const sec of opts.sections) {
    if (sec.heading) {
      lines.push({ text: '', font: 'F1', size: 10, leading: 8, indent: 54 });
      for (const h of wrapText(sec.heading, 68)) {
        lines.push({ text: h, font: 'F2', size: 13, leading: 18, indent: 54, color: '0.24 0.25 0.72' });
      }
    }
    if (sec.body) {
      for (const para of sec.body.split(/\r?\n/)) {
        if (!para.trim()) {
          lines.push({ text: '', font: 'F1', size: 10, leading: 8, indent: 54 });
          continue;
        }
        for (const w of wrapText(para, 86)) {
          lines.push({ text: w, font: 'F1', size: 10.5, leading: 15, indent: 54, color: '0.12 0.12 0.15' });
        }
      }
    }
    if (sec.bullets?.length) {
      for (const b of sec.bullets) {
        const wrapped = wrapText(`- ${b}`, 82);
        wrapped.forEach((w, idx) => {
          lines.push({
            text: idx === 0 ? w : `  ${w}`,
            font: 'F1',
            size: 10.5,
            leading: 15,
            indent: 64,
            color: '0.12 0.12 0.15',
          });
        });
      }
    }
    if (sec.table && sec.table.headers.length > 0) {
      const hdrLine = sec.table.headers.join('   |   ');
      lines.push({ text: '', font: 'F1', size: 9, leading: 6, indent: 54 });
      for (const hw of wrapText(hdrLine, 84)) {
        lines.push({ text: hw, font: 'F2', size: 9.5, leading: 14, indent: 54, color: '0.10 0.10 0.14' });
      }
      lines.push({ text: '--------------------------------------------------------------------------------', font: 'F1', size: 9, leading: 12, indent: 54, color: '0.65 0.65 0.72' });
      for (const row of sec.table.rows) {
        const rowLine = row.join('   |   ');
        for (const rw of wrapText(rowLine, 86)) {
          lines.push({ text: rw, font: 'F1', size: 9.5, leading: 14, indent: 54, color: '0.18 0.18 0.22' });
        }
      }
    }
  }

  // Paginate across Letter pages (612 x 792 pt)
  const pages: string[][] = [];
  let currentCmds: string[] = [];
  let y = 736;

  for (const line of lines) {
    if (y - line.leading < 54) {
      pages.push(currentCmds);
      currentCmds = [];
      y = 736;
    }
    if (line.text) {
      const color = line.color ?? '0.1 0.1 0.1';
      currentCmds.push(
        `BT /${line.font} ${line.size} Tf ${color} rg 1 0 0 1 ${line.indent} ${y} Tm (${escapePdfString(line.text)}) Tj ET`
      );
    }
    y -= line.leading;
  }
  if (currentCmds.length > 0 || pages.length === 0) {
    pages.push(currentCmds);
  }

  // Assemble PDF objects:
  // 1 = Catalog, 2 = Pages, 3 = Font F1 (Helvetica), 4 = Font F2 (Helvetica-Bold),
  // then for each page i: content stream object + page object
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  // Placeholder slots 1..4
  objects.push(''); // 1: Catalog
  objects.push(''); // 2: Pages
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4

  pages.forEach((cmds, idx) => {
    const streamBody = cmds.join('\n');
    const contentNum = objects.length + 1;
    objects.push(`<< /Length ${Buffer.byteLength(streamBody, 'latin1')} >>\nstream\n${streamBody}\nendstream`);

    const pageNum = objects.length + 1;
    pageObjNums.push(pageNum);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNum} 0 R >>`
    );
    void idx;
  });

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>`;

  let out = '%PDF-1.4\n';
  const offsets: number[] = [0];
  objects.forEach((body, idx) => {
    offsets.push(Buffer.byteLength(out, 'latin1'));
    out += `${idx + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefStart = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objects.length + 1}\n`;
  out += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(out, 'latin1');
}

// ── 2. Word Processor OOXML Generator (.docx) ────────────────────────────────

export function buildDocxBuffer(opts: {
  title: string;
  subtitle?: string;
  agencyName?: string;
  sections: DocumentSectionInput[];
}): Buffer {
  const paragraphs: string[] = [];

  if (opts.agencyName) {
    paragraphs.push(
      `<w:p><w:r><w:rPr><w:b/><w:color w:val="4F46E5"/><w:sz w:val="18"/></w:rPr><w:t>${escapeXml(
        opts.agencyName.toUpperCase()
      )}</w:t></w:r></w:p>`
    );
  }

  paragraphs.push(
    `<w:p><w:r><w:rPr><w:b/><w:sz w:val="40"/><w:color w:val="111827"/></w:rPr><w:t>${escapeXml(
      opts.title
    )}</w:t></w:r></w:p>`
  );

  if (opts.subtitle) {
    paragraphs.push(
      `<w:p><w:r><w:rPr><w:color w:val="4B5563"/><w:sz w:val="22"/></w:rPr><w:t>${escapeXml(
        opts.subtitle
      )}</w:t></w:r></w:p>`
    );
  }

  for (const sec of opts.sections) {
    if (sec.heading) {
      paragraphs.push(
        `<w:p><w:pPr><w:spacing w:before="240" w:after="100"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="312E81"/></w:rPr><w:t>${escapeXml(
          sec.heading
        )}</w:t></w:r></w:p>`
      );
    }
    if (sec.body) {
      for (const line of sec.body.split(/\r?\n/)) {
        if (!line.trim()) continue;
        paragraphs.push(
          `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(
            line
          )}</w:t></w:r></w:p>`
        );
      }
    }
    if (sec.bullets?.length) {
      for (const bullet of sec.bullets) {
        paragraphs.push(
          `<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:after="80"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">•  ${escapeXml(
            bullet
          )}</w:t></w:r></w:p>`
        );
      }
    }
    if (sec.table && sec.table.headers.length > 0) {
      const renderRow = (cells: string[], isHeader: boolean) =>
        `<w:tr>${cells
          .map(
            (c) =>
              `<w:tc><w:tcPr>${isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="EEF2FF"/>' : ''}</w:tcPr><w:p><w:r><w:rPr>${
                isHeader ? '<w:b/><w:color w:val="312E81"/>' : ''
              }<w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${escapeXml(
                c
              )}</w:t></w:r></w:p></w:tc>`
          )
          .join('')}</w:tr>`;

      paragraphs.push(
        `<w:tbl><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/></w:tblBorders></w:tblPr>${renderRow(
          sec.table.headers,
          true
        )}${sec.table.rows.map((r) => renderRow(r, false)).join('')}</w:tbl>`
      );
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr>
  </w:body>
</w:document>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  return buildZipBuffer([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rels },
    { name: 'word/document.xml', data: documentXml },
  ]);
}

// ── 3. PowerPoint Slide Deck OOXML Generator (.pptx) ─────────────────────────

export function buildPptxBuffer(opts: {
  title: string;
  subtitle?: string;
  slides: Array<{ title: string; bullets: string[]; notes?: string }>;
}): Buffer {
  const slideList =
    opts.slides.length > 0
      ? opts.slides
      : [{ title: opts.title, bullets: opts.subtitle ? [opts.subtitle] : ['Prepared with upQue iQ'] }];

  const allSlides = [
    {
      title: opts.title,
      bullets: [opts.subtitle || 'Event Production Deck', `Prepared ${new Date().toISOString().slice(0, 10)} · Powered by upQue`],
      isCover: true,
    },
    ...slideList.map((s) => ({ ...s, isCover: false })),
  ];

  const entries: Array<{ name: string; data: string }> = [];

  const slideOverrides = allSlides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('\n  ');

  entries.push({
    name: '[Content_Types].xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  ${slideOverrides}
</Types>`,
  });

  entries.push({
    name: '_rels/.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`,
  });

  const sldIdLst = allSlides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`)
    .join('');

  entries.push({
    name: 'ppt/presentation.xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdLst}</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`,
  });

  const presRels = allSlides
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    )
    .join('\n  ');

  entries.push({
    name: 'ppt/_rels/presentation.xml.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${presRels}
</Relationships>`,
  });

  entries.push({
    name: 'ppt/slideMasters/slideMaster1.xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`,
  });

  entries.push({
    name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`,
  });

  entries.push({
    name: 'ppt/slideLayouts/slideLayout1.xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`,
  });

  entries.push({
    name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`,
  });

  allSlides.forEach((slide, idx) => {
    const bulletParagraphs = (slide.bullets.length ? slide.bullets : [''])
      .map(
        (b) =>
          `<a:p><a:r><a:rPr lang="en-US" sz="2000"><a:solidFill><a:srgbClr val="E4E4E7"/></a:solidFill></a:rPr><a:t>•  ${escapeXml(
            b
          )}</a:t></a:r></a:p>`
      )
      .join('');

    entries.push({
      name: `ppt/slides/slide${idx + 1}.xml`,
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="0F101A"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="762000" y="${slide.isCover ? '1600000' : '600000'}"/><a:ext cx="10668000" cy="1100000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="${slide.isCover ? '4400' : '3200'}" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:rPr><a:t>${escapeXml(
          slide.title
        )}</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="3" name="Body"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="762000" y="${slide.isCover ? '2900000' : '1900000'}"/><a:ext cx="10668000" cy="4200000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${bulletParagraphs}</p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`,
    });

    entries.push({
      name: `ppt/slides/_rels/slide${idx + 1}.xml.rels`,
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`,
    });
  });

  return buildZipBuffer(entries);
}

// ── 4. Vector SVG Chart & Graph Generator (.svg) ─────────────────────────────

const DEFAULT_CHART_COLORS = ['#6366F1', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899', '#3B82F6', '#14B8A6'];

export function buildChartSvg(opts: {
  title: string;
  subtitle?: string;
  chartType: 'bar' | 'line' | 'pie';
  data: Array<{ label: string; value: number; color?: string }>;
}): string {
  const width = 820;
  const height = 460;
  const items = opts.data.slice(0, 12);
  const maxVal = Math.max(1, ...items.map((d) => Number(d.value) || 0));

  const headerSvg = `
    <text x="40" y="44" fill="#FFFFFF" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="22" font-weight="800">${escapeXml(
      opts.title
    )}</text>
    ${
      opts.subtitle
        ? `<text x="40" y="68" fill="#A1A1AA" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="13">${escapeXml(
            opts.subtitle
          )}</text>`
        : ''
    }`;

  let chartBody = '';
  if (opts.chartType === 'pie' && items.length > 0) {
    const total = Math.max(1, items.reduce((s, d) => s + Math.max(0, Number(d.value) || 0), 0));
    const cx = 240;
    const cy = 260;
    const r = 135;
    let angle = -Math.PI / 2;

    const slices = items.map((d, i) => {
      const val = Math.max(0, Number(d.value) || 0);
      const frac = val / total;
      const sweep = frac * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      const x2 = cx + r * Math.cos(angle + sweep);
      const y2 = cy + r * Math.sin(angle + sweep);
      const largeArc = sweep > Math.PI ? 1 : 0;
      const color = d.color || DEFAULT_CHART_COLORS[i % DEFAULT_CHART_COLORS.length];
      angle += sweep;
      return `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(
        2
      )} ${y2.toFixed(2)} Z" fill="${escapeXml(color)}" stroke="#0F101A" stroke-width="2"/>`;
    });

    const legend = items
      .map((d, i) => {
        const yPos = 135 + i * 26;
        const color = d.color || DEFAULT_CHART_COLORS[i % DEFAULT_CHART_COLORS.length];
        const pct = Math.round(((Math.max(0, Number(d.value) || 0) / total) * 1000)) / 10;
        return `<rect x="440" y="${yPos - 11}" width="12" height="12" rx="3" fill="${escapeXml(color)}"/>
          <text x="462" y="${yPos}" fill="#E4E4E7" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="13">${escapeXml(
            d.label
          )}</text>
          <text x="775" y="${yPos}" text-anchor="end" fill="#A1A1AA" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="13" font-weight="700">${d.value.toLocaleString()} (${pct}%)</text>`;
      })
      .join('\n');

    chartBody = `${slices.join('\n')}<circle cx="${cx}" cy="${cy}" r="62" fill="#0F101A"/>${legend}`;
  } else {
    const plotX = 76;
    const plotY = 104;
    const plotW = 704;
    const plotH = 280;

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((frac) => {
        const y = plotY + plotH - frac * plotH;
        const tickVal = Math.round(maxVal * frac);
        return `<line x1="${plotX}" y1="${y}" x2="${plotX + plotW}" y2="${y}" stroke="#27272A" stroke-dasharray="4 4"/>
          <text x="${plotX - 10}" y="${y + 4}" text-anchor="end" fill="#71717A" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11">${tickVal.toLocaleString()}</text>`;
      })
      .join('\n');

    if (opts.chartType === 'line' && items.length > 0) {
      const stepX = items.length > 1 ? plotW / (items.length - 1) : plotW / 2;
      const pts = items.map((d, i) => {
        const x = items.length > 1 ? plotX + i * stepX : plotX + plotW / 2;
        const y = plotY + plotH - ((Math.max(0, Number(d.value) || 0) / maxVal) * plotH);
        return { x, y, d, i };
      });
      const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const nodes = pts
        .map(
          (p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="#6366F1" stroke="#FFFFFF" stroke-width="2"/>
            <text x="${p.x.toFixed(1)}" y="${(p.y - 12).toFixed(1)}" text-anchor="middle" fill="#E4E4E7" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11" font-weight="700">${p.d.value.toLocaleString()}</text>
            <text x="${p.x.toFixed(1)}" y="${plotY + plotH + 22}" text-anchor="middle" fill="#A1A1AA" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11">${escapeXml(
              p.d.label.slice(0, 14)
            )}</text>`
        )
        .join('\n');
      chartBody = `${gridLines}<polyline fill="none" stroke="#818CF8" stroke-width="3" points="${poly}"/>${nodes}`;
    } else {
      const count = Math.max(1, items.length);
      const slotW = plotW / count;
      const barW = Math.min(64, slotW * 0.62);
      const bars = items
        .map((d, i) => {
          const val = Math.max(0, Number(d.value) || 0);
          const bh = (val / maxVal) * plotH;
          const x = plotX + i * slotW + (slotW - barW) / 2;
          const y = plotY + plotH - bh;
          const color = d.color || DEFAULT_CHART_COLORS[i % DEFAULT_CHART_COLORS.length];
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(
            1
          )}" rx="6" fill="${escapeXml(color)}"/>
            <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle" fill="#E4E4E7" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11" font-weight="700">${val.toLocaleString()}</text>
            <text x="${(x + barW / 2).toFixed(1)}" y="${plotY + plotH + 22}" text-anchor="middle" fill="#A1A1AA" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11">${escapeXml(
              d.label.slice(0, 13)
            )}</text>`;
        })
        .join('\n');
      chartBody = `${gridLines}${bars}`;
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <rect width="${width}" height="${height}" rx="18" fill="#0F101A"/>
  ${headerSvg}
  ${chartBody}
</svg>`;
}

// ── 5. Branded Event Flyer HTML Generator (.html, Print-Ready) ───────────────

export function buildFlyerHtml(opts: {
  title: string;
  subtitle?: string;
  eventDate?: string;
  eventTime?: string;
  venue?: string;
  dressCode?: string;
  rsvpInfo?: string;
  highlights?: string[];
  theme?: 'midnight_gold' | 'editorial_light' | 'indigo_aurora';
  agencyName?: string;
}): string {
  const theme = opts.theme ?? 'indigo_aurora';
  const palette =
    theme === 'midnight_gold'
      ? { bg: '#0b0a09', card: '#14120f', accent: '#f59e0b', text: '#fafaf9', sub: '#d6d3d1', border: '#f59e0b44' }
      : theme === 'editorial_light'
        ? { bg: '#faf8f5', card: '#ffffff', accent: '#4f46e5', text: '#18181b', sub: '#52525b', border: '#e4e4e7' }
        : { bg: '#09090f', card: '#111122', accent: '#6366f1', text: '#ffffff', sub: '#a1a1aa', border: '#6366f14d' };

  const details = [
    opts.eventDate ? { label: 'DATE', val: opts.eventDate } : null,
    opts.eventTime ? { label: 'TIME', val: opts.eventTime } : null,
    opts.venue ? { label: 'VENUE', val: opts.venue } : null,
    opts.dressCode ? { label: 'ATTIRE', val: opts.dressCode } : null,
  ].filter((d): d is { label: string; val: string } => d !== null);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(opts.title)} — Event Flyer</title>
<style>
  @page { size: letter portrait; margin: 0.4in; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: ${palette.bg};
    color: ${palette.text};
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32px 20px;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .flyer {
    width: 100%;
    max-width: 720px;
    border-radius: 28px;
    border: 2px solid ${palette.border};
    background: ${palette.card};
    padding: 52px 44px;
    text-align: center;
    box-shadow: 0 30px 90px rgba(0,0,0,0.45);
  }
  .kicker {
    display: inline-block;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: ${palette.accent};
    border: 1px solid ${palette.border};
    padding: 6px 14px;
    border-radius: 999px;
    margin-bottom: 24px;
  }
  h1 { font-size: 46px; line-height: 1.08; font-weight: 900; letter-spacing: -0.02em; margin-bottom: 14px; }
  .subtitle { font-size: 18px; color: ${palette.sub}; max-width: 520px; margin: 0 auto 36px; line-height: 1.5; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 14px;
    margin-bottom: 32px;
    text-align: left;
  }
  .tile { padding: 14px 16px; border-radius: 14px; border: 1px solid ${palette.border}; }
  .tile-label { font-size: 10px; font-weight: 800; letter-spacing: 0.14em; color: ${palette.accent}; margin-bottom: 4px; }
  .tile-val { font-size: 14px; font-weight: 700; }
  .highlights { list-style: none; margin: 0 auto 32px; max-width: 480px; display: grid; gap: 8px; }
  .highlights li { font-size: 14px; color: ${palette.sub}; padding: 8px 12px; border-radius: 10px; border: 1px solid ${palette.border}; }
  .rsvp {
    display: inline-block;
    background: ${palette.accent};
    color: #fff;
    font-weight: 800;
    font-size: 14px;
    padding: 12px 26px;
    border-radius: 999px;
    margin-top: 8px;
  }
  .footer { margin-top: 32px; font-size: 11px; color: ${palette.sub}; letter-spacing: 0.08em; text-transform: uppercase; }
  .no-print { margin-top: 20px; }
  .print-btn { background: ${palette.accent}; color: #fff; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; }
  @media print { .no-print { display: none; } body { padding: 0; } .flyer { box-shadow: none; } }
</style>
</head>
<body>
  <article class="flyer">
    <div class="kicker">${escapeHtml(opts.agencyName || 'You Are Invited')}</div>
    <h1>${escapeHtml(opts.title)}</h1>
    ${opts.subtitle ? `<p class="subtitle">${escapeHtml(opts.subtitle)}</p>` : ''}
    ${
      details.length > 0
        ? `<div class="grid">${details
            .map(
              (d) =>
                `<div class="tile"><div class="tile-label">${escapeHtml(d.label)}</div><div class="tile-val">${escapeHtml(
                  d.val
                )}</div></div>`
            )
            .join('')}</div>`
        : ''
    }
    ${
      opts.highlights?.length
        ? `<ul class="highlights">${opts.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
        : ''
    }
    ${opts.rsvpInfo ? `<div class="rsvp">${escapeHtml(opts.rsvpInfo)}</div>` : ''}
    <div class="footer">Produced with upQue</div>
  </article>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">Print / Save as Adobe PDF</button>
  </div>
</body>
</html>`;
}

// ── 6. Printable Page / ROS / Contract / Sheet Generator (.html) ─────────────

export function buildPrintablePageHtml(opts: {
  title: string;
  documentType: string;
  agencyName?: string;
  metaPairs?: Array<{ label: string; value: string }>;
  sections: DocumentSectionInput[];
}): string {
  const sectionHtml = opts.sections
    .map((sec) => {
      const parts: string[] = [];
      if (sec.heading) parts.push(`<h2>${escapeHtml(sec.heading)}</h2>`);
      if (sec.body) {
        for (const p of sec.body.split(/\r?\n/)) {
          if (p.trim()) parts.push(`<p>${escapeHtml(p)}</p>`);
        }
      }
      if (sec.bullets?.length) {
        parts.push(`<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`);
      }
      if (sec.table && sec.table.headers.length > 0) {
        parts.push(
          `<table><thead><tr>${sec.table.headers
            .map((h) => `<th>${escapeHtml(h)}</th>`)
            .join('')}</tr></thead><tbody>${sec.table.rows
            .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
            .join('')}</tbody></table>`
        );
      }
      return `<section>${parts.join('')}</section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(opts.title)} — Printable View</title>
<style>
  @page { size: letter; margin: 0.65in; }
  * { box-sizing: border-box; }
  body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #18181b; background: #f4f4f5; padding: 24px; line-height: 1.55; }
  .sheet { max-width: 820px; margin: 0 auto; background: #fff; padding: 44px; border-radius: 14px; box-shadow: 0 8px 30px rgba(0,0,0,0.08); }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #4f46e5; padding-bottom: 16px; margin-bottom: 22px; gap: 16px; }
  .brand { font-size: 11px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #4f46e5; margin-bottom: 6px; }
  h1 { font-size: 26px; font-weight: 800; margin: 0; }
  .badge { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.12em; padding: 4px 10px; border-radius: 999px; background: #eef2ff; color: #3730a3; white-space: nowrap; }
  .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin-bottom: 22px; padding: 12px 14px; background: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; font-size: 12px; }
  .meta-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #71717a; }
  section { margin-bottom: 22px; }
  h2 { font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #4f46e5; margin: 0 0 8px; }
  p { margin: 0 0 8px; font-size: 13px; color: #27272a; }
  ul { margin: 6px 0 12px 20px; font-size: 13px; }
  li { margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
  th { text-align: left; padding: 8px 10px; background: #eef2ff; color: #312e81; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; border-bottom: 1px solid #c7d2fe; }
  td { padding: 8px 10px; border-bottom: 1px solid #e4e4e7; vertical-align: top; }
  .toolbar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 8px; }
  .btn { background: #4f46e5; color: #fff; border: none; padding: 9px 16px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; }
  @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; padding: 0; } .toolbar { display: none; } }
</style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Print / Save as Adobe PDF</button>
  </div>
  <main class="sheet">
    <header class="top">
      <div>
        <div class="brand">${escapeHtml(opts.agencyName || 'upQue Production')}</div>
        <h1>${escapeHtml(opts.title)}</h1>
      </div>
      <span class="badge">${escapeHtml(opts.documentType.replace(/_/g, ' '))}</span>
    </header>
    ${
      opts.metaPairs?.length
        ? `<div class="meta">${opts.metaPairs
            .map(
              (m) =>
                `<div><div class="meta-label">${escapeHtml(m.label)}</div><div><strong>${escapeHtml(
                  m.value
                )}</strong></div></div>`
            )
            .join('')}</div>`
        : ''
    }
    ${sectionHtml}
  </main>
</body>
</html>`;
}

// ── MongoDB Persistence Helpers for Generated Artifacts ───────────────────────

export async function saveWorkspaceArtifact(params: {
  environmentId: string;
  agencyId: string;
  ownerId: string;
  userId: string;
  rawFilename?: string;
  title: string;
  fallbackSlug: string;
  ext: string;
  mimeType: string;
  data: Buffer | string;
  dbOverride?: Db;
}): Promise<{
  environmentId: string;
  name: string;
  path: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const { name, path: artifactPath } = normalizeWorkspacePath(
    params.rawFilename,
    params.title,
    params.fallbackSlug,
    params.ext
  );
  const buf = Buffer.isBuffer(params.data) ? params.data : Buffer.from(params.data, 'utf8');
  const now = new Date().toISOString();

  if (params.dbOverride || isMongoConfigured()) {
    const db = params.dbOverride ?? (await getMongoDb());
    await db.collection('ique_environments').updateOne(
      { environment_id: params.environmentId },
      {
        $set: {
          id: params.environmentId,
          environment_id: params.environmentId,
          agency_id: params.agencyId,
          owner_id: params.ownerId,
          user_id: params.userId,
          agent_id: 'upque-workspace-tools',
          updated_at: now,
        },
        $setOnInsert: { created_at: now },
      },
      { upsert: true }
    );

    await db.collection('ique_workspace_artifacts').updateOne(
      { environment_id: params.environmentId, agency_id: params.agencyId, path: artifactPath },
      {
        $set: {
          id: `${params.environmentId}:${artifactPath}`,
          environment_id: params.environmentId,
          agency_id: params.agencyId,
          owner_id: params.ownerId,
          user_id: params.userId,
          name,
          path: artifactPath,
          mime_type: params.mimeType,
          size_bytes: buf.length,
          content_base64: buf.toString('base64'),
          updated_at: now,
        },
        $setOnInsert: { created_at: now },
      },
      { upsert: true }
    );
  }

  return {
    environmentId: params.environmentId,
    name,
    path: artifactPath,
    mimeType: params.mimeType,
    sizeBytes: buf.length,
  };
}
