import React, { useState } from "react";
import { X, Plus, Trash2, RefreshCw, Calendar, DollarSign, Play, Pause, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface RecurringPayment {
  id: string;
  name: string;
  amount: number;
  frequency: "weekly" | "biweekly" | "monthly" | "quarterly" | "annually";
  startDate: string;
  endDate?: string;
  category: string;
  vendor: string;
  status: "active" | "paused";
  nextPaymentDate: string;
  autoApprove: boolean;
}

interface RecurringPaymentsModalProps {
  onClose: () => void;
  onAddRecurring: (payment: RecurringPayment) => void;
}

export function RecurringPaymentsModal({ onClose, onAddRecurring }: RecurringPaymentsModalProps) {
  const [recurringPayments, setRecurringPayments] = useState<RecurringPayment[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newPayment, setNewPayment] = useState({
    name: "",
    amount: 0,
    frequency: "monthly" as const,
    startDate: new Date().toISOString().split('T')[0],
    category: "",
    vendor: "",
    autoApprove: false,
  });

  const handleAddPayment = () => {
    if (!newPayment.name || !newPayment.amount || !newPayment.category || !newPayment.vendor) {
      toast.error("Please fill in all required fields");
      return;
    }

    const payment: RecurringPayment = {
      id: `rec_${Date.now()}`,
      ...newPayment,
      status: "active",
      nextPaymentDate: calculateNextPaymentDate(newPayment.startDate, newPayment.frequency),
    };

    setRecurringPayments([...recurringPayments, payment]);
    setShowAddForm(false);
    setNewPayment({
      name: "",
      amount: 0,
      frequency: "monthly",
      startDate: new Date().toISOString().split('T')[0],
      category: "",
      vendor: "",
      autoApprove: false,
    });
    toast.success("Recurring payment created");
  };

  const toggleStatus = (id: string) => {
    setRecurringPayments(prev =>
      prev.map(p => p.id === id ? { ...p, status: p.status === "active" ? "paused" : "active" } : p)
    );
  };

  const deletePayment = (id: string) => {
    setRecurringPayments(prev => prev.filter(p => p.id !== id));
    toast.success("Recurring payment deleted");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-indigo-600" />
              Recurring Payments
            </h2>
            <p className="text-xs text-slate-600">Automate regular vendor payments and subscriptions</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5">
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full mb-4 px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Create Recurring Payment
            </button>
          )}

          {showAddForm && (
            <div className="mb-6 p-4 bg-indigo-50 border-2 border-indigo-200 rounded-xl">
              <h3 className="text-sm font-bold text-slate-900 mb-4">New Recurring Payment</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Payment Name *</label>
                  <input
                    type="text"
                    value={newPayment.name}
                    onChange={(e) => setNewPayment({ ...newPayment, name: e.target.value })}
                    placeholder="E.g., Monthly venue rental"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount *</label>
                  <input
                    type="number"
                    value={newPayment.amount || ''}
                    onChange={(e) => setNewPayment({ ...newPayment, amount: parseFloat(e.target.value) || 0 })}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Frequency *</label>
                  <select
                    value={newPayment.frequency}
                    onChange={(e) => setNewPayment({ ...newPayment, frequency: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Bi-weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="annually">Annually</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    value={newPayment.startDate}
                    onChange={(e) => setNewPayment({ ...newPayment, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
                  <select
                    value={newPayment.category}
                    onChange={(e) => setNewPayment({ ...newPayment, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none"
                  >
                    <option value="">Select category</option>
                    <option value="Venue">Venue</option>
                    <option value="Software">Software/Subscriptions</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Utilities">Utilities</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Vendor *</label>
                  <input
                    type="text"
                    value={newPayment.vendor}
                    onChange={(e) => setNewPayment({ ...newPayment, vendor: e.target.value })}
                    placeholder="Vendor name"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPayment.autoApprove}
                      onChange={(e) => setNewPayment({ ...newPayment, autoApprove: e.target.checked })}
                      className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-400"
                    />
                    Auto-approve and process payments automatically
                  </label>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddPayment}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Create Payment
                </button>
              </div>
            </div>
          )}

          {recurringPayments.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <RefreshCw className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm mb-1">No recurring payments set up</p>
              <p className="text-xs">Create your first automated payment schedule</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recurringPayments.map((payment) => (
                <div key={payment.id} className="p-4 bg-white border-2 border-slate-200 rounded-lg hover:border-indigo-300 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-bold text-slate-900">{payment.name}</h3>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          payment.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}>
                          {payment.status === "active" ? "Active" : "Paused"}
                        </span>
                        {payment.autoApprove && (
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                            Auto-approve
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">{payment.vendor} • {payment.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-slate-900">${payment.amount.toLocaleString()}</p>
                      <p className="text-xs text-slate-500 capitalize">{payment.frequency}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-600 mb-3">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>Next: {new Date(payment.nextPaymentDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      <span>Started: {new Date(payment.startDate).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleStatus(payment.id)}
                      className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
                        payment.status === "active"
                          ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {payment.status === "active" ? (
                        <>
                          <Pause className="w-3 h-3" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" />
                          Resume
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => deletePayment(payment.id)}
                      className="px-3 py-1.5 bg-red-50 text-red-700 rounded text-xs font-medium hover:bg-red-100 transition-colors flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function calculateNextPaymentDate(startDate: string, frequency: string): string {
  const date = new Date(startDate);
  const now = new Date();

  while (date < now) {
    switch (frequency) {
      case "weekly":
        date.setDate(date.getDate() + 7);
        break;
      case "biweekly":
        date.setDate(date.getDate() + 14);
        break;
      case "monthly":
        date.setMonth(date.getMonth() + 1);
        break;
      case "quarterly":
        date.setMonth(date.getMonth() + 3);
        break;
      case "annually":
        date.setFullYear(date.getFullYear() + 1);
        break;
    }
  }

  return date.toISOString().split('T')[0];
}