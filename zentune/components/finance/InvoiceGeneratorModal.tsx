import React, { useState } from "react";
import { X, Eye, Download, Send, Calendar, DollarSign } from "lucide-react";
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

interface InvoiceGeneratorModalProps {
  onClose: () => void;
  events: Array<{ id: string; name: string; budget: string }>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  eventPayments: any[];
  onTogglePayment: (paymentId: string) => void;
}

export function InvoiceGeneratorModal({
  onClose,
  events = [],
  invoices = [],
  setInvoices = () => {},
  eventPayments = [],
  onTogglePayment = () => {},
}: InvoiceGeneratorModalProps) {
  const [selectedEvent, setSelectedEvent] = useState(events[0]?.id || "");
  const [showPreview, setShowPreview] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState<Invoice | null>(null);

  const handleGeneratePreview = () => {
    const invoice: Invoice = {
      id: `inv_${Date.now()}`,
      invoiceNumber: `INV-${Date.now()}`,
      eventId: selectedEvent,
      clientId: "default",
      status: "draft",
      issueDate: new Date().toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      subtotal: 5000,
      tax: 425,
      total: 5425,
      items: [
        {
          id: `item_1`,
          description: "Event Planning Services",
          quantity: 1,
          rate: 3000,
          amount: 3000,
        },
        {
          id: `item_2`,
          description: "Venue Coordination",
          quantity: 1,
          rate: 2000,
          amount: 2000,
        },
      ],
      notes: "Payment is due within 30 days. Thank you for your business!",
      includePaymentPlanMessage: true,
    };

    setGeneratedInvoice(invoice);
    setShowPreview(true);
  };

  const handleSaveInvoice = () => {
    if (generatedInvoice) {
      setInvoices((prev) => [generatedInvoice, ...prev]);
      toast.success("Invoice generated and saved");
      onClose();
    }
  };

  const handleSendInvoice = () => {
    if (generatedInvoice) {
      const updatedInvoice = { ...generatedInvoice, status: "sent" as const };
      setInvoices((prev) => [updatedInvoice, ...prev]);
      toast.success("Invoice sent to client");
      onClose();
    }
  };

  if (showPreview && generatedInvoice) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Invoice Preview</h2>
              <p className="text-xs text-slate-600">{generatedInvoice.invoiceNumber}</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          {/* Invoice Preview */}
          <div className="p-8 bg-slate-50">
            <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl mx-auto">
              {/* Header */}
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h1 className="text-3xl font-bold text-slate-900">INVOICE</h1>
                  <p className="text-sm text-slate-600 mt-1">{generatedInvoice.invoiceNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-600">Your Company Name</p>
                  <p className="text-xs text-slate-500">123 Event St.</p>
                  <p className="text-xs text-slate-500">City, State 12345</p>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Issue Date</p>
                  <p className="text-sm font-medium text-slate-900">
                    {new Date(generatedInvoice.issueDate).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Due Date</p>
                  <p className="text-sm font-medium text-slate-900">
                    {new Date(generatedInvoice.dueDate).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Bill To */}
              <div className="mb-8">
                <p className="text-xs text-slate-500 mb-1">Bill To</p>
                <p className="text-sm font-medium text-slate-900">Client Name</p>
                <p className="text-xs text-slate-600">Client Address</p>
              </div>

              {/* Line Items */}
              <table className="w-full mb-8">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-2 text-xs font-semibold text-slate-600">Description</th>
                    <th className="text-right py-2 text-xs font-semibold text-slate-600">Qty</th>
                    <th className="text-right py-2 text-xs font-semibold text-slate-600">Rate</th>
                    <th className="text-right py-2 text-xs font-semibold text-slate-600">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {generatedInvoice.items.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="py-3 text-sm text-slate-900">{item.description}</td>
                      <td className="py-3 text-sm text-slate-600 text-right">{item.quantity}</td>
                      <td className="py-3 text-sm text-slate-600 text-right">${item.rate.toFixed(2)}</td>
                      <td className="py-3 text-sm font-medium text-slate-900 text-right">
                        ${item.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div className="flex justify-end mb-8">
                <div className="w-64">
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="font-medium text-slate-900">${generatedInvoice.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-slate-600">Tax (8.5%)</span>
                    <span className="font-medium text-slate-900">${generatedInvoice.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-3 text-base border-t-2 border-slate-900">
                    <span className="font-bold text-slate-900">Total</span>
                    <span className="font-bold text-emerald-600">${generatedInvoice.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {generatedInvoice.notes && (
                <div className="mb-4">
                  <p className="text-xs text-slate-500 mb-1">Notes</p>
                  <p className="text-sm text-slate-700">{generatedInvoice.notes}</p>
                </div>
              )}

              {/* Payment Plan Message */}
              {generatedInvoice.includePaymentPlanMessage && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-xs text-amber-900">
                    💡 We offer payment plan options. Contact your coordinator to discuss.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="p-5 border-t border-slate-200 flex gap-3">
            <button
              onClick={() => setShowPreview(false)}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Back to Edit
            </button>
            <button
              onClick={handleSaveInvoice}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Save Draft
            </button>
            <button
              onClick={handleSendInvoice}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Send to Client
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Generate Invoice</h2>
            <p className="text-xs text-slate-600">Auto-generate invoice with preview</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Select Event</label>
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

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-blue-900 mb-2">What will be generated?</h4>
            <ul className="text-xs text-blue-800 space-y-1">
              <li>• Professional invoice template</li>
              <li>• Auto-populated event details</li>
              <li>• Payment terms and tax calculations</li>
              <li>• Optional payment plan messaging</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleGeneratePreview}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
            >
              <Eye className="w-4 h-4" />
              Generate & Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export type { Invoice };
