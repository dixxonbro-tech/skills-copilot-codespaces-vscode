import React, { useState } from "react";
import { X, Clock, Bell, Mail, Send, Plus, Trash2, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface PaymentReminder {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  dueDate: string;
  daysOverdue: number;
  reminderType: "email" | "sms" | "both";
  frequency: "once" | "weekly" | "biweekly";
  lastSent?: string;
  enabled: boolean;
}

interface PaymentRemindersModalProps {
  onClose: () => void;
  invoices: any[];
}

export function PaymentRemindersModal({ onClose, invoices = [] }: PaymentRemindersModalProps) {
  const [reminders, setReminders] = useState<PaymentReminder[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);

  // Get overdue invoices
  const overdueInvoices = invoices.filter(
    inv => inv.status !== "paid" && new Date(inv.dueDate) < new Date()
  );

  const [newReminder, setNewReminder] = useState({
    invoiceId: "",
    reminderType: "email" as const,
    frequency: "weekly" as const,
  });

  const handleAddReminder = () => {
    const selectedInvoice = invoices.find(inv => inv.id === newReminder.invoiceId);
    if (!selectedInvoice) {
      toast.error("Please select an invoice");
      return;
    }

    const daysOverdue = Math.floor(
      (new Date().getTime() - new Date(selectedInvoice.dueDate).getTime()) / (1000 * 60 * 60 * 24)
    );

    const reminder: PaymentReminder = {
      id: `reminder_${Date.now()}`,
      invoiceId: selectedInvoice.id,
      invoiceNumber: selectedInvoice.invoiceNumber,
      clientName: "Client Name", // Would come from context
      amount: selectedInvoice.total,
      dueDate: selectedInvoice.dueDate,
      daysOverdue,
      reminderType: newReminder.reminderType,
      frequency: newReminder.frequency,
      enabled: true,
    };

    setReminders([...reminders, reminder]);
    setShowAddForm(false);
    setNewReminder({
      invoiceId: "",
      reminderType: "email",
      frequency: "weekly",
    });
    toast.success("Payment reminder created");
  };

  const handleSendNow = (id: string) => {
    setReminders(prev =>
      prev.map(r =>
        r.id === id ? { ...r, lastSent: new Date().toISOString() } : r
      )
    );
    toast.success("Reminder sent successfully");
  };

  const handleToggleReminder = (id: string) => {
    setReminders(prev =>
      prev.map(r => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleDeleteReminder = (id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
    toast.success("Reminder deleted");
  };

  const handleSetupAutomation = () => {
    // Auto-create reminders for all overdue invoices
    const newReminders: PaymentReminder[] = overdueInvoices.map(inv => {
      const daysOverdue = Math.floor(
        (new Date().getTime() - new Date(inv.dueDate).getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        id: `reminder_${Date.now()}_${inv.id}`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        clientName: "Client Name",
        amount: inv.total,
        dueDate: inv.dueDate,
        daysOverdue,
        reminderType: "email" as const,
        frequency: "weekly" as const,
        enabled: true,
      };
    });

    setReminders(newReminders);
    toast.success(`Automated reminders set up for ${newReminders.length} overdue invoices`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-600" />
              Payment Reminders
            </h2>
            <p className="text-xs text-slate-600">Automated reminders for overdue invoices</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
              <p className="text-xs text-red-700 font-medium mb-1">Overdue Invoices</p>
              <p className="text-2xl font-bold text-red-600">{overdueInvoices.length}</p>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-center">
              <p className="text-xs text-purple-700 font-medium mb-1">Active Reminders</p>
              <p className="text-2xl font-bold text-purple-600">{reminders.filter(r => r.enabled).length}</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-center">
              <p className="text-xs text-emerald-700 font-medium mb-1">Sent Today</p>
              <p className="text-2xl font-bold text-emerald-600">
                {reminders.filter(
                  r => r.lastSent && new Date(r.lastSent).toDateString() === new Date().toDateString()
                ).length}
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 mb-6">
            {!showAddForm && (
              <>
                <button
                  onClick={() => setShowAddForm(true)}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Create Reminder
                </button>
                <button
                  onClick={handleSetupAutomation}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  Auto-Setup All Overdue
                </button>
              </>
            )}
          </div>

          {/* Add Reminder Form */}
          {showAddForm && (
            <div className="mb-6 p-4 bg-purple-50 border-2 border-purple-200 rounded-xl">
              <h3 className="text-sm font-bold text-slate-900 mb-4">New Payment Reminder</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Select Invoice</label>
                  <select
                    value={newReminder.invoiceId}
                    onChange={(e) => setNewReminder({ ...newReminder, invoiceId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"
                  >
                    <option value="">Choose an invoice</option>
                    {invoices
                      .filter(inv => inv.status !== "paid")
                      .map(inv => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoiceNumber} - ${inv.total.toLocaleString()} - Due: {new Date(inv.dueDate).toLocaleDateString()}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Reminder Type</label>
                    <select
                      value={newReminder.reminderType}
                      onChange={(e) => setNewReminder({ ...newReminder, reminderType: e.target.value as any })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"
                    >
                      <option value="email">Email Only</option>
                      <option value="sms">SMS Only</option>
                      <option value="both">Email + SMS</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
                    <select
                      value={newReminder.frequency}
                      onChange={(e) => setNewReminder({ ...newReminder, frequency: e.target.value as any })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"
                    >
                      <option value="once">Send Once</option>
                      <option value="weekly">Weekly</option>
                      <option value="biweekly">Bi-weekly</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddReminder}
                    className="flex-1 px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Create Reminder
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Reminders List */}
          {reminders.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm mb-1">No payment reminders set up</p>
              <p className="text-xs">Create automated reminders for overdue invoices</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reminders.map((reminder) => (
                <div
                  key={reminder.id}
                  className={`p-4 border-2 rounded-lg transition-all ${
                    reminder.enabled
                      ? "bg-white border-purple-200"
                      : "bg-slate-50 border-slate-200 opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-bold text-slate-900">{reminder.invoiceNumber}</h3>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          reminder.daysOverdue > 30
                            ? "bg-red-50 text-red-700"
                            : reminder.daysOverdue > 14
                            ? "bg-orange-50 text-orange-700"
                            : "bg-amber-50 text-amber-700"
                        }`}>
                          {reminder.daysOverdue} days overdue
                        </span>
                        {reminder.enabled && (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs font-medium">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mb-2">{reminder.clientName} • ${reminder.amount.toLocaleString()}</p>
                      <div className="flex items-center gap-3 text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          {reminder.reminderType === "email" && <Mail className="w-3 h-3" />}
                          {reminder.reminderType === "sms" && <Bell className="w-3 h-3" />}
                          {reminder.reminderType === "both" && (
                            <>
                              <Mail className="w-3 h-3" />
                              <Bell className="w-3 h-3" />
                            </>
                          )}
                          <span className="capitalize">{reminder.reminderType}</span>
                        </span>
                        <span className="capitalize">{reminder.frequency}</span>
                        {reminder.lastSent && (
                          <span className="flex items-center gap-1">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            Last sent: {new Date(reminder.lastSent).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSendNow(reminder.id)}
                      className="flex-1 px-3 py-1.5 bg-purple-50 text-purple-700 rounded text-xs font-medium hover:bg-purple-100 transition-colors flex items-center justify-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      Send Now
                    </button>
                    <button
                      onClick={() => handleToggleReminder(reminder.id)}
                      className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                        reminder.enabled
                          ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {reminder.enabled ? "Pause" : "Resume"}
                    </button>
                    <button
                      onClick={() => handleDeleteReminder(reminder.id)}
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
