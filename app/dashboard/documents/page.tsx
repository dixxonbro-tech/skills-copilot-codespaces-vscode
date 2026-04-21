'use client';

import { FileText, Upload, FolderPlus, Shield, DollarSign } from 'lucide-react';

export default function DocumentsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-400" />
            Document Vault
          </h1>
          <p className="text-zinc-400 mt-1">Securely manage contracts, invoices, and planning assets.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-medium transition-colors border border-white/10">
            <FolderPlus className="w-4 h-4" />
            New Folder
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25">
            <Upload className="w-4 h-4" />
            Upload
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { name: 'Contracts', count: 12, icon: Shield, color: 'text-emerald-400' },
          { name: 'Invoices', count: 8, icon: DollarSign, color: 'text-indigo-400' },
          { name: 'Event Briefs', count: 24, icon: FileText, color: 'text-purple-400' },
        ].map((folder, i) => (
          <div key={i} className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm group hover:border-indigo-500/50 transition-all cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl bg-white/5`}>
                <folder.icon className={`w-6 h-6 ${folder.icon === Shield ? 'text-emerald-400' : folder.icon === DollarSign ? 'text-indigo-400' : 'text-purple-400'}`} />
              </div>
              <span className="text-xs font-bold text-zinc-500">{folder.count} Items</span>
            </div>
            <h3 className="text-lg font-bold text-white">{folder.name}</h3>
            <p className="text-xs text-zinc-500 mt-1">Last modified 2 days ago</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-white uppercase tracking-widest px-1">Recent Activity</h3>
        <div className="space-y-2">
          {[
            { name: 'Miller_Wedding_Contract_V4.pdf', type: 'Contract', status: 'Signed', date: 'Oct 02' },
            { name: 'TechCorp_Invoice_332.pdf', type: 'Invoice', status: 'Pending', date: 'Oct 04' },
            { name: 'Summer_Vibes_Brief.docx', type: 'Planning', status: 'Draft', date: 'Oct 05' },
          ].map((doc, i) => (
            <div key={i} className="p-4 bg-black/40 rounded-xl border border-white/5 flex items-center justify-between group hover:border-white/10 transition-all">
              <div className="flex items-center gap-4">
                <FileText className="w-5 h-5 text-zinc-500" />
                <div>
                  <p className="text-sm font-medium text-white">{doc.name}</p>
                  <p className="text-[10px] text-zinc-500">{doc.type} • {doc.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  doc.status === 'Signed' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                  doc.status === 'Pending' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                  'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                }`}>
                  {doc.status}
                </span>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold">
                    Draft with Zynn
                  </button>
                  <button className="px-3 py-1 bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 rounded-lg text-[10px] font-bold">
                    Request Sig
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
