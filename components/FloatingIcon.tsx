"use client";

import { motion, useAnimation } from "framer-motion";
import { useState, useEffect } from "react";
import { Settings } from "lucide-react"; // Using Settings as a placeholder

export function FloatingIcon() {
  const controls = useAnimation();
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const [isMounted, setIsMounted] = useState(false);
  const size = 36; // 3/8 inch is approximately 36px
  const padding = 24;

  useEffect(() => {
    setIsMounted(true);
    const updateSize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Set initial position after mount (bottom right corner)
  useEffect(() => {
    if (windowSize.width > 0) {
      controls.set({
        x: windowSize.width - size - padding,
        y: windowSize.height - size - padding,
      });
    }
  }, [windowSize.width, windowSize.height, controls]);

  const handleDragEnd = (event: any, info: any) => {
    const { point } = info;
    
    // Determine the closest corner
    const isLeft = point.x < windowSize.width / 2;
    const isTop = point.y < windowSize.height / 2;
    
    const x = isLeft ? padding : windowSize.width - size - padding;
    const y = isTop ? padding : windowSize.height - size - padding;
    
    // Animate to the closest corner
    controls.start({
      x,
      y,
      transition: { type: "spring", stiffness: 300, damping: 25 }
    });
  };

  if (!isMounted) return null;

  return (
    <motion.div
      drag
      dragMomentum={false}
      onDragEnd={handleDragEnd}
      animate={controls}
      style={{
        width: size,
        height: size,
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 9999,
        touchAction: "none", // Prevent scrolling while dragging
      }}
      className="rounded-full bg-zinc-900 border border-zinc-700/50 shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing hover:bg-zinc-800 transition-colors backdrop-blur-md"
    >
      {/* 
        This is the placeholder for the icon you'll be updating.
        Currently using Lucide Settings icon as a placeholder.
      */}
      <Settings className="w-4 h-4 text-zinc-400" />
    </motion.div>
  );
}
