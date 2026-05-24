'use client';

import { useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
  Minus, Plus, Type, Image, Divide, Frame, Save, X, ChevronDown,
  Upload, CheckCircle2,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

// ── Fonts ────────────────────────────────────────────────────────────────────
const FONTS = ['Inter', 'Georgia', 'Playfair Display', 'Roboto Mono', 'Lato'] as const;

// ── Colors ───────────────────────────────────────────────────────────────────
const TEXT_COLORS = [
  { name: 'Black',    value: '#111111' },
  { name: 'Dark',     value: '#374151' },
  { name: 'Gray',     value: '#6B7280' },
  { name: 'Indigo',   value: '#4F46E5' },
  { name: 'Emerald',  value: '#059669' },
  { name: 'Rose',     value: '#E11D48' },
  { name: 'Amber',    value: '#D97706' },
  { name: 'White',    value: '#FFFFFF' },
] as const;

// ── Variable tokens ──────────────────────────────────────────────────────────
const VARIABLES = [
  '{{staff_name}}', '{{client_name}}', '{{company_name}}', '{{coordinator_name}}',
  '{{event_name}}', '{{event_date}}', '{{event_time}}', '{{venue}}',
  '{{budget_total}}', '{{client_email}}', '{{date}}', '{{agency_name}}',
];

// ── Pre-built template content ───────────────────────────────────────────────
const TEMPLATE_PRESETS: Record<string, string> = {
  '1': `<h1 style="text-align:center;font-size:24px;margin-bottom:8px;">Standard Wedding Contract</h1>
<p style="text-align:center;color:#6B7280;margin-bottom:24px;">Between {{company_name}} and {{client_name}}</p>
<hr style="margin:16px 0;border-color:#E5E7EB"/>
<p><strong>Event Date:</strong> {{event_date}}</p>
<p><strong>Venue:</strong> {{venue}}</p>
<p><strong>Client:</strong> {{client_name}}</p>
<p><strong>Coordinator:</strong> {{coordinator_name}}</p>
<hr style="margin:16px 0;border-color:#E5E7EB"/>
<h2 style="font-size:16px;margin:16px 0 8px;">Terms &amp; Services</h2>
<p>This agreement is entered into on {{date}} between {{company_name}} ("Agency") and {{client_name}} ("Client") for event coordination services to be rendered on {{event_date}}.</p>
<p style="margin-top:12px;">Total investment for services: <strong>{{budget_total}}</strong></p>
<p style="margin-top:8px;">A non-refundable deposit of 30% is due upon signing this agreement. The remaining balance is due 14 days prior to the event.</p>
<h2 style="font-size:16px;margin:24px 0 8px;">Signatures</h2>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:24px;">
<div><div style="border-top:1px solid #9CA3AF;margin-top:48px;padding-top:8px;"><p>{{client_name}}</p><p style="color:#6B7280;font-size:12px;">Client Signature &amp; Date</p></div></div>
<div><div style="border-top:1px solid #9CA3AF;margin-top:48px;padding-top:8px;"><p>{{coordinator_name}}</p><p style="color:#6B7280;font-size:12px;">Agency Representative &amp; Date</p></div></div>
</div>`,
  '2': `<h1 style="text-align:center;font-size:22px;">INVOICE</h1>
<p style="text-align:center;color:#6B7280;">{{company_name}}</p>
<hr style="margin:16px 0;"/>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0;">
<div><p style="font-size:12px;color:#6B7280;">BILL TO:</p><p><strong>{{client_name}}</strong></p><p>{{client_email}}</p></div>
<div style="text-align:right"><p style="font-size:12px;color:#6B7280;">INVOICE DATE:</p><p>{{date}}</p><p style="font-size:12px;color:#6B7280;margin-top:8px;">EVENT DATE:</p><p>{{event_date}}</p></div>
</div>
<hr style="margin:16px 0;"/>
<table style="width:100%;border-collapse:collapse;">
<tr style="background:#F9FAFB;"><th style="padding:8px;text-align:left;font-size:12px;">SERVICE</th><th style="padding:8px;text-align:right;font-size:12px;">AMOUNT</th></tr>
<tr><td style="padding:8px;border-bottom:1px solid #E5E7EB;">Event Coordination — {{event_name}}</td><td style="padding:8px;border-bottom:1px solid #E5E7EB;text-align:right;">{{budget_total}}</td></tr>
</table>
<div style="text-align:right;margin-top:16px;"><p><strong>TOTAL DUE: {{budget_total}}</strong></p></div>`,
  '3': `<p>Subject: Welcome to {{company_name}}, {{client_name}}!</p><hr style="margin:12px 0;"/>
<p>Dear {{client_name}},</p>
<p style="margin-top:12px;">We are absolutely thrilled to be part of your upcoming event, <strong>{{event_name}}</strong>, on <strong>{{event_date}}</strong> at <strong>{{venue}}</strong>.</p>
<p style="margin-top:12px;">I'm {{coordinator_name}}, and I will be your dedicated coordinator throughout this process. Here's what happens next:</p>
<ul style="margin:12px 0;padding-left:24px;">
<li>Review and sign the attached agreement</li>
<li>Submit your 30% deposit to confirm your booking</li>
<li>Access your Client Portal for updates and collaboration</li>
</ul>
<p style="margin-top:12px;">Looking forward to creating something memorable for you!</p>
<p style="margin-top:24px;">Warm regards,<br/><strong>{{coordinator_name}}</strong><br/>{{company_name}}</p>`,
  '4': `<h1 style="text-align:center;font-size:20px;">Staff Performance Review</h1>
<p style="text-align:center;color:#6B7280;">{{company_name}} — Quarterly Review</p>
<hr style="margin:16px 0;"/>
<p><strong>Staff Name:</strong> {{staff_name}}</p>
<p><strong>Review Date:</strong> {{date}}</p>
<p><strong>Reviewed By:</strong> {{coordinator_name}}</p>
<hr style="margin:16px 0;"/>
<h2 style="font-size:14px;margin-bottom:8px;">Performance Categories</h2>
<p>Punctuality: ___/5 &nbsp;&nbsp; Communication: ___/5 &nbsp;&nbsp; Teamwork: ___/5 &nbsp;&nbsp; Professionalism: ___/5</p>
<h2 style="font-size:14px;margin:16px 0 8px;">Notes &amp; Comments</h2>
<p style="color:#9CA3AF;font-style:italic;">Add coordinator notes here...</p>`,
};

// ── Format helper ─────────────────────────────────────────────────────────────
function execFormat(cmd: string, value?: string) {
  document.execCommand(cmd, false, value);
}

// ── Main Export ─────────────────────────────────────────────────────────────
// useSearchParams() requires Suspense in Next.js 13+ static rendering
export default function TemplateEditorPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <TemplateEditorInner />
    </Suspense>
  );
}

function TemplateEditorInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addToast } = useAppStore();

  const templateId = searchParams.get('template') ?? 'blank';
  const initialContent = templateId !== 'blank' ? (TEMPLATE_PRESETS[templateId] ?? '') : '';

  const editorRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const [fontSize, setFontSize] = useState(14);
  const [font, setFont] = useState<typeof FONTS[number]>('Inter');
  const [textColor, setTextColor] = useState('#111111');
  const [showBorder, setShowBorder] = useState(false);
  const [showVars, setShowVars] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [showDefaultPrompt, setShowDefaultPrompt] = useState(false);

  const applyFont = (f: string) => {
    setFont(f as typeof FONTS[number]);
    execFormat('fontName', f);
  };

  const applyFontSize = (delta: number) => {
    const next = Math.max(8, Math.min(48, fontSize + delta));
    setFontSize(next);
    if (editorRef.current) editorRef.current.style.fontSize = `${next}px`;
  };

  const insertDivider = () => {
    execFormat('insertHTML', '<hr style="border:none;border-top:1px solid #D1D5DB;margin:16px 0;"/><br/>');
  };

  const insertVariable = (v: string) => {
    execFormat('insertText', v);
    setShowVars(false);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    execFormat('insertHTML', `<img src="${url}" alt="Logo" style="max-height:80px;margin-bottom:12px;display:block;"/>`);
  };

  const handleSave = () => {
    const content = editorRef.current?.innerHTML ?? '';
    if (!content.trim()) { addToast('Document is empty — nothing to save.', 'error'); return; }
    // In production: persist to Supabase
    setSavedOk(true);
    setTimeout(() => setSavedOk(false), 2000);
    setShowDefaultPrompt(true);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col">
      {/* Toolbar */}
      <div className="sticky top-0 z-30 bg-[#111] border-b border-white/10 px-4 py-2 flex flex-wrap items-center gap-2">
        {/* Save */}
        <button onClick={handleSave}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${savedOk ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}>
          {savedOk ? <><CheckCircle2 className="w-3.5 h-3.5" /> Saved!</> : <><Save className="w-3.5 h-3.5" /> Save Template</>}
        </button>

        <div className="w-px h-5 bg-white/10" />

        {/* Font Selector */}
        <div className="relative">
          <select value={font} onChange={e => applyFont(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-300 focus:outline-none cursor-pointer pr-6 appearance-none">
            {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
          <ChevronDown className="w-3 h-3 text-zinc-500 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Font size */}
        <div className="flex items-center gap-1">
          <button onClick={() => applyFontSize(-1)} className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400"><Minus className="w-3 h-3" /></button>
          <span className="w-8 text-center text-xs text-zinc-300">{fontSize}</span>
          <button onClick={() => applyFontSize(1)} className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400"><Plus className="w-3 h-3" /></button>
        </div>

        <div className="w-px h-5 bg-white/10" />

        {/* Bold / Italic / Underline */}
        {([['bold', Bold], ['italic', Italic], ['underline', Underline]] as [string, React.ElementType][]).map(([cmd, Icon]) => (
          <button key={cmd} onClick={() => execFormat(cmd)}
            className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}

        <div className="w-px h-5 bg-white/10" />

        {/* Alignment */}
        {([['justifyLeft', AlignLeft], ['justifyCenter', AlignCenter], ['justifyRight', AlignRight]] as [string, React.ElementType][]).map(([cmd, Icon]) => (
          <button key={cmd} onClick={() => execFormat(cmd)}
            className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}

        <div className="w-px h-5 bg-white/10" />

        {/* Text Colors */}
        <div className="flex items-center gap-1">
          {TEXT_COLORS.map(c => (
            <button key={c.value} title={c.name}
              onClick={() => { setTextColor(c.value); execFormat('foreColor', c.value); }}
              className={`w-4 h-4 rounded-full border-2 transition-all ${textColor === c.value ? 'border-white scale-125' : 'border-transparent hover:scale-110'}`}
              style={{ background: c.value }} />
          ))}
        </div>

        <div className="w-px h-5 bg-white/10" />

        {/* Insert tools */}
        <button onClick={insertDivider} title="Insert divider" className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
          <Divide className="w-3.5 h-3.5" />
        </button>

        <button onClick={() => setShowBorder(!showBorder)} title="Toggle page border"
          className={`p-1.5 rounded transition-colors ${showBorder ? 'bg-indigo-500/20 text-indigo-400' : 'bg-white/5 hover:bg-white/10 text-zinc-400'}`}>
          <Frame className="w-3.5 h-3.5" />
        </button>

        {/* Logo upload */}
        <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
        <button onClick={() => logoRef.current?.click()} title="Upload logo / image" className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
          <Image className="w-3.5 h-3.5" />
        </button>

        {/* Variable insert */}
        <div className="relative">
          <button onClick={() => setShowVars(!showVars)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/20 text-xs font-bold transition-colors">
            <Type className="w-3 h-3" /> {'{}'} Variables
          </button>
          {showVars && (
            <div className="absolute top-full mt-1 left-0 z-50 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl p-2 grid grid-cols-2 gap-1 min-w-[320px]">
              {VARIABLES.map(v => (
                <button key={v} onClick={() => insertVariable(v)}
                  className="text-left px-2 py-1 text-[11px] font-mono text-purple-300 hover:bg-purple-500/10 rounded transition-colors">
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1" />

        {/* Close */}
        <button onClick={() => router.back()} className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-500 hover:text-white transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Page canvas */}
      <div className="flex-1 flex items-start justify-center py-10 px-4 bg-zinc-900/50">
        <div
          className={`w-full max-w-[794px] min-h-[1123px] bg-white shadow-2xl rounded-sm ${showBorder ? 'ring-2 ring-indigo-400/50' : ''}`}
          style={{ fontFamily: font }}
        >
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            className="min-h-[1123px] p-12 focus:outline-none"
            style={{ fontSize: `${fontSize}px`, color: '#111', lineHeight: 1.7, fontFamily: font }}
            dangerouslySetInnerHTML={{ __html: initialContent || '<p>Start typing your document...</p>' }}
          />
        </div>
      </div>

      {/* "Set as default?" prompt */}
      {showDefaultPrompt && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-6 right-6 z-50 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl p-5 max-w-sm">
          <p className="text-sm font-bold text-white mb-1">Set as default template?</p>
          <p className="text-xs text-zinc-500 mb-4">This template will be used automatically for new events and automated document generation.</p>
          <div className="flex gap-2">
            <button onClick={() => { addToast('✅ Set as default template for your agency.', 'success'); setShowDefaultPrompt(false); }}
              className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all">
              Yes, Set Default
            </button>
            <button onClick={() => { addToast('Template saved to your gallery.', 'success'); setShowDefaultPrompt(false); }}
              className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-lg text-xs font-bold transition-all">
              Save Only
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
