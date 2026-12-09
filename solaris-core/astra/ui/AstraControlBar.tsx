/**
 * Astra - Header Control Button / Bar
 * 
 * Embeddable button that launches Astra or shows immediate voice status.
 */

import React, { useEffect, useState } from "react";
import { Mic, Sparkles, Volume2 } from "lucide-react";
import { AstraController, AstraVoiceState } from "../orchestrator/astraController";

interface AstraControlBarProps {
  onOpenOverlay: () => void;
  className?: string;
}

export const AstraControlBar: React.FC<AstraControlBarProps> = ({
  onOpenOverlay,
  className = ""
}) => {
  const [state, setState] = useState<AstraVoiceState>("idle");

  useEffect(() => {
    const controller = AstraController.getInstance();
    const handleState = (s: AstraVoiceState) => setState(s);
    controller.setCallbacks({
      onStateChange: handleState,
      onTranscriptUpdate: () => {},
      onSpokenResponse: () => {},
      onAgentActionDispatched: () => {}
    });
  }, []);

  return (
    <button
      onClick={onOpenOverlay}
      type="button"
      className={`relative inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer ${
        state === "listening"
          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(52,211,153,0.3)] animate-pulse"
          : state === "speaking"
          ? "bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(192,132,252,0.3)]"
          : "bg-slate-900/60 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white"
      } ${className}`}
      title="Astra Voice Assistant (Qwen3 & Nemotron)"
    >
      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
      <span className="font-mono text-[11px] hidden sm:inline">Astra Voice</span>
      {state === "listening" ? (
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
      ) : state === "speaking" ? (
        <Volume2 className="w-3.5 h-3.5 text-purple-400" />
      ) : (
        <Mic className="w-3.5 h-3.5 text-slate-400" />
      )}
    </button>
  );
};
