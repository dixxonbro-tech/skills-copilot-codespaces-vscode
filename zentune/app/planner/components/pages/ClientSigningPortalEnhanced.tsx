import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import { FileText, DollarSign, CheckCircle, Pen, Lock, Shield, CheckCircle2, X, Loader2, CreditCard } from "lucide-react";

interface ClientSigningPortalEnhancedProps {
  eventName?: string;
  clientName?: string;
  totalBudget?: number;
  depositDue?: number;
  depositPercentage?: number;
}

type FlowState = "review" | "unlocked" | "signing" | "payment" | "processing" | "success";

export function ClientSigningPortalEnhanced({
  eventName = "The Miller Wedding",
  clientName = "Sarah & Michael Miller",
  totalBudget = 45000,
  depositDue = 13500,
  depositPercentage = 30
}: ClientSigningPortalEnhancedProps) {
  // State management
  const [flowState, setFlowState] = useState<FlowState>("review");
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 12;

  const documentRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Scroll detection
  const handleDocumentScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    const isAtBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 50;

    if (isAtBottom && !hasScrolledToBottom) {
      setHasScrolledToBottom(true);
      setFlowState("unlocked");
    }
  };

  // Signature pad functionality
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
    ctx.lineWidth = 3;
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
  };

  const handleConfirmSignature = () => {
    if (!signatureData) return;
    setFlowState("payment");
  };

  const handlePayment = () => {
    setFlowState("processing");

    // Simulate payment processing
    setTimeout(() => {
      setFlowState("success");
    }, 2000);
  };

  // Success state uses emerald
  const isSuccessState = flowState === "success";

  return (
    <div className={`min-h-screen transition-colors duration-500 ${
      isSuccessState
        ? "bg-gradient-to-br from-[#0a0a0a] via-[#0a2e1a] to-[#0a0a0a]"
        : "bg-gradient-to-br from-[#0a0a0a] via-[#1a0a2e] to-[#0a0a0a]"
    }`}>
      {/* Ambient Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            opacity: isSuccessState ? 0.15 : 0.1,
            backgroundColor: isSuccessState ? "#10B981" : "#8B5CF6"
          }}
          transition={{ duration: 0.5 }}
          className="absolute top-1/4 right-1/4 w-96 h-96 blur-[150px] rounded-full"
        />
        <motion.div
          animate={{
            opacity: isSuccessState ? 0.15 : 0.1,
            backgroundColor: isSuccessState ? "#10B981" : "#8B5CF6"
          }}
          transition={{ duration: 0.5 }}
          className="absolute bottom-1/4 left-1/4 w-96 h-96 blur-[150px] rounded-full"
        />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative border-b transition-colors duration-500 ${
          isSuccessState
            ? "border-[#10B981]/20 bg-[#1E1E1E]/80"
            : "border-[var(--purple)]/20 bg-[#1E1E1E]/80"
        } backdrop-blur-sm`}
      >
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl text-white mb-1" style={{ fontFamily: "var(--font-display)" }}>
                {eventName}
              </h1>
              <p className="text-sm text-[var(--foreground-secondary)]">
                {isSuccessState ? "Event Secured" : "Contract Review & Payment"}
              </p>
            </div>
            <motion.div
              animate={{
                borderColor: isSuccessState ? "#10B981" : "#8B5CF6",
                backgroundColor: isSuccessState ? "rgba(16, 185, 129, 0.2)" : "rgba(139, 92, 246, 0.2)"
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border"
            >
              <Lock className={`w-4 h-4 ${isSuccessState ? "text-[#10B981]" : "text-[var(--purple)]"}`} />
              <span className={`text-sm ${isSuccessState ? "text-[#10B981]" : "text-[var(--purple)]"}`}>
                Secure Portal
              </span>
            </motion.div>
          </div>

          {/* Security Indicators */}
          {!isSuccessState && (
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
          )}
        </div>
      </motion.div>

      {/* Success State - Full Screen */}
      <AnimatePresence>
        {flowState === "success" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex items-center justify-center z-50 bg-[#121212]/95 backdrop-blur-xl"
          >
            <div className="max-w-2xl w-full text-center px-8">
              {/* Large Checkmark */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                className="w-32 h-32 bg-[#10B981] rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-emerald-500/50"
              >
                <CheckCircle className="w-20 h-20 text-white" />
              </motion.div>

              {/* Success Message */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <h1 className="text-5xl text-white mb-4" style={{ fontFamily: "var(--font-display)" }}>
                  Event Secured
                </h1>
                <p className="text-2xl text-[var(--foreground-secondary)] mb-8">
                  Your planner has been notified
                </p>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-8">
                  <div className="p-4 bg-white/5 rounded-xl border border-[#10B981]/20">
                    <p className="text-sm text-[var(--foreground-secondary)] mb-1">Deposit Paid</p>
                    <p className="text-2xl text-[#10B981] font-bold">${depositDue.toLocaleString()}</p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-xl border border-[#10B981]/20">
                    <p className="text-sm text-[var(--foreground-secondary)] mb-1">Remaining</p>
                    <p className="text-2xl text-white font-bold">${(totalBudget - depositDue).toLocaleString()}</p>
                  </div>
                </div>

                <div className="p-6 bg-[#10B981]/10 rounded-2xl border border-[#10B981]/30 inline-block">
                  <p className="text-sm text-[#10B981]">
                    ✓ Contract Signed<br />
                    ✓ Payment Processed<br />
                    ✓ Event Planning Begins
                  </p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content - Hidden in Success State */}
      {flowState !== "success" && (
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

                {/* Document Viewer with Scroll Detection */}
                <div className="bg-[#1E1E1E] rounded-2xl border border-[var(--purple)]/20 overflow-hidden">
                  <div
                    ref={documentRef}
                    onScroll={handleDocumentScroll}
                    className="aspect-[8.5/11] p-8 overflow-y-auto custom-scrollbar"
                  >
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

                        {/* Additional filler content to enable scrolling */}
                        <section>
                          <h2 className="text-xl font-semibold mb-3">6. Force Majeure</h2>
                          <p>
                            Neither party shall be liable for any failure to perform due to unforeseen circumstances or causes
                            beyond their reasonable control, including acts of God, natural disasters, pandemics, or government actions.
                          </p>
                        </section>

                        <section>
                          <h2 className="text-xl font-semibold mb-3">7. Governing Law</h2>
                          <p>
                            This Agreement shall be governed by and construed in accordance with the laws of the State of California,
                            without regard to its conflict of law provisions.
                          </p>
                        </section>

                        <div className="mt-12 pt-8 border-t-2 border-purple-200">
                          <p className="text-center text-lg font-semibold text-purple-700">
                            ✓ End of Agreement - You may now proceed to sign
                          </p>
                        </div>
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
                {/* Payment Summary - Always Visible */}
                <motion.div
                  animate={{
                    opacity: flowState === "payment" || flowState === "processing" ? 1 : 0.6,
                  }}
                  className="bg-[#1E1E1E] rounded-2xl p-6 border border-[var(--purple)]/20"
                >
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
                </motion.div>

                {/* Action Button - State Dependent */}
                <AnimatePresence mode="wait">
                  {/* State 1: Locked - Scroll to Bottom */}
                  {flowState === "review" && (
                    <motion.button
                      key="locked"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      disabled
                      className="w-full py-4 px-6 rounded-xl text-lg font-medium bg-white/10 text-white/40 cursor-not-allowed border-2 border-white/10 flex items-center justify-center gap-2"
                    >
                      <Lock className="w-5 h-5" />
                      Scroll to Bottom to Sign
                    </motion.button>
                  )}

                  {/* State 2: Unlocked - Acknowledge & Sign */}
                  {flowState === "unlocked" && (
                    <motion.button
                      key="unlocked"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setFlowState("signing")}
                      className="w-full py-4 px-6 rounded-xl text-lg font-medium bg-[var(--purple)] hover:bg-[var(--purple-dark)] text-white shadow-2xl shadow-purple-500/40 border-2 border-[var(--purple)] flex items-center justify-center gap-2"
                    >
                      <Pen className="w-5 h-5" />
                      Acknowledge & Sign
                    </motion.button>
                  )}

                  {/* State 4: Payment Ready */}
                  {flowState === "payment" && (
                    <motion.button
                      key="payment"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handlePayment}
                      className="w-full py-4 px-6 rounded-xl text-lg font-medium bg-[var(--purple)] hover:bg-[var(--purple-dark)] text-white shadow-2xl shadow-purple-500/40 border-2 border-[var(--purple)] flex items-center justify-center gap-2"
                    >
                      <CreditCard className="w-5 h-5" />
                      Pay Deposit (${depositDue.toLocaleString()})
                    </motion.button>
                  )}

                  {/* State 5: Processing */}
                  {flowState === "processing" && (
                    <motion.button
                      key="processing"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      disabled
                      className="w-full py-4 px-6 rounded-xl text-lg font-medium bg-[var(--purple)] text-white border-2 border-[var(--purple)] flex items-center justify-center gap-2 cursor-wait"
                    >
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* Security Badges */}
                {(flowState as FlowState) !== "success" && (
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
                )}
              </motion.div>
            </div>
          </div>
        </div>
      )}

      {/* Signature Modal Overlay - State 3 */}
      <AnimatePresence>
        {flowState === "signing" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="max-w-2xl w-full bg-[#1E1E1E] rounded-3xl p-8 border-2 border-[var(--purple)]/30 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Pen className="w-6 h-6 text-[var(--purple)]" />
                  <h2 className="text-2xl text-white font-medium">Digital Signature</h2>
                </div>
                <button
                  onClick={() => setFlowState("unlocked")}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-white/60" />
                </button>
              </div>

              <p className="text-sm text-[var(--foreground-secondary)] mb-6">
                By signing below, you agree to the terms and conditions outlined in the service agreement.
              </p>

              {/* Signature Canvas */}
              <div className="mb-6">
                <div className="relative">
                  <canvas
                    ref={canvasRef}
                    width={600}
                    height={200}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full border-2 border-dashed border-[var(--purple)]/30 rounded-xl bg-white/5 cursor-crosshair"
                  />
                  {!signatureData && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="text-sm text-white/30">Sign here with your mouse or finger</span>
                    </div>
                  )}
                </div>

                {signatureData && (
                  <button
                    onClick={clearSignature}
                    className="mt-3 text-sm text-[var(--purple)] hover:underline"
                  >
                    Clear signature
                  </button>
                )}
              </div>

              <p className="text-sm text-[var(--foreground-secondary)] mb-6">
                Signing as: <strong className="text-white">{clientName}</strong>
              </p>

              {/* Confirm Button */}
              <motion.button
                onClick={handleConfirmSignature}
                disabled={!signatureData}
                whileHover={{ scale: signatureData ? 1.02 : 1 }}
                whileTap={{ scale: signatureData ? 0.98 : 1 }}
                className={`
                  w-full py-4 px-6 rounded-xl text-lg font-medium
                  transition-all duration-200
                  flex items-center justify-center gap-2
                  ${signatureData
                    ? "bg-[var(--purple)] hover:bg-[var(--purple-dark)] text-white shadow-2xl shadow-purple-500/40 border-2 border-[var(--purple)]"
                    : "bg-white/10 text-white/40 cursor-not-allowed border-2 border-white/10"
                  }
                `}
              >
                <CheckCircle className="w-5 h-5" />
                Confirm Signature
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
