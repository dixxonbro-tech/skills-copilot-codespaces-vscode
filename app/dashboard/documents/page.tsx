'use client';

import { FileText, Upload, FolderPlus } from 'lucide-react';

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

      <div className="flex flex-col items-center justify-center py-32 border border-dashed border-white/10 rounded-3xl bg-white/[0.02]">
        <FileText className="w-16 h-16 text-zinc-700 mb-4" />
        <h3 className="text-xl font-medium text-white mb-2">Vault Integration Pending</h3>
        <p className="text-zinc-500 max-w-sm text-center">
          We are currently connecting your document storage with Zynn AI's Generative Drafting engine. 
          Your files will be accessible here once the sync is complete.
        </p>
      </div>
    </div>
  );
}
