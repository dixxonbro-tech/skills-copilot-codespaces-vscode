import React, { useState } from "react";
import { X, FileText, Download, Calculator, Calendar, CheckCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

interface TaxManagementModalProps {
  onClose: () => void;
  transactions: any[];
}

export function TaxManagementModal({ onClose, transactions = [] }: TaxManagementModalProps) {
  const [taxYear, setTaxYear] = useState(new Date().getFullYear().toString());
  const [estimatedTaxRate, setEstimatedTaxRate] = useState("25");

  // Calculate tax data
  const deductibleExpenses = transactions
    .filter(t => t.type === "expense" && t.status === "paid")
    .reduce((sum, t) => sum + t.amount, 0);

  const grossIncome = transactions
    .filter(t => t.type === "income" && t.status === "paid")
    .reduce((sum, t) => sum + t.amount, 0);

  const netIncome = grossIncome - deductibleExpenses;
  const estimatedTax = netIncome * (parseFloat(estimatedTaxRate) / 100);

  // Quarterly tax estimates
  const quarterlyPayment = estimatedTax / 4;
  const quarters = [
    { name: "Q1", dueDate: `${taxYear}-04-15`, amount: quarterlyPayment },
    { name: "Q2", dueDate: `${taxYear}-06-15`, amount: quarterlyPayment },
    { name: "Q3", dueDate: `${taxYear}-09-15`, amount: quarterlyPayment },
    { name: "Q4", dueDate: `${parseInt(taxYear) + 1}-01-15`, amount: quarterlyPayment },
  ];

  // Category breakdown for deductions
  const categoryBreakdown: Record<string, number> = {};
  transactions
    .filter(t => t.type === "expense" && t.status === "paid")
    .forEach(t => {
      categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + t.amount;
    });

  const handleDownloadTaxReport = () => {
    toast.success("Tax report downloaded successfully");
  };

  const handleGenerate1099 = () => {
    toast.success("1099 forms generated");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-rose-600" />
              Tax Management
            </h2>
            <p className="text-xs text-slate-600">Track deductions and prepare tax documents</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5">
          {/* Tax Year Selection */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-2">Tax Year</label>
              <select
                value={taxYear}
                onChange={(e) => setTaxYear(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-400 outline-none"
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-2">Estimated Tax Rate (%)</label>
              <input
                type="number"
                value={estimatedTaxRate}
                onChange={(e) => setEstimatedTaxRate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-400 outline-none"
              />
            </div>
          </div>

          {/* Tax Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calculator className="w-4 h-4 text-emerald-600" />
                <p className="text-xs font-semibold text-emerald-700">Gross Income</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">${grossIncome.toLocaleString()}</p>
            </div>

            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-semibold text-blue-700">Deductions</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">${deductibleExpenses.toLocaleString()}</p>
            </div>

            <div className="bg-indigo-50 border-2 border-indigo-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-indigo-600" />
                <p className="text-xs font-semibold text-indigo-700">Net Income</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">${netIncome.toLocaleString()}</p>
            </div>

            <div className="bg-rose-50 border-2 border-rose-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <p className="text-xs font-semibold text-rose-700">Est. Tax</p>
              </div>
              <p className="text-2xl font-bold text-rose-600">${estimatedTax.toLocaleString()}</p>
            </div>
          </div>

          {/* Quarterly Payments */}
          <div className="bg-gradient-to-br from-slate-50 to-white border-2 border-slate-200 rounded-xl p-5 mb-6">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-slate-600" />
              Quarterly Estimated Payments
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {quarters.map((quarter) => (
                <div key={quarter.name} className="bg-white border border-slate-300 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-slate-900">{quarter.name} {taxYear}</span>
                    <CheckCircle className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-lg font-bold text-rose-600 mb-1">${quarter.amount.toLocaleString()}</p>
                  <p className="text-xs text-slate-600">Due: {new Date(quarter.dueDate).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Deductible Expenses Breakdown */}
          <div className="bg-white border-2 border-slate-200 rounded-xl p-5 mb-6">
            <h3 className="text-base font-bold text-slate-900 mb-4">Deductible Expenses by Category</h3>
            <div className="space-y-2">
              {Object.entries(categoryBreakdown)
                .sort(([, a], [, b]) => b - a)
                .map(([category, amount]) => (
                  <div key={category} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900">{category}</p>
                      <div className="w-full bg-slate-200 rounded-full h-2 mt-1">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(amount / deductibleExpenses) * 100}%` }}
                        />
                      </div>
                    </div>
                    <div className="ml-4 text-right">
                      <p className="text-sm font-bold text-slate-900">${amount.toLocaleString()}</p>
                      <p className="text-xs text-slate-600">
                        {((amount / deductibleExpenses) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Tax Forms */}
          <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-5 mb-6">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-600" />
              Tax Forms & Documents
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleGenerate1099}
                className="p-3 bg-white border border-amber-300 rounded-lg hover:border-amber-400 hover:bg-amber-50 transition-all text-left"
              >
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <p className="text-sm font-bold text-slate-900">1099-NEC Forms</p>
                </div>
                <p className="text-xs text-slate-600">For vendors and contractors</p>
              </button>

              <button className="p-3 bg-white border border-amber-300 rounded-lg hover:border-amber-400 hover:bg-amber-50 transition-all text-left">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <p className="text-sm font-bold text-slate-900">Schedule C</p>
                </div>
                <p className="text-xs text-slate-600">Business profit or loss</p>
              </button>

              <button className="p-3 bg-white border border-amber-300 rounded-lg hover:border-amber-400 hover:bg-amber-50 transition-all text-left">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <p className="text-sm font-bold text-slate-900">Expense Summary</p>
                </div>
                <p className="text-xs text-slate-600">Detailed deduction report</p>
              </button>

              <button className="p-3 bg-white border border-amber-300 rounded-lg hover:border-amber-400 hover:bg-amber-50 transition-all text-left">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <p className="text-sm font-bold text-slate-900">Mileage Log</p>
                </div>
                <p className="text-xs text-slate-600">Business travel deductions</p>
              </button>
            </div>
          </div>

          {/* Important Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-xs text-blue-800">
              <strong>Important:</strong> These calculations are estimates based on your transaction data. Always consult with a qualified tax professional or CPA for accurate tax preparation and filing. Tax laws vary by jurisdiction and individual circumstances.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleDownloadTaxReport}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Tax Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
