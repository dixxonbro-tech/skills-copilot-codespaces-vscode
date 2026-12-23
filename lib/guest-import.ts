export interface ParsedGuestImportRow {
  name: string;
  email: string;
  phone: string;
  status: 'confirmed' | 'pending' | 'declined' | 'waitlist';
  meal: 'standard' | 'vegetarian' | 'vegan' | 'gluten-free' | 'kosher' | 'halal';
  plus_one: boolean;
  plus_one_name: string;
  table_number?: number;
  group_name: string;
  notes: string;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

function normalizeStatus(raw: string): ParsedGuestImportRow['status'] {
  const s = raw.trim().toLowerCase();
  if (['confirmed', 'yes', 'attending', 'accepted', 'rsvp yes'].includes(s)) return 'confirmed';
  if (['declined', 'no', 'not attending', 'regrets'].includes(s)) return 'declined';
  if (['waitlist', 'waitlisted'].includes(s)) return 'waitlist';
  return 'pending';
}

function normalizeMeal(raw: string): ParsedGuestImportRow['meal'] {
  const m = raw.trim().toLowerCase();
  if (m.includes('vegan')) return 'vegan';
  if (m.includes('veg')) return 'vegetarian';
  if (m.includes('gluten')) return 'gluten-free';
  if (m.includes('kosher')) return 'kosher';
  if (m.includes('halal')) return 'halal';
  return 'standard';
}

export function parseGuestUploadText(raw: string): ParsedGuestImportRow[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    return arr
      .map((item) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        const name = String(rec.name ?? rec.full_name ?? rec.guest ?? '').trim();
        if (!name) return null;
        const emailRaw = String(rec.email ?? '').trim();
        const tbl = Number.parseInt(String(rec.table_number ?? rec.table ?? ''), 10);
        return {
          name,
          email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : '',
          phone: String(rec.phone ?? '').trim(),
          status: normalizeStatus(String(rec.status ?? 'pending')),
          meal: normalizeMeal(String(rec.meal ?? 'standard')),
          plus_one: Boolean(rec.plus_one ?? rec.plusOne),
          plus_one_name: String(rec.plus_one_name ?? rec.plusOneName ?? '').trim(),
          ...(Number.isFinite(tbl) && tbl > 0 ? { table_number: tbl } : {}),
          group_name: String(rec.group_name ?? rec.group ?? 'Imported').trim() || 'Imported',
          notes: String(rec.notes ?? '').trim(),
        } satisfies ParsedGuestImportRow;
      })
      .filter((r): r is ParsedGuestImportRow => r !== null);
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const firstCols = splitDelimitedLine(lines[0], delimiter).map((c) => c.toLowerCase());
  const hasHeader = firstCols.some((c) =>
    ['name', 'guest', 'full name', 'guest name', 'email'].includes(c)
  );

  const headers = hasHeader
    ? firstCols
    : ['name', 'email', 'phone', 'status', 'meal', 'table', '+1', '+1 name', 'group', 'notes'];
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const findCol = (cols: string[], aliases: string[]) => {
    const idx = headers.findIndex((h) => aliases.includes(h.trim().toLowerCase()));
    return idx >= 0 ? (cols[idx] ?? '').trim() : '';
  };

  const out: ParsedGuestImportRow[] = [];
  for (const line of dataLines) {
    const cols = splitDelimitedLine(line, delimiter);
    const name = findCol(cols, ['name', 'full name', 'full_name', 'guest', 'guest name']);
    if (!name) continue;
    const emailRaw = findCol(cols, ['email', 'e-mail', 'email address']);
    const phone = findCol(cols, ['phone', 'mobile', 'cell']);
    const status = normalizeStatus(findCol(cols, ['status', 'rsvp', 'rsvp status']));
    const meal = normalizeMeal(findCol(cols, ['meal', 'diet', 'dietary', 'entree']));
    const tableRaw = findCol(cols, ['table', 'table #', 'table_number', 'table number']);
    const tableNum = Number.parseInt(tableRaw.replace(/[^\d]/g, ''), 10);
    const plusOneRaw = findCol(cols, ['+1', 'plus one', 'plus_one', 'guest+1']).toLowerCase();
    const plusOneName = findCol(cols, ['+1 name', 'plus one name', 'plus_one_name', 'companion']);
    const plus_one =
      ['yes', 'true', '1', 'y'].includes(plusOneRaw) || plusOneName.length > 0;
    const group_name = findCol(cols, ['group', 'group_name', 'party', 'side']) || 'General';
    const notes = findCol(cols, ['notes', 'dietary notes', 'allergies', 'comments']);

    out.push({
      name,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : '',
      phone,
      status,
      meal,
      plus_one,
      plus_one_name: plusOneName,
      ...(Number.isFinite(tableNum) && tableNum > 0 ? { table_number: tableNum } : {}),
      group_name,
      notes,
    });
  }
  return out;
}
