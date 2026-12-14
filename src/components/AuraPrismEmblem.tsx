"use client";

import { motion } from "framer-motion";

export function AuraPrismEmblem({ size = 128 }: { size?: number }) {
  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 rounded-full blur-2xl opacity-60"
        style={{
          background:
            "conic-gradient(from 0deg, #00F0FF, #6366F1, #A855F7, #00F0FF)",
        }}
        animate={{ rotate: 360, scale: [0.92, 1.06, 0.92] }}
        transition={{
          rotate: { duration: 14, repeat: Infinity, ease: "linear" },
          scale: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
        }}
      />

      <motion.div
        className="relative z-10 flex items-center justify-center rounded-3xl aura-glass-strong p-3 shadow-2xl"
        style={{ width: size * 0.86, height: size * 0.86 }}
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full drop-shadow-[0_0_16px_rgba(0,240,255,0.45)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id="acePrismLeft"
              x1="15%"
              y1="10%"
              x2="70%"
              y2="90%"
            >
              <stop offset="0%" stopColor="#00F0FF" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient
              id="acePrismRight"
              x1="85%"
              y1="10%"
              x2="30%"
              y2="90%"
            >
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient
              id="acePrismCore"
              x1="50%"
              y1="0%"
              x2="50%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#00F0FF" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          <circle
            cx="60"
            cy="60"
            r="50"
            stroke="#00F0FF"
            strokeOpacity="0.24"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <polygon
            points="60,12 104,84 60,106 16,84"
            fill="url(#acePrismRight)"
            fillOpacity="0.2"
            stroke="#00F0FF"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <polygon
            points="60,12 16,84 60,68"
            fill="url(#acePrismLeft)"
            fillOpacity="0.55"
          />
          <polygon
            points="60,12 104,84 60,68"
            fill="url(#acePrismRight)"
            fillOpacity="0.5"
          />
          <polygon
            points="16,84 60,68 104,84 60,106"
            fill="#070C1A"
            fillOpacity="0.72"
            stroke="#38BDF8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <polygon points="60,31 76,65 60,76 44,65" fill="url(#acePrismCore)" />
        </svg>
      </motion.div>
    </div>
  );
}
