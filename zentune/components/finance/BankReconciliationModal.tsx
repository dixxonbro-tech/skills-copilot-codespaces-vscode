import React, { useState } from "react";
import { X, Upload, CheckCircle, AlertCircle, ArrowRight, Download } from "lucide-react";
import { toast } from "sonner";

interface BankTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: "debit" | "credit";
  matched: boolean;
  matchedTransactionId?: string;
}

interface BankReconciliationModalProps {
  onClose: () => void;
  transactions: any[];
}

export function BankReconciliationModal({ onClose, transactions = [] }: BankReconciliationModalProps) {
  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>([]);

  const [reconciliationDate, setReconciliationDate] = useState(new Date().toISOString().split('T')[0]);
  const [closingBalance, setClosingBalance] = useState("50000");

  const unmatchedBankTransactions = bankTransactions.filter(t => !t.matched);
  const matchedBankTransactions = bankTransactions.filter(t => t.matched);

  const handleImportStatement = () => {
    toast.success("Bank statement imported successfully");
    // In production, this would parse CSV/OFX files
  };

  const handleMatch = (bankTransactionId: string, transactionId: string) => {
    setBankTransactions(prev =>
      prev.map(t =>
        t.id === bankTransactionId
          ? { ...t, matched: true, matchedTransactionId: transactionId }
          : t
      )
    );
    toast.success("Transaction matched");
  };

  const handleAutoMatch = () => {
    // Simple auto-matching logic based on amount and date proximity
    let matchedCount = 0;
    const newBankTransactions = [...bankTransactions];

    newBankTransactions.forEach(bankTxn => {
      if (!bankTxn.matched) {
        const match = transactions.find(
          t =>
            Math.abs(t.amount - bankTxn.amount) < 0.01 &&
            Math.abs(new Date(t.date).getTime() - new Date(bankTxn.date).getTime()) <
              7 * 24 * 60 * 60 * 1000
        );

        if (match) {
          bankTxn.matched = true;
          bankTxn.matchedTransactionId = match.id;
          matchedCount++;
        }
      }
    });

    setBankTransactions(newBankTransactions);
    toast.success(`Auto-matched ${matchedCount} transactions`);
  };

  const handleComplete = () => {
    const unmatchedCount = unmatchedBankTransactions.length;
    if (unmatchedCount > 0) {
      toast.warning(`${unmatchedCount} transactions still unmatched`);
    } else {
      toast.success("Bank reconciliation completed successfully");
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-teal-600" />
              Bank Reconciliation
            </h2>
            <p className="text-xs text-slate-600">Match your transactions with bank statement</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5">
          {/* Reconciliation Setup */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Reconciliation Date</label>
              <input
                type="date"
                value={reconciliationDate}
                onChange={(e) => setReconciliationDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Closing Balance</label>
              <input
                type="number"
                value={closingBalance}
                onChange={(e) => setClosingBalance(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-400 outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={handleImportStatement}
                className="w-full px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                Import Statement
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-center">
              <p className="text-xs text-emerald-700 font-medium mb-1">Matched</p>
              <p className="text-2xl font-bold text-emerald-600">{matchedBankTransactions.length}</p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
              <p className="text-xs text-amber-700 font-medium mb-1">Unmatched</p>
              <p className="text-2xl font-bold text-amber-600">{unmatchedBankTransactions.length}</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
              <p className="text-xs text-blue-700 font-medium mb-1">Total Bank Txns</p>
              <p className="text-2xl font-bold text-blue-600">{bankTransactions.length}</p>
            </div>
          </div>

          {/* Auto-match Button */}
          <div className="mb-4">
            <button
              onClick={handleAutoMatch}
              disabled={bankTransactions.length === 0}
              className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle className="w-4 h-4" />
              Auto-Match Similar Transactions
            </button>
          </div>

          {/* Empty State */}
          {bankTransactions.length === 0 && (
            <div className="mb-6 bg-slate-50 border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
              <Upload className="w-12 h-12 mx-auto mb-3 text-slate-400" />
              <h3 className="text-base font-bold text-slate-900 mb-2">No Bank Transactions Loaded</h3>
              <p className="text-sm text-slate-600 mb-4">Import your bank statement to begin reconciliation</p>
              <button
                onClick={handleImportStatement}
                className="px-6 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors inline-flex items-center gap-2 font-medium"
              >
                <Upload className="w-4 h-4" />
                Import Bank Statement
              </button>
            </div>
          )}

          {/* Unmatched Transactions */}
          {unmatchedBankTransactions.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                Unmatched Bank Transactions ({unmatchedBankTransactions.length})
              </h3>
              <div className="space-y-2">
                {unmatchedBankTransactions.map((bankTxn) => (
                  <div key={bankTxn.id} className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-slate-900 mb-1">{bankTxn.description}</h4>
                        <div className="flex items-center gap-3 text-xs text-slate-600">
                          <span>{new Date(bankTxn.date).toLocaleDateString()}</span>
                          <span className={`px-2 py-0.5 rounded ${
                            bankTxn.type === "credit"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}>
                            {bankTxn.type === "credit" ? "Credit" : "Debit"}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-lg font-bold ${
                          bankTxn.type === "credit" ? "text-emerald-600" : "text-red-600"
                        }`}>
                          ${bankTxn.amount.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Suggested Matches */}
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-slate-700 mb-2">Suggested Matches:</p>
                      {transactions
                        .filter(t => Math.abs(t.amount - bankTxn.amount) < 100)
                        .slice(0, 3)
                        .map((match) => (
                          <button
                            key={match.id}
                            onClick={() => handleMatch(bankTxn.id, match.id)}
                            className="w-full flex items-center justify-between p-2 bg-white border border-slate-300 rounded hover:border-teal-400 hover:bg-teal-50 transition-colors"
                          >
                            <div className="text-left">
                              <p className="text-xs font-medium text-slate-900">{match.description}</p>
                              <p className="text-xs text-slate-600">
                                {new Date(match.date).toLocaleDateString()} • ${match.amount.toLocaleString()}
                              </p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-400" />
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matched Transactions */}
          {matchedBankTransactions.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                Matched Transactions ({matchedBankTransactions.length})
              </h3>
              <div className="space-y-2">
                {matchedBankTransactions.map((bankTxn) => {
                  const matchedTxn = transactions.find(t => t.id === bankTxn.matchedTransactionId);
                  return (
                    <div key={bankTxn.id} className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-slate-900">{bankTxn.description}</p>
                            <p className="text-xs text-slate-600">
                              {new Date(bankTxn.date).toLocaleDateString()} • Bank Statement
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-emerald-600 mx-2 flex-shrink-0" />
                        <div className="text-right">
                          <p className="text-sm font-medium text-slate-900">{matchedTxn?.description}</p>
                          <p className="text-xs text-slate-600">
                            {matchedTxn && new Date(matchedTxn.date).toLocaleDateString()} • System Record
                          </p>
                        </div>
                        <p className="text-sm font-bold text-emerald-600 ml-3">
                          ${bankTxn.amount.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleComplete}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              Complete Reconciliation
            </button>
            <button
              className="px-2 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1 sm:gap-2 whitespace-nowrap flex-shrink-0"
            >
              <Download className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline">Export Report</span>
              <span className="inline sm:hidden">Export</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}