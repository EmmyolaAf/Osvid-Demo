"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkle } from "lucide-react";

export default function FaithTicker() {
  const phrase = "Jesus loves you • Don't die in your sins";

  return (
    <div
      className="relative w-full overflow-hidden bg-gradient-to-r from-amber-50/30 via-slate-50/70 to-amber-50/30 border-y border-amber-100/60 py-2.5 sm:py-3.5 select-none transition-opacity"
      aria-label="Inspirational quote"
    >
      {/* Left and Right Edge Gentle Vignette Fades */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-32 bg-gradient-to-r from-white via-white/80 to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-32 bg-gradient-to-l from-white via-white/80 to-transparent z-10" />

      {/* Smooth Marquee Drift */}
      <motion.div
        className="flex whitespace-nowrap will-change-transform cursor-default"
        animate={{
          x: ["0%", "-50%"],
        }}
        transition={{
          duration: 35,
          ease: "linear",
          repeat: Infinity,
        }}
        whileHover={{
          // Subtle pause / slow down on hover for easy reading
          animationPlayState: "paused",
        }}
      >
        {/* Render repeated segments for seamless infinite drift */}
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-6 sm:gap-10 mx-10 sm:mx-20 shrink-0"
          >
            <Sparkle
              size={12}
              className="text-amber-500/40 fill-amber-500/20 shrink-0"
              aria-hidden="true"
            />
            <span
              className="text-amber-950/70 tracking-wide text-sm sm:text-base md:text-lg font-medium"
              style={{
                fontFamily:
                  "'Segoe Script', 'Brush Script MT', 'Dancing Script', 'Caveat', 'Great Vibes', 'Playfair Display', Georgia, cursive, serif",
                fontStyle: "italic",
              }}
            >
              {phrase}
            </span>
            <span className="text-amber-400/40 text-xs sm:text-sm font-light select-none">
              ~
            </span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
