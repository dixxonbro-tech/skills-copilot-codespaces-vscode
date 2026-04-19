import React, { useState } from "react";
import { X, Plus, Clock, FileSignature, Check, Download, Trash2 } from "lucide-react";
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

interface PaymentPlanManagerModalProps {
  onClose: () => void;
  invoices: Invoice[];
  paymentPlans: PaymentPlan[];
  setPaymentPlans: React.Dispatch<React.SetStateAction<PaymentPlan[]>>;
}

export function PaymentPlanManagerModal({
  onClose,
  invoices = [],
  paymentPlans = [],
  setPaymentPlans = () => {},
}: PaymentPlanManagerModalProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const selectedPlan = paymentPlans.find((p) => p.id === selectedPlanId);

  const handleGenerateContract = (planId: string) => {
    setPaymentPlans((prev) =>
      prev.map((plan) =>
        plan.id === planId
          ? { ...plan, contractGenerated: true, contractUrl: `contract_${planId}.pdf` }
          : plan
      )
    );
    toast.success("Contract generated successfully");
  };

  const handleSignContract = (planId: string, signer: "client" | "company") => {
    setPaymentPlans((prev) =>
      prev.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              contractSignedByClient:
                signer === "client" ? true : plan.contractSignedByClient,
              contractSignedByCompany:
                signer === "company" ? true : plan.contractSignedByCompany,
            }
          : plan
      )
    );
    toast.success(`Contract signed by ${signer}`);
  };

  const handleDeletePlan = (planId: string) => {
    setPaymentPlans((prev) => prev.filter((p) => p.id !== planId));
    if (selectedPlanId === planId) {
      setSelectedPlanId(null);
    }
    toast.success("Payment plan deleted");
  };

  const handleMarkInstallmentPaid = (planId: string, installmentId: string) => {
    setPaymentPlans((prev) =>
      prev.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              installments: plan.installments.map((inst) =>
                inst.id === installmentId ? { ...inst, status: "paid" as const } : inst
              ),
            }
          : plan
      )
    );
    toast.success("Installment marked as paid");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Payment Plan Manager</h2>
            <p className="text-xs text-slate-600">Manage installment plans and contracts</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Payment Plans List */}
          <div className="p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">All Payment Plans</h3>
            {paymentPlans.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No payment plans created yet</p>
                <p className="text-xs mt-1">Create plans from invoices</p>
              </div>
            ) : (
              <div className="space-y-2">
                {paymentPlans.map((plan) => {
                  const invoice = invoices.find((inv) => inv.id === plan.invoiceId);
                  const paidCount = plan.installments.filter((i) => i.status === "paid").length;
                  const totalCount = plan.installments.length;
                  const isFullySigned = plan.contractSignedByClient && plan.contractSignedByCompany;

                  return (
                    <button
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                        selectedPlanId === plan.id
                          ? "border-emerald-400 bg-emerald-50"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-900">
                            {invoice?.invoiceNumber || "Unknown Invoice"}
                          </p>
                          <p className="text-xs text-slate-600">
                            {paidCount} of {totalCount} installments paid
                          </p>
                        </div>
                        {isFullySigned && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-xs font-medium flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Signed
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Total</span>
                        <span className="font-semibold text-slate-900">
                          ${plan.totalAmount.toLocaleString()}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Plan Details */}
          <div className="p-5">
            {selectedPlan ? (
              <div>
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900">Plan Details</h3>
                  <button
                    onClick={() => handleDeletePlan(selectedPlan.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Contract Status */}
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-4">
                  <h4 className="text-sm font-semibold text-indigo-900 mb-3 flex items-center gap-2">
                    <FileSignature className="w-4 h-4" />
                    Contract Status
                  </h4>
                  <div className="space-y-2">
                    {!selectedPlan.contractGenerated ? (
                      <button
                        onClick={() => handleGenerateContract(selectedPlan.id)}
                        className="w-full px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs hover:bg-indigo-700 transition-colors"
                      >
                        Generate Contract
                      </button>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-indigo-900">Client Signature</span>
                          {selectedPlan.contractSignedByClient ? (
                            <span className="text-emerald-600 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Signed
                            </span>
                          ) : (
                            <button
                              onClick={() => handleSignContract(selectedPlan.id, "client")}
                              className="px-2 py-1 bg-white border border-indigo-300 text-indigo-700 rounded hover:bg-indigo-50 transition-colors"
                            >
                              Mark Signed
                            </button>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-indigo-900">Company Signature</span>
                          {selectedPlan.contractSignedByCompany ? (
                            <span className="text-emerald-600 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Signed
                            </span>
                          ) : (
                            <button
                              onClick={() => handleSignContract(selectedPlan.id, "company")}
                              className="px-2 py-1 bg-white border border-indigo-300 text-indigo-700 rounded hover:bg-indigo-50 transition-colors"
                            >
                              Mark Signed
                            </button>
                          )}
                        </div>
                        {selectedPlan.contractUrl && (
                          <button className="w-full px-3 py-2 bg-white border border-indigo-300 text-indigo-700 rounded-lg text-xs hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2">
                            <Download className="w-3 h-3" />
                            Download Contract
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Installments */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">Installment Schedule</h4>
                  <div className="space-y-2">
                    {selectedPlan.installments.map((installment, index) => (
                      <div
                        key={installment.id}
                        className={`p-3 rounded-lg border-2 ${
                          installment.status === "paid"
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-slate-900">
                              Installment {index + 1}
                            </p>
                            <p className="text-xs text-slate-600">{installment.description}</p>
                          </div>
                          {installment.status === "paid" ? (
                            <span className="px-2 py-0.5 bg-emerald-600 text-white rounded text-xs font-medium flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Paid
                            </span>
                          ) : (
                            <button
                              onClick={() =>
                                handleMarkInstallmentPaid(selectedPlan.id, installment.id)
                              }
                              className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs hover:bg-slate-200 transition-colors"
                            >
                              Mark Paid
                            </button>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">
                            Due: {new Date(installment.dueDate).toLocaleDateString()}
                          </span>
                          <span className="font-bold text-slate-900">
                            ${installment.amount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total Summary */}
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Total Plan Amount</span>
                    <span className="text-lg font-bold text-emerald-600">
                      ${selectedPlan.totalAmount.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">
                <div className="text-center">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Select a payment plan to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 border-t border-slate-200">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export type { PaymentPlan };
