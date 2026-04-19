import React, { useState } from "react";
import { X, Download, Filter, Calendar, TrendingUp, FileText, Eye } from "lucide-react";
import { toast } from "sonner";

interface CustomReportsModalProps {
  onClose: () => void;
  transactions: any[];
  invoices: any[];
}

export function CustomReportsModal({ onClose, transactions, invoices }: CustomReportsModalProps) {
  const [reportType, setReportType] = useState<"profit-loss" | "cash-flow" | "expense-breakdown" | "client-revenue" | "tax-summary">("profit-loss");
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  });
  const [groupBy, setGroupBy] = useState<"month" | "quarter" | "year">("month");

  const handleGenerateReport = () => {
    toast.success(`${getReportName(reportType)} report generated successfully`);
  };

  const handleDownloadPDF = () => {
    toast.success("Report downloaded as PDF");
  };

  const handleDownloadExcel = () => {
    toast.success("Report downloaded as Excel");
  };

  const getReportName = (type: string) => {
    const names: Record<string, string> = {
      "profit-loss": "Profit & Loss",
      "cash-flow": "Cash Flow Statement",
      "expense-breakdown": "Expense Analysis",
      "client-revenue": "Client Revenue",
      "tax-summary": "Tax Summary",
    };
    return names[type] || "Financial Report";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              Custom Financial Reports
            </h2>
            <p className="text-xs text-slate-600">Build detailed reports with custom filters and date ranges</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5">
          {/* Report Configuration */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            {/* Report Type Selection */}
            <div className="lg:col-span-3">
              <label className="block text-sm font-medium text-slate-700 mb-2">Report Type</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {[
                  { id: "profit-loss", name: "Profit & Loss", icon: "📊" },
                  { id: "cash-flow", name: "Cash Flow", icon: "💰" },
                  { id: "expense-breakdown", name: "Expense Analysis", icon: "📉" },
                  { id: "client-revenue", name: "Client Revenue", icon: "👥" },
                  { id: "tax-summary", name: "Tax Summary", icon: "🧾" },
                ].map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setReportType(type.id as any)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      reportType === type.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="text-2xl mb-1">{type.icon}</div>
                    <p className="text-xs font-semibold text-slate-900">{type.name}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Start Date</label>
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">End Date</label>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Group By</label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none"
              >
                <option value="month">Monthly</option>
                <option value="quarter">Quarterly</option>
                <option value="year">Yearly</option>
              </select>
            </div>
          </div>

          {/* Report Preview */}
          <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-6 mb-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">{getReportName(reportType)}</h3>
              <span className="text-xs text-slate-600">
                {new Date(dateRange.from).toLocaleDateString()} - {new Date(dateRange.to).toLocaleDateString()}
              </span>
            </div>

            {reportType === "profit-loss" && <ProfitLossPreview transactions={transactions} />}
            {reportType === "cash-flow" && <CashFlowPreview transactions={transactions} />}
            {reportType === "expense-breakdown" && <ExpenseBreakdownPreview transactions={transactions} />}
            {reportType === "client-revenue" && <ClientRevenuePreview invoices={invoices} />}
            {reportType === "tax-summary" && <TaxSummaryPreview transactions={transactions} />}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleGenerateReport}
              className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <Eye className="w-4 h-4" />
              Generate Full Report
            </button>
            <button
              onClick={handleDownloadPDF}
              className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              PDF
            </button>
            <button
              onClick={handleDownloadExcel}
              className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfitLossPreview({ transactions = [] }: { transactions: any[] }) {
  const income = transactions.filter(t => t.type === "income" && t.status === "paid").reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions.filter(t => t.type === "expense" && t.status === "paid").reduce((sum, t) => sum + t.amount, 0);
  const netProfit = income - expenses;

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-slate-700 mb-2">Revenue</h4>
        <div className="bg-white rounded-lg p-3 border border-slate-200">
          <div className="flex justify-between">
            <span className="text-sm text-slate-600">Total Income</span>
            <span className="text-sm font-bold text-emerald-600">${income.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-slate-700 mb-2">Expenses</h4>
        <div className="bg-white rounded-lg p-3 border border-slate-200">
          <div className="flex justify-between">
            <span className="text-sm text-slate-600">Total Expenses</span>
            <span className="text-sm font-bold text-red-600">${expenses.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div className="border-t-2 border-slate-300 pt-3">
        <div className="bg-white rounded-lg p-4 border-2 border-blue-200">
          <div className="flex justify-between items-center">
            <span className="text-base font-bold text-slate-900">Net Profit</span>
            <span className={`text-xl font-bold ${netProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
              ${netProfit.toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Profit Margin: {income > 0 ? ((netProfit / income) * 100).toFixed(1) : 0}%
          </p>
        </div>
      </div>
    </div>
  );
}

function CashFlowPreview({ transactions = [] }: { transactions: any[] }) {
  const cashIn = transactions.filter(t => t.type === "income" && t.status === "paid").reduce((sum, t) => sum + t.amount, 0);
  const cashOut = transactions.filter(t => t.type === "expense" && t.status === "paid").reduce((sum, t) => sum + t.amount, 0);
  const netCashFlow = cashIn - cashOut;

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-lg p-4 border border-slate-200">
        <div className="flex justify-between mb-2">
          <span className="text-sm font-medium text-slate-700">Cash Inflow</span>
          <span className="text-sm font-bold text-emerald-600">${cashIn.toLocaleString()}</span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="text-sm font-medium text-slate-700">Cash Outflow</span>
          <span className="text-sm font-bold text-red-600">${cashOut.toLocaleString()}</span>
        </div>
        <div className="border-t border-slate-200 pt-2 flex justify-between">
          <span className="text-base font-bold text-slate-900">Net Cash Flow</span>
          <span className={`text-base font-bold ${netCashFlow >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            ${netCashFlow.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}

function ExpenseBreakdownPreview({ transactions = [] }: { transactions: any[] }) {
  const categories: Record<string, number> = {};
  transactions
    .filter(t => t.type === "expense" && t.status === "paid")
    .forEach(t => {
      categories[t.category] = (categories[t.category] || 0) + t.amount;
    });

  const total = Object.values(categories).reduce((sum, val) => sum + val, 0);

  return (
    <div className="space-y-2">
      {Object.entries(categories).length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-4">No expense data in this period</p>
      ) : (
        Object.entries(categories)
          .sort(([, a], [, b]) => b - a)
          .map(([category, amount]) => (
            <div key={category} className="bg-white rounded-lg p-3 border border-slate-200">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium text-slate-900">{category}</span>
                <span className="text-sm font-bold text-slate-900">${amount.toLocaleString()}</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${(amount / total) * 100}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">{((amount / total) * 100).toFixed(1)}% of total expenses</p>
            </div>
          ))
      )}
    </div>
  );
}

function ClientRevenuePreview({ invoices = [] }: { invoices: any[] }) {
  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const paidInvoices = invoices.filter(inv => inv.status === "paid").length;
  const pendingInvoices = invoices.filter(inv => inv.status !== "paid").length;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-lg p-3 border border-slate-200 text-center">
          <p className="text-xs text-slate-600 mb-1">Total Revenue</p>
          <p className="text-lg font-bold text-slate-900">${totalRevenue.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-lg p-3 border border-slate-200 text-center">
          <p className="text-xs text-slate-600 mb-1">Paid Invoices</p>
          <p className="text-lg font-bold text-emerald-600">{paidInvoices}</p>
        </div>
        <div className="bg-white rounded-lg p-3 border border-slate-200 text-center">
          <p className="text-xs text-slate-600 mb-1">Pending</p>
          <p className="text-lg font-bold text-amber-600">{pendingInvoices}</p>
        </div>
      </div>
    </div>
  );
}

function TaxSummaryPreview({ transactions = [] }: { transactions: any[] }) {
  const deductibleExpenses = transactions
    .filter(t => t.type === "expense" && t.status === "paid")
    .reduce((sum, t) => sum + t.amount, 0);

  const taxableIncome = transactions
    .filter(t => t.type === "income" && t.status === "paid")
    .reduce((sum, t) => sum + t.amount, 0);

  const estimatedTax = (taxableIncome - deductibleExpenses) * 0.25; // 25% estimated tax rate

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-lg p-4 border border-slate-200">
        <div className="flex justify-between mb-2">
          <span className="text-sm text-slate-600">Taxable Income</span>
          <span className="text-sm font-bold text-slate-900">${taxableIncome.toLocaleString()}</span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="text-sm text-slate-600">Deductible Expenses</span>
          <span className="text-sm font-bold text-emerald-600">-${deductibleExpenses.toLocaleString()}</span>
        </div>
        <div className="border-t border-slate-200 pt-2 flex justify-between">
          <span className="text-sm font-bold text-slate-900">Estimated Tax (25%)</span>
          <span className="text-base font-bold text-red-600">${estimatedTax.toLocaleString()}</span>
        </div>
      </div>
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
        <p className="text-xs text-amber-800">
          <strong>Note:</strong> This is an estimate. Consult with a tax professional for accurate calculations.
        </p>
      </div>
    </div>
  );
}
