/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { Sparkles, Terminal, Activity } from "lucide-react";

interface SolarisBannerProps {
  isCodeModeActive?: boolean;
  physicsModeActive?: boolean;
  className?: string;
}

export const SolarisBanner: React.FC<SolarisBannerProps> = ({
  isCodeModeActive = false,
  physicsModeActive = false,
  className = "",
}) => {
  // Determine color scheme based on active mode
  const getColors = () => {
    if (physicsModeActive) {
      return {
        bg: "from-blue-950/40 via-cyan-950/20 to-slate-950/40",
        border: "border-cyan-500/25",
        text: "from-cyan-100 via-sky-300 to-indigo-200",
        glow: "shadow-[0_0_50px_rgba(6,182,212,0.15)]",
        star: "from-cyan-400 to-blue-600",
        starGlow: "shadow-cyan-500/50",
        badge: "bg-cyan-500/10 border-cyan-500/20 text-cyan-300",
        icon: "text-cyan-400",
      };
    }
    if (isCodeModeActive) {
      return {
        bg: "from-purple-950/40 via-fuchsia-950/20 to-slate-950/40",
        border: "border-purple-500/25",
        text: "from-purple-100 via-fuchsia-300 to-pink-200",
        glow: "shadow-[0_0_50px_rgba(168,85,247,0.15)]",
        star: "from-purple-400 to-fuchsia-600",
        starGlow: "shadow-purple-500/50",
        badge: "bg-purple-500/10 border-purple-500/20 text-purple-300",
        icon: "text-purple-400",
      };
    }
    return {
      bg: "from-emerald-950/40 via-teal-950/20 to-slate-950/40",
      border: "border-emerald-500/25",
      text: "from-emerald-100 via-teal-300 to-cyan-200",
      glow: "shadow-[0_0_50px_rgba(16,185,129,0.15)]",
      star: "from-emerald-400 to-teal-600",
      starGlow: "shadow-emerald-500/50",
      badge: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      icon: "text-emerald-400",
    };
  };

  const colors = getColors();

  return (
    <div
      id="solaris_ai_banner_container"
      className={`relative w-full max-w-7xl mx-auto rounded-3xl overflow-hidden border bg-gradient-to-r ${colors.bg} ${colors.border} ${colors.glow} backdrop-blur-md p-6 sm:p-8 md:p-10 ${className}`}
    >
      {/* Decorative Grid Background Overlay */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"
        style={{ maskImage: "radial-gradient(circle at 75% 50%, black, transparent 80%)" }}
      />

      {/* Futuristic Orbit Ring Vector Overlay */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] opacity-20 pointer-events-none">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="0.25" strokeDasharray="2,2" className={colors.icon} />
          <circle cx="50" cy="50" r="35" fill="none" stroke="currentColor" strokeWidth="0.5" className={colors.icon} />
          <circle cx="50" cy="50" r="25" fill="none" stroke="currentColor" strokeWidth="0.15" strokeDasharray="5,5" className={colors.icon} />
          <line x1="10" y1="50" x2="90" y2="50" stroke="currentColor" strokeWidth="0.1" className={colors.icon} />
          <line x1="50" y1="10" x2="50" y2="90" stroke="currentColor" strokeWidth="0.1" className={colors.icon} />
        </svg>
      </div>

      {/* Main Content Layout */}
      <div className="relative z-10 flex flex-col md:flex-row items-center md:justify-between gap-8">
        <div className="flex-1 text-center md:text-left space-y-4">
          
          {/* Tagline / Mode Badge */}
          <div className="inline-flex items-center space-x-2">
            <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold tracking-widest uppercase border ${colors.badge}`}>
              {physicsModeActive ? (
                <>
                  <Activity className="w-3 h-3 inline mr-1 animate-pulse" />
                  Telemetry Active
                </>
              ) : isCodeModeActive ? (
                <>
                  <Terminal className="w-3 h-3 inline mr-1" />
                  Parallel Compiler Mode
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  Multimodal Core
                </>
              )}
            </span>
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest hidden sm:inline">
              v1.8.4
            </span>
          </div>

          {/* Title with Gradient Text */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-400">
            SOLARIS <span className={`bg-gradient-to-r ${colors.text} bg-clip-text text-transparent`}>AI</span>
          </h1>

          {/* Description */}
          <p className="text-sm text-zinc-400 max-w-xl font-sans leading-relaxed">
            Unleashing highly optimized parallel thinking nodes and synchronous swarm debate systems. Built for complex logic syntheses, boundary debugging, and cosmic-level algorithmic workflows.
          </p>

          {/* Status Indicators Row */}
          <div className="flex flex-wrap gap-4 pt-2 justify-center md:justify-start font-mono text-[10px] text-zinc-500">
            <div className="flex items-center space-x-1.5">
              <span className={`w-1.5 h-1.5 rounded-full animate-ping ${physicsModeActive ? "bg-cyan-400" : isCodeModeActive ? "bg-purple-400" : "bg-emerald-400"}`} />
              <span className="text-zinc-300 font-medium">FLEET: 12x ACTIVE NODES</span>
            </div>
            <div className="hidden sm:block text-zinc-700">|</div>
            <div className="flex items-center space-x-1.5">
              <span>LATENCY:</span>
              <span className="text-zinc-300 font-medium">14ms</span>
            </div>
            <div className="hidden sm:block text-zinc-700">|</div>
            <div className="flex items-center space-x-1.5">
              <span>REASONING RATE:</span>
              <span className="text-zinc-300 font-medium">99.8% ACC</span>
            </div>
          </div>

        </div>

        {/* Brand Graphic Element - Celestial Solaris Star */}
        <div className="relative shrink-0 w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center">
          
          {/* Cyber-Star Core */}
          <motion.div
            animate={{
              scale: [1, 1.08, 1],
              rotate: 360,
            }}
            transition={{
              scale: { duration: 4, repeat: Infinity, ease: "easeInOut" },
              rotate: { duration: 30, repeat: Infinity, ease: "linear" }
            }}
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr ${colors.star} relative flex items-center justify-center ${colors.starGlow} shadow-[0_0_30px_#000]`}
          >
            {/* Interior geometric accent */}
            <div className="w-3/4 h-3/4 rounded-full border border-white/20 border-dashed" />
            <div className="absolute inset-0 bg-radial-gradient from-white/20 to-transparent" />
          </motion.div>

          {/* Planetary Orbit Ring 1 */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 border border-dashed border-white/10 rounded-full flex items-start justify-center"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 shadow-[0_0_8px_#818cf8] -mt-1.25" />
          </motion.div>

          {/* Planetary Orbit Ring 2 */}
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute inset-4 border border-white/5 rounded-full flex items-end justify-center"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-rose-400 shadow-[0_0_6px_#f43f5e] -mb-0.75" />
          </motion.div>

          {/* Outer glowing particle sparks */}
          <div className="absolute inset-2 bg-gradient-to-tr from-cyan-500/5 via-purple-500/5 to-transparent blur-2xl rounded-full" />
        </div>
      </div>
    </div>
  );
};
