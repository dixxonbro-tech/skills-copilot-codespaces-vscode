'use client';

import { motion, AnimatePresence } from "motion/react";
import { useState, useRef, useEffect } from "react";
import { FileText, DollarSign, CheckCircle, Pen, Lock, Shield, CheckCircle2, X, Loader2, CreditCard, ArrowRight } from "lucide-react";

type FlowState = "review" | "unlocked" | "signing" | "payment" | "processing" | "success";

export default function ClientSigningPortal() {
  // Configuration
  const eventName = "The Miller Wedding";
  const clientName = "Sarah & Michael Miller";
  const totalBudget = 45000;
  const depositDue = 13500;
  const depositPercentage = 30;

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
    ctx.strokeStyle = "#A855F7";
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
    setTimeout(() => {
      setFlowState("success");
    }, 2500);
  };

  const isSuccessState = flowState === "success";

  return (
    <div className={`min-h-screen bg-black text-white selection:bg-purple-500/30 overflow-hidden`}>
      {/* Ambient Glows */}
      <AnimatePresence>
        {!isSuccessState ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-none"
          >
            <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 blur-[150px] rounded-full" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 blur-[150px] rounded-full" />
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 pointer-events-none"
          >
            <div className="absolute inset-0 bg-emerald-900/5 blur-[150px]" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex flex-col h-screen">
        {/* Navigation / Progress */}
        <nav className="px-8 py-4 flex justify-between items-center border-b border-white/5 bg-black/50 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white text-black rounded-xl flex items-center justify-center font-black">Z</div>
            <div>
              <h1 className="text-sm font-black uppercase tracking-widest">{eventName}</h1>
              <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-tighter">Secure Client Onboarding</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/5 rounded-lg">
              <Shield className="w-3 h-3 text-purple-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">256-bit Encrypted</span>
            </div>
            <div className="h-8 w-[1px] bg-white/10" />
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-[10px] font-black text-zinc-600 uppercase">Step</p>
                <p className="text-xs font-black text-white uppercase tracking-widest">
                  {flowState === 'review' || flowState === 'unlocked' ? '01 Review' : flowState === 'signing' ? '02 Sign' : '03 Secure'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full border-2 border-white/10 flex items-center justify-center font-mono text-xs font-bold">
                {flowState === 'review' || flowState === 'unlocked' ? '1' : flowState === 'signing' ? '2' : '3'}
              </div>
            </div>
          </div>
        </nav>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            {flowState === "success" ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 flex items-center justify-center p-8"
              >
                <div className="max-w-xl w-full text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.3, type: "spring" }}
                    className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-[0_0_50px_rgba(16,185,129,0.4)]"
                  >
                    <CheckCircle className="w-12 h-12 text-black" />
                  </motion.div>
                  <h2 className="text-5xl font-black tracking-tighter mb-4">Event Secured.</h2>
                  <p className="text-zinc-500 font-medium mb-12">The contract has been legally executed and your deposit has been successfully processed. Welcome to Zyntune.</p>
                  
                  <div className="grid grid-cols-2 gap-4 mb-12">
                    <div className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl">
                      <p className="text-[10px] font-black text-emerald-500 uppercase mb-1">Receipt ID</p>
                      <p className="text-xl font-black font-mono">#SEC-9281</p>
                    </div>
                    <div className="p-6 bg-white/5 border border-white/5 rounded-3xl text-left">
                      <p className="text-[10px] font-black text-zinc-500 uppercase mb-1">Deposit Paid</p>
                      <p className="text-xl font-black">${depositDue.toLocaleString()}</p>
                    </div>
                  </div>

                  <button className="px-10 py-5 bg-white text-black font-black uppercase tracking-widest text-xs rounded-full hover:bg-emerald-500 hover:text-white transition-all shadow-2xl active:scale-95">
                    Enter Client Portal
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="portal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col lg:flex-row"
              >
                {/* Left: Document View */}
                <div className="flex-1 overflow-hidden flex flex-col bg-[#050505]">
                  <div className="px-8 py-4 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-black uppercase tracking-widest">Master Service Agreement v4.2</span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-600">PAGE {currentPage} OF {totalPages}</span>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-[#0A0A0A]">
                    <div 
                      ref={documentRef}
                      onScroll={handleDocumentScroll}
                      className="max-w-3xl mx-auto bg-white rounded-2xl p-12 text-black shadow-2xl"
                    >
                      <div className="mb-12 border-b-2 border-zinc-100 pb-8">
                        <h1 className="text-4xl font-black tracking-tight mb-2">Service Agreement</h1>
                        <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">Zyntune Event Management & Coordination</p>
                      </div>

                      <div className="space-y-8 text-sm leading-relaxed font-medium text-zinc-800">
                        <section>
                          <h2 className="text-xl font-black tracking-tight mb-4 uppercase">1. Engagement</h2>
                          <p>The Client hereby engages the Coordinator to perform the services described in the Proposal for the event titled <strong>{eventName}</strong>, and the Coordinator hereby accepts such engagement.</p>
                        </section>

                        <section>
                          <h2 className="text-xl font-black tracking-tight mb-4 uppercase">2. Investment Structure</h2>
                          <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-200">
                            <div className="flex justify-between items-center mb-2">
                              <span>Total Event Budget</span>
                              <span className="font-black text-lg">${totalBudget.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center mb-2">
                              <span>Retainer Deposit ({depositPercentage}%)</span>
                              <span className="font-black text-lg text-purple-600">${depositDue.toLocaleString()}</span>
                            </div>
                            <div className="h-px bg-zinc-200 my-4" />
                            <div className="flex justify-between items-center">
                              <span className="text-zinc-500">Remaining Balance</span>
                              <span className="font-black">${(totalBudget - depositDue).toLocaleString()}</span>
                            </div>
                          </div>
                        </section>

                        <section>
                          <h2 className="text-xl font-black tracking-tight mb-4 uppercase">3. Cancellation & Force Majeure</h2>
                          <p>Deposits are non-refundable. In the event of a cancellation by the Client, the deposit shall be retained as liquidated damages. Zyntune is not liable for failure to perform due to acts of God or government regulation.</p>
                        </section>

                        <section>
                          <h2 className="text-xl font-black tracking-tight mb-4 uppercase">4. Client Responsibilities</h2>
                          <p>Client agrees to provide all necessary information, approvals, and content required for the execution of the services in a timely manner. Delays in providing such information may impact the event timeline.</p>
                        </section>

                        <div className="h-96 flex items-center justify-center border-2 border-dashed border-zinc-100 rounded-3xl">
                          <p className="text-zinc-300 font-black uppercase tracking-[0.2em] text-xs">End of Document Preview</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Actions Sidebar */}
                <div className="w-full lg:w-[400px] border-l border-white/10 bg-[#0A0A0A] flex flex-col p-8">
                  <div className="mb-auto">
                    <h2 className="text-2xl font-black tracking-tighter mb-2">Secure & Confirm</h2>
                    <p className="text-zinc-500 text-sm font-medium mb-8">Review the agreement and proceed to secure your date.</p>

                    <div className="space-y-4 mb-8">
                      <div className={`p-5 rounded-2xl border transition-all duration-300 ${flowState === 'review' ? 'bg-white/5 border-white/10' : 'bg-emerald-500/10 border-emerald-500/20 opacity-60'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${flowState === 'review' ? 'bg-white/10 text-white' : 'bg-emerald-500 text-black'}`}>
                            {flowState === 'review' ? '1' : <CheckCircle2 className="w-4 h-4" />}
                          </div>
                          <span className="text-xs font-black uppercase tracking-widest">Read Agreement</span>
                        </div>
                      </div>
                      
                      <div className={`p-5 rounded-2xl border transition-all duration-300 ${flowState === 'signing' ? 'bg-white/5 border-white/10' : flowState === 'payment' || flowState === 'processing' || flowState === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 opacity-60' : 'bg-black border-white/5 opacity-40'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${flowState === 'signing' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : flowState === 'payment' || flowState === 'processing' || flowState === 'success' ? 'bg-emerald-500 text-black' : 'bg-white/5 text-zinc-700'}`}>
                            {flowState === 'payment' || flowState === 'processing' || flowState === 'success' ? <CheckCircle2 className="w-4 h-4" /> : '2'}
                          </div>
                          <span className="text-xs font-black uppercase tracking-widest">Sign Document</span>
                        </div>
                      </div>

                      <div className={`p-5 rounded-2xl border transition-all duration-300 ${flowState === 'payment' || flowState === 'processing' ? 'bg-white/5 border-white/10' : 'bg-black border-white/5 opacity-40'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${flowState === 'payment' || flowState === 'processing' ? 'bg-emerald-500 text-black' : 'bg-white/5 text-zinc-700'}`}>
                            3
                          </div>
                          <span className="text-xs font-black uppercase tracking-widest">Process Deposit</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-8 border-t border-white/5">
                    {flowState === "review" && (
                      <button 
                        disabled 
                        className="w-full h-16 bg-white/5 text-zinc-500 border border-white/5 rounded-2xl flex flex-col items-center justify-center cursor-not-allowed group"
                      >
                        <span className="text-[10px] font-black uppercase tracking-widest mb-1">Locked</span>
                        <span className="text-xs font-black">SCROLL TO BOTTOM TO SIGN</span>
                      </button>
                    )}

                    {flowState === "unlocked" && (
                      <motion.button
                        initial={{ scale: 0.95 }}
                        animate={{ scale: 1 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setFlowState("signing")}
                        className="w-full h-16 bg-white text-black font-black uppercase tracking-widest text-xs rounded-2xl shadow-2xl flex items-center justify-center gap-3"
                      >
                        Sign Agreement <ArrowRight className="w-4 h-4" />
                      </motion.button>
                    )}

                    {(flowState === "payment" || flowState === "processing") && (
                      <motion.button
                        initial={{ scale: 0.95 }}
                        animate={{ scale: 1 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handlePayment}
                        disabled={flowState === "processing"}
                        className="w-full h-16 bg-purple-600 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-2xl flex items-center justify-center gap-3 relative overflow-hidden"
                      >
                        {flowState === "processing" ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <>Pay Deposit (${depositDue.toLocaleString()}) <CreditCard className="w-4 h-4" /></>
                        )}
                      </motion.button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Signing Overlay */}
      <AnimatePresence>
        {flowState === "signing" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-8"
          >
            <motion.div
              initial={{ y: 20, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, scale: 0.95 }}
              className="max-w-2xl w-full bg-[#111] border border-white/10 rounded-[2.5rem] p-10 shadow-2xl"
            >
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h3 className="text-3xl font-black tracking-tighter mb-2">Legal Signature</h3>
                  <p className="text-zinc-500 font-medium">Use your mouse or trackpad to sign below.</p>
                </div>
                <button onClick={() => setFlowState("unlocked")} className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative mb-8 group">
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
                  className="w-full bg-black border-2 border-dashed border-white/10 rounded-2xl cursor-crosshair group-hover:border-purple-500/30 transition-colors"
                />
                {!signatureData && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-xs font-black uppercase tracking-[0.3em] text-zinc-700 group-hover:text-zinc-600 transition-colors">Place Signature Here</span>
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={clearSignature}
                  className="px-8 py-5 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl transition-all"
                >
                  Clear
                </button>
                <button 
                  onClick={handleConfirmSignature}
                  disabled={!signatureData}
                  className="flex-1 px-8 py-5 bg-purple-600 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl shadow-purple-600/20"
                >
                  Confirm & Proceed
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
