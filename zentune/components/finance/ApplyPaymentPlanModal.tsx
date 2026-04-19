import React, { useState } from "react";
import { X, Plus, Calendar, DollarSign, FileSignature, Check } from "lucide-react";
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

interface PaymentPlan {
  id: string;
  invoiceId?: string;
  eventId: string;
  clientId: string;
  totalAmount: number;
  contractGenerated: boolean;
  contractSignedByClient: boolean;
  contractSignedByCompany: boolean;
  contractUrl?: string;
  installments: {
    id: string;
    amount: number;
    dueDate: string;
    status: "pending" | "paid";
    description: string;
  }[];
}

interface ApplyPaymentPlanModalProps {
  onClose: () => void;
  invoice: Invoice;
  paymentPlans: PaymentPlan[];
  setPaymentPlans: React.Dispatch<React.SetStateAction<PaymentPlan[]>>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
}

export function ApplyPaymentPlanModal({
  onClose,
  invoice,
  paymentPlans,
  setPaymentPlans,
  invoices,
  setInvoices,
}: ApplyPaymentPlanModalProps) {
  const [numberOfInstallments, setNumberOfInstallments] = useState(3);
  const [installments, setInstallments] = useState<
    Array<{ id: string; amount: number; dueDate: string; description: string }>
  >([]);
  const [showPreview, setShowPreview] = useState(false);

  const generateInstallments = () => {
    const installmentAmount = invoice.total / numberOfInstallments;
    const today = new Date();
    const newInstallments = Array.from({ length: numberOfInstallments }, (_, index) => {
      const dueDate = new Date(today);
      dueDate.setMonth(dueDate.getMonth() + index + 1);

      return {
        id: `inst_${Date.now()}_${index}`,
        amount: Math.round(installmentAmount * 100) / 100,
        dueDate: dueDate.toISOString().split("T")[0],
        description: `Installment ${index + 1} of ${numberOfInstallments}`,
      };
    });

    // Adjust the last installment to account for rounding
    const totalCalculated = newInstallments.reduce((sum, inst) => sum + inst.amount, 0);
    const difference = invoice.total - totalCalculated;
    if (difference !== 0) {
      newInstallments[newInstallments.length - 1].amount += difference;
    }

    setInstallments(newInstallments);
    setShowPreview(true);
  };

  const handleCreatePaymentPlan = () => {
    const newPlan: PaymentPlan = {
      id: `plan_${Date.now()}`,
      invoiceId: invoice.id,
      eventId: invoice.eventId,
      clientId: invoice.clientId,
      totalAmount: invoice.total,
      contractGenerated: false,
      contractSignedByClient: false,
      contractSignedByCompany: false,
      installments: installments.map((inst) => ({
        ...inst,
        status: "pending" as const,
      })),
    };

    setPaymentPlans((prev) => [...prev, newPlan]);

    // Update invoice to link to payment plan
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoice.id
          ? { ...inv, paymentPlanId: newPlan.id, includePaymentPlanMessage: true }
          : inv
      )
    );

    toast.success("Payment plan created successfully");
    onClose();
  };

  const handleUpdateInstallment = (
    id: string,
    field: "amount" | "dueDate" | "description",
    value: any
  ) => {
    setInstallments((prev) =>
      prev.map((inst) => (inst.id === id ? { ...inst, [field]: value } : inst))
    );
  };

  if (showPreview) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Payment Plan Preview</h2>
              <p className="text-xs text-slate-600">Review and adjust installments</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            {/* Invoice Summary */}
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 mb-2">Invoice Summary</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-600">Invoice Number:</span>
                  <span className="ml-2 font-medium text-slate-900">{invoice.invoiceNumber}</span>
                </div>
                <div>
                  <span className="text-slate-600">Total Amount:</span>
                  <span className="ml-2 font-bold text-emerald-600">
                    ${invoice.total.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Installments */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3">Installment Schedule</h3>
              <div className="space-y-3">
                {installments.map((installment, index) => (
                  <div key={installment.id} className="p-3 bg-white border-2 border-slate-200 rounded-lg">
                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-1 flex items-center justify-center">
                        <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold">
                          {index + 1}
                        </div>
                      </div>
                      <div className="col-span-5">
                        <label className="block text-xs text-slate-500 mb-1">Description</label>
                        <input
                          type="text"
                          value={installment.description}
                          onChange={(e) =>
                            handleUpdateInstallment(installment.id, "description", e.target.value)
                          }
                          className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-xs text-slate-500 mb-1">Due Date</label>
                        <input
                          type="date"
                          value={installment.dueDate}
                          onChange={(e) =>
                            handleUpdateInstallment(installment.id, "dueDate", e.target.value)
                          }
                          className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-xs text-slate-500 mb-1">Amount</label>
                        <input
                          type="number"
                          value={installment.amount}
                          onChange={(e) =>
                            handleUpdateInstallment(
                              installment.id,
                              "amount",
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Verification */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-emerald-900">
                  Total Installment Sum
                </span>
                <span className="text-lg font-bold text-emerald-700">
                  ${installments.reduce((sum, inst) => sum + inst.amount, 0).toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-emerald-700 mt-1">
                {installments.reduce((sum, inst) => sum + inst.amount, 0) === invoice.total
                  ? "✓ Matches invoice total"
                  : "⚠️ Does not match invoice total"}
              </p>
            </div>

            {/* Contract Info */}
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileSignature className="w-4 h-4 text-indigo-600" />
                <h4 className="text-sm font-semibold text-indigo-900">Contract Generation</h4>
              </div>
              <p className="text-xs text-indigo-800">
                A payment plan contract will be generated after creation. Both client and company
                signatures will be required before payments begin.
              </p>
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
              onClick={handleCreatePaymentPlan}
              disabled={
                installments.reduce((sum, inst) => sum + inst.amount, 0) !== invoice.total
              }
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              Create Payment Plan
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
            <h2 className="text-lg font-bold text-slate-900">Apply Payment Plan</h2>
            <p className="text-xs text-slate-600">Create installment schedule for invoice</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Invoice Info */}
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-2">Invoice Details</h3>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Invoice Number:</span>
                <span className="font-medium text-slate-900">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Amount:</span>
                <span className="font-bold text-emerald-600">${invoice.total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Due Date:</span>
                <span className="font-medium text-slate-900">
                  {new Date(invoice.dueDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Number of Installments */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Number of Installments
            </label>
            <select
              value={numberOfInstallments}
              onChange={(e) => setNumberOfInstallments(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-400 outline-none"
            >
              <option value={2}>2 Installments</option>
              <option value={3}>3 Installments</option>
              <option value={4}>4 Installments</option>
              <option value={6}>6 Installments</option>
              <option value={12}>12 Installments</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">
              Each installment: ~$
              {(invoice.total / numberOfInstallments).toFixed(2)}
            </p>
          </div>

          {/* Benefits */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-blue-900 mb-2">Payment Plan Benefits</h4>
            <ul className="text-xs text-blue-800 space-y-1">
              <li>• Make large invoices more manageable for clients</li>
              <li>• Auto-generate payment schedule</li>
              <li>• Digital contract with signatures</li>
              <li>• Track payment status for each installment</li>
            </ul>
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
              onClick={generateInstallments}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              Generate Schedule
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
