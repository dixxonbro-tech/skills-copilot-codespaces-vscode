import { motion } from "framer-motion";
import { useState, useRef } from "react";
import { FileText, DollarSign, CheckCircle, CheckCircle2, Pen, Lock, Shield, Check } from "lucide-react";
import { Button } from "../atoms/Button";

interface ClientSigningPortalProps {
  eventName?: string;
  clientName?: string;
  totalBudget?: number;
  depositDue?: number;
  depositPercentage?: number;
}

export function ClientSigningPortal({
  eventName = "The Miller Wedding",
  clientName = "Sarah & Michael Miller",
  totalBudget = 45000,
  depositDue = 13500,
  depositPercentage = 30
}: ClientSigningPortalProps) {
  const [isSigned, setIsSigned] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 12;

  // Simple signature pad functionality
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    ctx.beginPath();

    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.strokeStyle = "#8B5CF6";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (isDrawing) {
      const canvas = canvasRef.current;
      if (canvas) {
        setSignatureData(canvas.toDataURL());
      }
    }
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureData(null);
    setIsSigned(false);
  };

  const handleSignAndPay = () => {
    if (!signatureData) return;
    setIsSigned(true);
    // Here you would process payment
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#1a0a2e] to-[#0a0a0a]">
      {/* Ambient Purple Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-[var(--purple)] opacity-10 blur-[150px] rounded-full" />
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-[var(--purple)] opacity-10 blur-[150px] rounded-full" />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative border-b border-[var(--purple)]/20 bg-[#1E1E1E]/80 backdrop-blur-sm"
      >
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl text-white mb-1" style={{ fontFamily: "var(--font-display)" }}>
                {eventName}
              </h1>
              <p className="text-sm text-[var(--foreground-secondary)]">Contract Review & Payment</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-[var(--purple)]/20 rounded-lg border border-[var(--purple)]/30">
              <Lock className="w-4 h-4 text-[var(--purple)]" />
              <span className="text-sm text-[var(--purple)]">Secure Portal</span>
            </div>
          </div>

          {/* Security Indicators */}
          <div className="flex items-center gap-6">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-2 px-3 py-1.5 bg-[var(--purple)]/10 rounded-lg border border-[var(--purple)]/20"
            >
              <CheckCircle2 className="w-4 h-4 text-[var(--purple)]" />
              <span className="text-xs text-[var(--purple)]">Document Integrity Verified</span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-2 px-3 py-1.5 bg-[var(--purple)]/10 rounded-lg border border-[var(--purple)]/20"
            >
              <Shield className="w-4 h-4 text-[var(--purple)]" />
              <span className="text-xs text-[var(--purple)]">Secure Payment Encrypted</span>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Split View Layout */}
      <div className="relative max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Document Preview */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[var(--purple)]" />
                  Service Agreement
                </h2>
                <div className="text-sm text-[var(--foreground-secondary)]">
                  Page {currentPage} of {totalPages}
                </div>
              </div>

              {/* Document Viewer */}
              <div className="bg-[#1E1E1E] rounded-2xl border border-[var(--purple)]/20 overflow-hidden">
                <div className="aspect-[8.5/11] p-8 overflow-y-auto custom-scrollbar">
                  <div className="bg-white rounded-lg p-12 text-black min-h-full">
                    {/* Document Content */}
                    <div className="mb-6">
                      <h1 className="text-3xl font-bold mb-2">Event Coordination Services Agreement</h1>
                      <p className="text-gray-600">Date: April 16, 2026</p>
                    </div>

                    <div className="space-y-4 text-sm leading-relaxed">
                      <section>
                        <h2 className="text-xl font-semibold mb-3">1. Parties</h2>
                        <p>
                          This Agreement is entered into between <strong>Zyntune Event Services</strong> ("Coordinator")
                          and <strong>{clientName}</strong> ("Client") for the event titled <strong>{eventName}</strong>.
                        </p>
                      </section>

                      <section>
                        <h2 className="text-xl font-semibold mb-3">2. Scope of Services</h2>
                        <p>The Coordinator agrees to provide the following services:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                          <li>Complete day-of coordination and timeline management</li>
                          <li>Vendor communication and liaison services</li>
                          <li>AI-assisted timeline optimization and gap analysis</li>
                          <li>Guest flow management and transition coordination</li>
                          <li>Emergency contingency planning and execution</li>
                        </ul>
                      </section>

                      <section>
                        <h2 className="text-xl font-semibold mb-3">3. Investment & Payment Terms</h2>
                        <div className="bg-purple-50 p-4 rounded-lg border-2 border-purple-200">
                          <p className="font-semibold mb-2">Total Investment: ${totalBudget.toLocaleString()}</p>
                          <p>Deposit ({depositPercentage}%): ${depositDue.toLocaleString()} — Due upon signing</p>
                          <p>Remaining Balance: ${(totalBudget - depositDue).toLocaleString()} — Due 30 days prior to event</p>
                        </div>
                      </section>

                      <section>
                        <h2 className="text-xl font-semibold mb-3">4. Cancellation Policy</h2>
                        <p>
                          Deposits are non-refundable. Cancellations made more than 90 days prior to the event date
                          will result in retention of the deposit. Cancellations within 90 days require full payment.
                        </p>
                      </section>

                      <section>
                        <h2 className="text-xl font-semibold mb-3">5. Limitation of Liability</h2>
                        <p>
                          The Coordinator shall not be held liable for any vendor no-shows, venue issues, or circumstances
                          beyond reasonable control. Our responsibility is limited to coordination services as outlined above.
                        </p>
                      </section>
                    </div>
                  </div>
                </div>

                {/* Page Navigation */}
                <div className="border-t border-white/10 p-4 flex items-center justify-center gap-4">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 bg-white/5 rounded-lg text-white text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 bg-white/5 rounded-lg text-white text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right: Action Panel (Sticky) */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="sticky top-8 space-y-6"
            >
              {/* Payment Summary */}
              <div className="bg-[#1E1E1E] rounded-2xl p-6 border border-[var(--purple)]/20">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-5 h-5 text-[var(--purple)]" />
                  <h3 className="text-white font-medium">Payment Summary</h3>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--foreground-secondary)]">Total Investment</span>
                    <span className="text-white font-medium">${totalBudget.toLocaleString()}</span>
                  </div>

                  <div className="h-px bg-white/10" />

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--foreground-secondary)]">
                      Deposit ({depositPercentage}%)
                    </span>
                    <span className="text-2xl text-[var(--purple)] font-bold">
                      ${depositDue.toLocaleString()}
                    </span>
                  </div>

                  {/* Budget Chart */}
                  <div className="pt-4">
                    <div className="flex items-center justify-between text-xs text-[var(--foreground-secondary)] mb-2">
                      <span>Due Today</span>
                      <span>Remaining</span>
                    </div>
                    <div className="h-3 bg-white/10 rounded-full overflow-hidden flex">
                      <div
                        className="bg-[var(--purple)]"
                        style={{ width: `${depositPercentage}%` }}
                      />
                      <div className="bg-white/20 flex-1" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Signature Pad */}
              <div className="bg-[#1E1E1E] rounded-2xl p-6 border border-[var(--purple)]/20">
                <div className="flex items-center gap-2 mb-4">
                  <Pen className="w-5 h-5 text-[var(--purple)]" />
                  <h3 className="text-white font-medium">Sign Agreement</h3>
                </div>

                <div className="mb-4">
                  <p className="text-xs text-[var(--foreground-secondary)] mb-3">
                    By signing below, you agree to the terms and conditions outlined in the service agreement.
                  </p>

                  <div className="relative">
                    <canvas
                      ref={canvasRef}
                      width={300}
                      height={150}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="w-full border-2 border-dashed border-[var(--purple)]/30 rounded-lg bg-white/5 cursor-crosshair"
                    />
                    {!signatureData && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="text-sm text-white/30">Sign here</span>
                      </div>
                    )}
                  </div>

                  {signatureData && (
                    <button
                      onClick={clearSignature}
                      className="mt-2 text-xs text-[var(--purple)] hover:underline"
                    >
                      Clear signature
                    </button>
                  )}
                </div>

                <p className="text-xs text-[var(--foreground-secondary)] mb-1">
                  Signing as: <strong className="text-white">{clientName}</strong>
                </p>
              </div>

              {/* Sign & Pay Deposit Button */}
              <motion.button
                onClick={handleSignAndPay}
                disabled={!signatureData || isSigned}
                whileHover={{ scale: signatureData && !isSigned ? 1.02 : 1 }}
                whileTap={{ scale: signatureData && !isSigned ? 0.98 : 1 }}
                className={`
                  w-full py-4 px-6 rounded-xl text-lg font-medium
                  transition-all duration-200
                  flex items-center justify-center gap-2
                  ${signatureData && !isSigned
                    ? "bg-[var(--purple)] hover:bg-[var(--purple-dark)] text-white shadow-2xl shadow-purple-500/40 border-2 border-[var(--purple)]"
                    : "bg-white/10 text-white/40 cursor-not-allowed border-2 border-white/10"
                  }
                `}
              >
                {isSigned ? (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Signed & Processing Payment
                  </>
                ) : (
                  <>
                    <Lock className="w-5 h-5" />
                    Sign & Pay Deposit (${depositDue.toLocaleString()})
                  </>
                )}
              </motion.button>

              {isSigned && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 bg-[var(--purple)]/10 rounded-lg border border-[var(--purple)]/30 text-center"
                >
                  <CheckCircle className="w-8 h-8 text-[var(--purple)] mx-auto mb-2" />
                  <p className="text-sm text-white mb-1">Payment Processing</p>
                  <p className="text-xs text-[var(--foreground-secondary)]">
                    You'll receive a confirmation email shortly
                  </p>
                </motion.div>
              )}

              {/* Security Badges */}
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-xs text-[var(--purple)]">
                  <Shield className="w-4 h-4" />
                  <span>256-bit SSL Encrypted Payment</span>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-[var(--purple)]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Legally Binding Digital Signature</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
