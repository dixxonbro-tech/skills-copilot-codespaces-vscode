import { motion } from "framer-motion";
import { useState } from "react";
import { DollarSign, TrendingUp, AlertCircle, Download, Filter } from "lucide-react";

interface VendorPayment {
  id: string;
  eventName: string;
  vendorName: string;
  category: string;
  amount: number;
  status: "paid" | "pending" | "overdue";
  dueDate: string;
  paidDate?: string;
}

interface FinancialSummary {
  ytdRevenue: number;
  projectedPipeline: number;
  outstandingInvoices: number;
}

export function FinancialsCommandCenter() {
  const [selectedFilter, setSelectedFilter] = useState<"all" | "paid" | "pending" | "overdue">("all");

  const summary: FinancialSummary = {
    ytdRevenue: 287500,
    projectedPipeline: 425000,
    outstandingInvoices: 38200
  };

  const payments: VendorPayment[] = [
    {
      id: "1",
      eventName: "The Miller Wedding",
      vendorName: "Mike Torres DJ Services",
      category: "Entertainment",
      amount: 1800,
      status: "paid",
      dueDate: "2026-04-01",
      paidDate: "2026-03-28"
    },
    {
      id: "2",
      eventName: "The Miller Wedding",
      vendorName: "Blue Note Trio",
      category: "Entertainment",
      amount: 1200,
      status: "pending",
      dueDate: "2026-04-15"
    },
    {
      id: "3",
      eventName: "Johnson Corporate Gala",
      vendorName: "Premier Catering Co.",
      category: "Catering",
      amount: 8500,
      status: "overdue",
      dueDate: "2026-04-10"
    },
    {
      id: "4",
      eventName: "The Miller Wedding",
      vendorName: "Rev. Johnson",
      category: "Officiant",
      amount: 500,
      status: "paid",
      dueDate: "2026-03-20",
      paidDate: "2026-03-18"
    },
    {
      id: "5",
      eventName: "Chen Anniversary",
      vendorName: "Elegant Florals",
      category: "Florals",
      amount: 2400,
      status: "pending",
      dueDate: "2026-05-01"
    },
    {
      id: "6",
      eventName: "Johnson Corporate Gala",
      vendorName: "Luxe Lighting Design",
      category: "Production",
      amount: 3200,
      status: "paid",
      dueDate: "2026-04-01",
      paidDate: "2026-03-30"
    }
  ];

  const filteredPayments = payments.filter(p =>
    selectedFilter === "all" ? true : p.status === selectedFilter
  );

  const statusColors = {
    paid: { bg: "bg-[var(--emerald)]/20", text: "text-[var(--emerald)]", border: "border-[var(--emerald)]" },
    pending: { bg: "bg-yellow-500/20", text: "text-yellow-500", border: "border-yellow-500" },
    overdue: { bg: "bg-[var(--red)]/20", text: "text-[var(--red)]", border: "border-[var(--red)]" }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#121212] p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl text-white mb-2">Financials Command Center</h1>
          <p className="text-[var(--foreground-secondary)]">
            Track revenue, manage vendor payments, and monitor cash flow
          </p>
        </motion.div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* YTD Revenue */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-[#1E1E1E] to-[#252525] rounded-2xl p-6 border-2 border-[var(--emerald)]/30"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-[var(--emerald)]/20 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-[var(--emerald)]" />
              </div>
              <div className="px-3 py-1 bg-[var(--emerald)]/20 rounded-full text-xs text-[var(--emerald)] flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                +24%
              </div>
            </div>
            <div className="mb-2">
              <p className="text-sm text-[var(--foreground-secondary)] mb-1">YTD Revenue</p>
              <p className="text-4xl text-white font-bold">
                ${summary.ytdRevenue.toLocaleString()}
              </p>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-[var(--emerald)] w-3/4" />
            </div>
          </motion.div>

          {/* Projected Pipeline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-br from-[#1E1E1E] to-[#252525] rounded-2xl p-6 border-2 border-[var(--purple)]/30"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-[var(--purple)]/20 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-[var(--purple)]" />
              </div>
              <div className="px-3 py-1 bg-[var(--purple)]/20 rounded-full text-xs text-[var(--purple)]">
                Q2 2026
              </div>
            </div>
            <div className="mb-2">
              <p className="text-sm text-[var(--foreground-secondary)] mb-1">Projected Pipeline</p>
              <p className="text-4xl text-white font-bold">
                ${summary.projectedPipeline.toLocaleString()}
              </p>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-[var(--purple)] w-2/3" />
            </div>
          </motion.div>

          {/* Outstanding Invoices */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-br from-[#1E1E1E] to-[#252525] rounded-2xl p-6 border-2 border-[var(--red)]/30"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-[var(--red)]/20 rounded-xl flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-[var(--red)]" />
              </div>
              <div className="px-3 py-1 bg-[var(--red)]/20 rounded-full text-xs text-[var(--red)]">
                3 overdue
              </div>
            </div>
            <div className="mb-2">
              <p className="text-sm text-[var(--foreground-secondary)] mb-1">Outstanding Invoices</p>
              <p className="text-4xl text-white font-bold">
                ${summary.outstandingInvoices.toLocaleString()}
              </p>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-[var(--red)] w-1/4" />
            </div>
          </motion.div>
        </div>

        {/* Data Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-[#1E1E1E] rounded-2xl border border-white/10 overflow-hidden"
        >
          {/* Table Header */}
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-xl text-white font-medium">Vendor Payments & Splits</h2>
            <div className="flex items-center gap-3">
              {/* Filter Buttons */}
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[var(--foreground-secondary)]" />
                {["all", "paid", "pending", "overdue"].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setSelectedFilter(filter as any)}
                    className={`
                      px-3 py-1 rounded-lg text-sm capitalize transition-all
                      ${selectedFilter === filter
                        ? "bg-[var(--emerald)] text-white"
                        : "bg-white/5 text-[var(--foreground-secondary)] hover:bg-white/10"
                      }
                    `}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-white text-sm flex items-center gap-2 transition-colors">
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-6 py-3 text-left text-xs text-[var(--foreground-secondary)] uppercase tracking-wider">
                    Event
                  </th>
                  <th className="px-6 py-3 text-left text-xs text-[var(--foreground-secondary)] uppercase tracking-wider">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-xs text-[var(--foreground-secondary)] uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs text-[var(--foreground-secondary)] uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs text-[var(--foreground-secondary)] uppercase tracking-wider">
                    Due Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs text-[var(--foreground-secondary)] uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredPayments.map((payment, index) => {
                  const colors = statusColors[payment.status];

                  return (
                    <motion.tr
                      key={payment.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.05 }}
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm text-white">
                        {payment.eventName}
                      </td>
                      <td className="px-6 py-4 text-sm text-white">
                        {payment.vendorName}
                      </td>
                      <td className="px-6 py-4 text-sm text-[var(--foreground-secondary)]">
                        {payment.category}
                      </td>
                      <td className="px-6 py-4 text-sm text-white font-medium">
                        ${payment.amount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-[var(--foreground-secondary)]">
                        {new Date(payment.dueDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`
                          px-3 py-1 rounded-full text-xs font-medium border capitalize
                          ${colors.bg} ${colors.text} ${colors.border}
                        `}>
                          {payment.status}
                        </span>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between">
            <p className="text-sm text-[var(--foreground-secondary)]">
              Showing {filteredPayments.length} of {payments.length} payments
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-[var(--foreground-secondary)]">Total: </span>
              <span className="text-lg text-white font-bold">
                ${filteredPayments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
