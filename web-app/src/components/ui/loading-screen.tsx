'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dumbbell } from 'lucide-react';

export function LoadingScreen() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if it already loaded in this tab session
    const hasLoaded = sessionStorage.getItem('spotr_loaded');
    if (hasLoaded) {
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(false);
      sessionStorage.setItem('spotr_loaded', 'true');
    }, 3600);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ 
            opacity: 0,
            y: -80,
            filter: 'blur(12px)',
            transition: { duration: 0.8, ease: [0.85, 0, 0.15, 1] } 
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black text-white pointer-events-auto"
        >
          {/* Animated Background Gradients */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.6, 0.3],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] rounded-full bg-emerald-500/20 blur-[100px]"
            />
            <motion.div
              animate={{
                scale: [1.2, 1, 1.2],
                opacity: [0.4, 0.7, 0.4],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] rounded-full bg-blue-500/20 blur-[100px]"
            />
          </div>

          <div className="relative z-10 flex flex-col items-center gap-6">
            {/* Rotating glowing logo */}
            <motion.div
              initial={{ scale: 0.5, rotate: -180, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 15, delay: 0.1 }}
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center shadow-lg shadow-emerald-500/25 relative group"
            >
              {/* Pulsing ring */}
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-2xl border-2 border-emerald-400/50"
              />
              <Dumbbell className="w-8 h-8 text-black stroke-[2.5]" />
            </motion.div>

            <div className="text-center space-y-2">
              {/* Text Letter-by-Letter tracking reveal */}
              <motion.h1 
                initial={{ letterSpacing: "2px", opacity: 0, filter: "blur(4px)" }}
                animate={{ letterSpacing: "6px", opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
                className="font-heading text-3xl font-black tracking-[6px] uppercase bg-gradient-to-r from-white via-neutral-200 to-neutral-400 bg-clip-text text-transparent pl-[6px]"
              >
                SPOTR
              </motion.h1>

              {/* Tagline */}
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut", delay: 0.6 }}
                className="text-[11px] text-neutral-400 tracking-[1.5px] uppercase font-medium"
              >
                ur new gym buddy
              </motion.p>
            </div>
            
            {/* Linear Progress Bar */}
            <div className="w-36 h-[2px] bg-neutral-800 rounded-full overflow-hidden mt-2">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 3.2, ease: "easeInOut", delay: 0.2 }}
                className="h-full bg-gradient-to-r from-emerald-400 to-blue-500 w-full"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
