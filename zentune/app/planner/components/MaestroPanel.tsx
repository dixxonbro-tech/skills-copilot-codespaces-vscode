"use client";

import { useState } from "react";

export default function MaestroPanel() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* The Floating Trigger Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-8 right-8 w-14 h-14 bg-zen-emerald rounded-full shadow-lg shadow-zen-emerald/20 flex items-center justify-center hover:scale-105 transition-transform z-40 ${isOpen ? "opacity-0 scale-90" : "opacity-100 scale-100"}`}
      >
        <span className="text-white font-serif text-2xl italic">Z</span>
      </button>

      {/* The Slide-Out Chat Interface */}
      <div 
        className={`fixed top-0 right-0 h-full w-96 bg-zen-card border-l border-zen-muted/20 shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="p-6 border-b border-zen-muted/20 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-medium text-zen-emerald flex items-center gap-2">
              <span className="font-serif italic text-xl">Z</span> Zynn
            </h2>
            <p className="text-xs text-zen-muted mt-1">System Online</p>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="text-zen-muted hover:text-zen-text transition-colors p-2"
          >
            {/* Simple SVG 'X' Icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Chat History Area */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-4">
          <div className="bg-zen-bg border border-zen-emerald/20 p-4 rounded-xl rounded-tl-none self-start max-w-[85%]">
            <p className="text-sm text-zen-text">
              Dashboard loaded successfully. All financial modules are synced. How can I assist you with your events today?
            </p>
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-zen-muted/20 bg-zen-bg">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Command Zynn..." 
              className="w-full bg-zen-card border border-zen-muted/30 rounded-lg py-3 px-4 text-sm text-zen-text placeholder:text-zen-muted focus:outline-none focus:border-zen-emerald focus:ring-1 focus:ring-zen-emerald transition-all"
            />
            <button className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-zen-emerald hover:text-emerald-400 transition-colors">
              {/* Simple SVG Send Icon */}
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
