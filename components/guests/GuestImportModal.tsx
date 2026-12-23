'use client';

import { useState, useMemo } from 'react';
import { X, Upload, FileSpreadsheet, Download, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

import { parseGuestUploadText, type ParsedGuestImportRow } from '@/lib/guest-import';
export { parseGuestUploadText, type ParsedGuestImportRow };

interface GuestImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (rows: ParsedGuestImportRow[]) => Promise<boolean>;
}

const SAMPLE_CSV = [
  'Name,Email,Phone,Status,Meal,Table,+1,+1 Name,Group,Notes',
  'Elena Rostova,elena@example.com,555-0142,confirmed,vegetarian,1,Yes,Liam Vance,VIP,Front row',
  'Marcus Sterling,marcus@example.com,555-0198,pending,standard,2,No,,Family,',
  'Priya Nair,priya@example.com,555-0174,confirmed,vegan,3,Yes,Arjun Nair,Friends,Nut allergy',
].join('\n');

export default function GuestImportModal({ open, onClose, onImport }: GuestImportModalProps) {
  const [rawText, setRawText] = useState(SAMPLE_CSV);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedRows = useMemo(() => {
    try {
      return parseGuestUploadText(rawText);
    } catch {
      return [];
    }
  }, [rawText]);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
        setError(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'upque-guest-import-template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSubmit = async () => {
    if (parsedRows.length === 0) {
      setError('No valid guest rows detected. Ensure a Name column is present.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const ok = await onImport(parsedRows);
    setSubmitting(false);
    if (ok) onClose();
    else setError('Failed to import guests. Check your connection or session.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-white/10 bg-[#0b0b12] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-white/[0.03]">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-4 h-4 text-indigo-400" />
            <div>
              <h2 className="text-sm font-black text-white">Bulk Upload &amp; Map Guest List</h2>
              <p className="text-[11px] text-zinc-400">
                Upload a CSV/JSON file or paste directly from Excel / Google Sheets.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-colors">
                <Upload className="w-3.5 h-3.5" /> Choose CSV / JSON
                <input
                  type="file"
                  accept=".csv,.tsv,.txt,.json,text/csv,application/json"
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300"
              >
                <Download className="w-3.5 h-3.5" /> Sample CSV
              </button>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> {parsedRows.length} guest
              {parsedRows.length === 1 ? '' : 's'} detected
            </span>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste CSV or tab-separated rows from Excel/Sheets…"
            className="w-full rounded-xl bg-black/50 border border-white/10 p-3 font-mono text-[11px] text-zinc-200 focus:outline-none focus:border-indigo-500/60"
          />

          {/* Live Preview Table */}
          {parsedRows.length > 0 && (
            <div className="rounded-xl border border-white/10 overflow-hidden bg-black/30">
              <div className="px-3 py-2 bg-white/[0.03] border-b border-white/10 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                Mapping Preview (Showing up to 6 rows)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] text-zinc-500 uppercase border-b border-white/5">
                    <tr>
                      <th className="px-3 py-2">Guest</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Meal</th>
                      <th className="px-3 py-2">Table</th>
                      <th className="px-3 py-2">+1</th>
                      <th className="px-3 py-2">Group</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {parsedRows.slice(0, 6).map((row, idx) => (
                      <tr key={idx} className="text-zinc-300">
                        <td className="px-3 py-2 font-semibold text-white">{row.name}</td>
                        <td className="px-3 py-2 text-zinc-400">{row.email || '—'}</td>
                        <td className="px-3 py-2 capitalize">{row.status}</td>
                        <td className="px-3 py-2 capitalize">{row.meal}</td>
                        <td className="px-3 py-2">{row.table_number ?? '—'}</td>
                        <td className="px-3 py-2">{row.plus_one ? row.plus_one_name || 'Yes' : 'No'}</td>
                        <td className="px-3 py-2">{row.group_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-white/10 bg-white/[0.02]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-zinc-300"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || parsedRows.length === 0}
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Import {parsedRows.length} Guest{parsedRows.length === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </div>
  );
}
