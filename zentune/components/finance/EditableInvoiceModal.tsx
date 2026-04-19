import React, { useState } from "react";
import { X, Plus, Eye, FileText, Clock, Download, Send, Pencil } from "lucide-react";
import { toast } from "sonner";

interface Invoice {
  id: string;
  invoiceNumber: string;
  eventId: string;
  clientId: string;
  status: "draft" | "sent" | "paid" | "overdue";
  issueDate: string;
  dueDate: string;
  subtotal: number;
  tax: number;
  total: number;
  items: {
    id: string;
    description: string;
    quantity: number;
    rate: number;
    amount: number;
  }[];
  notes: string;
  includePaymentPlanMessage: boolean;
  paymentPlanId?: string;
}

interface EditableInvoiceModalProps {
  onClose: () => void;
  events: Array<{ id: string; name: string; budget: string }>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  eventPayments: any[];
  onTogglePayment: (paymentId: string) => void;
}

export function EditableInvoiceModal({
  onClose,
  events = [],
  invoices = [],
  setInvoices = () => {},
  eventPayments = [],
  onTogglePayment = () => {},
}: EditableInvoiceModalProps) {
  const [selectedEvent, setSelectedEvent] = useState(events[0]?.id || "");
  const [invoiceNumber, setInvoiceNumber] = useState(`INV-${Date.now()}`);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [items, setItems] = useState<
    Array<{ id: string; description: string; quantity: number; rate: number; amount: number }>
  >([{ id: `item_${Date.now()}`, description: "", quantity: 1, rate: 0, amount: 0 }]);
  const [notes, setNotes] = useState("");
  const [taxRate, setTaxRate] = useState(8.5);
  const [includePaymentPlanMessage, setIncludePaymentPlanMessage] = useState(true);

  const eventPaymentsForSelected = eventPayments.filter(
    (p) => p.eventId === selectedEvent && p.includeInInvoice
  );

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const tax = (subtotal * taxRate) / 100;
  const paymentsCredit = eventPaymentsForSelected.reduce((sum, p) => sum + p.amount, 0);
  const total = subtotal + tax - paymentsCredit;

  const handleAddItem = () => {
    setItems([...items, { id: `item_${Date.now()}`, description: "", quantity: 1, rate: 0, amount: 0 }]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const handleItemChange = (id: string, field: string, value: any) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === "quantity" || field === "rate") {
            updated.amount = updated.quantity * updated.rate;
          }
          return updated;
        }
        return item;
      })
    );
  };

  const handleSaveInvoice = () => {
    const invoice: Invoice = {
      id: `inv_${Date.now()}`,
      invoiceNumber,
      eventId: selectedEvent,
      clientId: "default",
      status: "draft",
      issueDate,
      dueDate,
      subtotal,
      tax,
      total,
      items,
      notes,
      includePaymentPlanMessage,
    };

    setInvoices((prev) => [invoice, ...prev]);
    toast.success("Invoice saved as draft");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Editable Invoice</h2>
            <p className="text-xs text-slate-600">Build your invoice line by line</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Event</label>
              <select
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-400 outline-none"
              >
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Invoice Number</label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-400 outline-none"
              />
            </div>
          </div>

          {/* Line Items */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Line Items</label>
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-slate-600">
                <div className="col-span-5">Description</div>
                <div className="col-span-2">Qty</div>
                <div className="col-span-2">Rate</div>
                <div className="col-span-2">Amount</div>
                <div className="col-span-1"></div>
              </div>
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => handleItemChange(item.id, "description", e.target.value)}
                    placeholder="Item description"
                    className="col-span-5 px-2 py-2 border border-slate-300 rounded text-sm outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => handleItemChange(item.id, "quantity", parseFloat(e.target.value))}
                    placeholder="1"
                    className="col-span-2 px-2 py-2 border border-slate-300 rounded text-sm outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                  <input
                    type="number"
                    value={item.rate}
                    onChange={(e) => handleItemChange(item.id, "rate", parseFloat(e.target.value))}
                    placeholder="0.00"
                    className="col-span-2 px-2 py-2 border border-slate-300 rounded text-sm outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                  <div className="col-span-2 px-2 py-2 bg-slate-50 border border-slate-200 rounded text-sm font-semibold text-slate-900 flex items-center justify-center">
                    ${item.amount.toFixed(2)}
                  </div>
                  <button
                    onClick={() => handleRemoveItem(item.id)}
                    className="col-span-1 p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={handleAddItem}
              className="mt-2 text-xs sm:text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Add Line Item
            </button>
          </div>

          {/* Payments Credit */}
          {eventPaymentsForSelected.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <h4 className="text-sm font-semibold text-blue-900 mb-2">Payments Already Made</h4>
              <div className="space-y-1 text-xs text-blue-800">
                {eventPaymentsForSelected.map((payment) => (
                  <div key={payment.id} className="flex justify-between">
                    <span>{payment.description}</span>
                    <span className="font-semibold">-${payment.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Payment terms, thank you message, etc."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
            />
          </div>

          {/* Payment Plan Message Toggle */}
          <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <input
              type="checkbox"
              checked={includePaymentPlanMessage}
              onChange={(e) => setIncludePaymentPlanMessage(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-400"
            />
            <label className="text-sm text-slate-700">
              Include message:{" "}
              <span className="font-medium">
                "We offer payment plan options. Contact your coordinator to discuss."
              </span>
            </label>
          </div>

          {/* Total Summary */}
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-slate-600">Subtotal</span>
              <span className="text-sm font-semibold text-slate-900">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600">Tax</span>
                <input
                  type="number"
                  value={taxRate}
                  onChange={(e) => setTaxRate(parseFloat(e.target.value))}
                  className="w-16 px-2 py-1 border border-slate-300 rounded text-xs"
                />
                <span className="text-xs text-slate-600">%</span>
              </div>
              <span className="text-sm font-semibold text-slate-900">${tax.toFixed(2)}</span>
            </div>
            {paymentsCredit > 0 && (
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-slate-600">Payments Credit</span>
                <span className="text-sm font-semibold text-emerald-600">
                  -${paymentsCredit.toFixed(2)}
                </span>
              </div>
            )}
            <div className="border-t border-slate-300 pt-2 flex justify-between items-center">
              <span className="text-base font-bold text-slate-900">Total Due</span>
              <span className="text-xl font-bold text-emerald-600">${total.toFixed(2)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveInvoice}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Save Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Export the types for use in other files
export type { Invoice };
