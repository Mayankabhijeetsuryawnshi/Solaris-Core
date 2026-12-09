/**
 * Astra - Voice Assistant UI Overlay
 * 
 * Sleek, futuristic, non-intrusive voice assistant overlay for Solaris v2.
 * Shows state, live waveforms, transcripts, agent dispatch badges, and controls.
 */

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mic, MicOff, Volume2, VolumeX, Sparkles, AlertCircle, X, Terminal, Image, Film, Compass } from "lucide-react";
import { AstraController, AstraVoiceState } from "../orchestrator/astraController";
import { AstraCommandResolution } from "../tools/astraCommandRouter";

interface AstraVoiceOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onDispatchToPrompt?: (prompt: string) => void;
}

export const AstraVoiceOverlay: React.FC<AstraVoiceOverlayProps> = ({
  isOpen,
  onClose,
  onDispatchToPrompt
}) => {
  const [state, setState] = useState<AstraVoiceState>("idle");
  const [volume, setVolume] = useState<number>(0);
  const [transcript, setTranscript] = useState<string>("");
  const [isFinalTranscript, setIsFinalTranscript] = useState<boolean>(false);
  const [spokenResponse, setSpokenResponse] = useState<string>("");
  const [lastResolution, setLastResolution] = useState<AstraCommandResolution | null>(null);

  const controllerRef = useRef<AstraController | null>(null);

  useEffect(() => {
    const controller = AstraController.getInstance();
    controllerRef.current = controller;

    controller.setCallbacks({
      onStateChange: (newState) => setState(newState),
      onVolumeChange: (vol) => setVolume(vol),
      onTranscriptUpdate: (text, isFinal) => {
        setTranscript(text);
        setIsFinalTranscript(isFinal);
      },
      onSpokenResponse: (spoken) => setSpokenResponse(spoken),
      onAgentActionDispatched: (resolution) => setLastResolution(resolution),
      onError: (err) => console.warn("[Astra UI] Error:", err)
    });

    if (isOpen && state === "idle") {
      controller.startListening();
    }

    return () => {
      if (controller.getState() === "listening") {
        controller.stopListening();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleMic = () => {
    controllerRef.current?.toggleListening();
  };

  const handleInterrupt = () => {
    controllerRef.current?.interrupt();
  };

  const getStateColor = () => {
    switch (state) {
      case "listening": return "text-emerald-400 border-emerald-500/40 bg-emerald-950/40 shadow-emerald-900/30";
      case "processing": return "text-cyan-400 border-cyan-500/40 bg-cyan-950/40 shadow-cyan-900/30";
      case "speaking": return "text-purple-400 border-purple-500/40 bg-purple-950/40 shadow-purple-900/30";
      case "interrupted": return "text-amber-400 border-amber-500/40 bg-amber-950/40 shadow-amber-900/30";
      case "error": return "text-rose-400 border-rose-500/40 bg-rose-950/40 shadow-rose-900/30";
      default: return "text-slate-400 border-slate-800 bg-slate-900/90 shadow-black/40";
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="fixed bottom-24 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-800/80 bg-slate-950/95 backdrop-blur-xl shadow-2xl overflow-hidden font-sans text-slate-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/70 bg-slate-900/40">
          <div className="flex items-center space-x-2.5">
            <div className="relative flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              {state === "listening" && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              )}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-slate-100">Astra Voice Assistant</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 uppercase tracking-wider">
                  {state}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Waveform Visualizer */}
        <div className="px-5 py-4 flex flex-col items-center justify-center space-y-3 bg-gradient-to-b from-slate-900/20 to-slate-950">
          <div className="flex items-center justify-center space-x-1.5 h-10 w-full">
            {[0.4, 0.7, 1.0, 0.6, 0.9, 1.2, 0.8, 0.5, 0.9, 0.3].map((factor, i) => {
              const baseHeight = state === "listening" 
                ? Math.max(6, Math.min(36, volume * 100 * factor))
                : state === "speaking"
                ? 12 + Math.sin(Date.now() / 150 + i) * 10
                : 4;

              return (
                <motion.div
                  key={i}
                  animate={{ height: `${baseHeight}px` }}
                  transition={{ duration: 0.1 }}
                  className={`w-1 rounded-full ${
                    state === "listening"
                      ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]"
                      : state === "speaking"
                      ? "bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.5)]"
                      : state === "processing"
                      ? "bg-cyan-400 animate-pulse"
                      : "bg-slate-700"
                  }`}
                />
              );
            })}
          </div>

          {/* Transcript / Spoken Text Display */}
          <div className="w-full min-h-[50px] max-h-[110px] overflow-y-auto px-3 py-2 rounded-lg bg-slate-900/60 border border-slate-800/80 text-left text-xs leading-relaxed scrollbar-thin">
            {transcript ? (
              <p className="text-slate-200 font-mono">
                <span className="text-slate-500 mr-1.5">You:</span>
                "{transcript}"
              </p>
            ) : spokenResponse ? (
              <p className="text-purple-300 font-sans">
                <span className="text-purple-400 mr-1.5 font-semibold">Astra:</span>
                {spokenResponse}
              </p>
            ) : (
              <p className="text-slate-500 italic text-[11px]">
                {state === "listening" ? "Listening for speech or command..." : "Say 'Hey Astra' or click the mic to speak..."}
              </p>
            )}
          </div>

          {/* Agent Action Badge */}
          {lastResolution && (
            <div className="w-full flex items-center justify-between px-2.5 py-1 rounded-md bg-slate-900/80 border border-slate-800 text-[10px] font-mono">
              <span className="text-slate-400 flex items-center gap-1.5">
                {lastResolution.actionType === "GENERATE_IMAGE" && <Image className="w-3 h-3 text-emerald-400" />}
                {lastResolution.actionType === "GENERATE_VIDEO" && <Film className="w-3 h-3 text-cyan-400" />}
                {lastResolution.actionType === "DEBUG_CODE" && <Terminal className="w-3 h-3 text-purple-400" />}
                {lastResolution.actionType === "EXPLAIN_REASONING" && <Compass className="w-3 h-3 text-amber-400" />}
                <span>Dispatched to {lastResolution.targetAgent}</span>
              </span>
              <span className="text-emerald-400 font-medium">Qwen3 Routing</span>
            </div>
          )}
        </div>

        {/* Controls Bar */}
        <div className="px-4 py-2.5 border-t border-slate-800/70 bg-slate-900/30 flex items-center justify-between">
          <div className="text-[11px] text-slate-400 font-sans">
            {state === "speaking" ? (
              <button
                onClick={handleInterrupt}
                className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5" /> Stop Speaking
              </button>
            ) : (
              <span>Push-to-Talk / Continuous</span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {transcript && onDispatchToPrompt && (
              <button
                onClick={() => onDispatchToPrompt(transcript)}
                className="px-2.5 py-1 rounded-md text-[10px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
              >
                Send to Main Prompt
              </button>
            )}

            <button
              onClick={handleToggleMic}
              className={`p-2 rounded-full border transition-all cursor-pointer ${
                state === "listening"
                  ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.4)]"
                  : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white"
              }`}
            >
              {state === "listening" ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
