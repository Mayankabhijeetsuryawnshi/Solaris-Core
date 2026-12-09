/**
 * ASTRA v2 — Futuristic Floating HUD & Overlay
 * 
 * Cinematic floating intelligence HUD with:
 * - Abstract reactive intelligence core visualizer
 * - Audio-reactive energy waveforms
 * - Live transcript & spoken response streams
 * - Expand button to full Cinema-Grade Intelligence Console
 * - Direct barge-in and controls
 */

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mic,
  MicOff,
  VolumeX,
  X,
  Maximize2,
  Terminal,
  Image as ImageIcon,
  Film,
  Compass,
  Cpu,
  Bookmark,
} from "lucide-react";
import { AstraController } from "../controller/astraController";
import { AstraState, IntentRoutingResult, AstraAudioFrequencyData } from "../types";
import { AstraCoreVisualizer } from "./AstraCoreVisualizer";
import { AstraIntelligenceConsole } from "./AstraIntelligenceConsole";

interface AstraVoiceOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onDispatchToPrompt?: (prompt: string) => void;
}

export const AstraVoiceOverlay: React.FC<AstraVoiceOverlayProps> = ({
  isOpen,
  onClose,
  onDispatchToPrompt,
}) => {
  const [state, setState] = useState<AstraState>("IDLE");
  const [volume, setVolume] = useState<number>(0);
  const [frequencyBands, setFrequencyBands] = useState<AstraAudioFrequencyData | undefined>(undefined);
  const [transcript, setTranscript] = useState<string>("");
  const [isFinalTranscript, setIsFinalTranscript] = useState<boolean>(false);
  const [spokenResponse, setSpokenResponse] = useState<string>("");
  const [resolvedIntent, setResolvedIntent] = useState<IntentRoutingResult | null>(null);
  const [isExpandedConsoleOpen, setIsExpandedConsoleOpen] = useState<boolean>(false);

  const controllerRef = useRef<AstraController | null>(null);

  useEffect(() => {
    const controller = AstraController.getInstance();
    controllerRef.current = controller;

    controller.setEvents({
      onStateChange: (newState) => setState(newState),
      onVolumeChange: (vol) => setVolume(vol),
      onFrequencyBands: (bands) => setFrequencyBands(bands),
      onTranscriptUpdate: (text, isFinal) => {
        setTranscript(text);
        setIsFinalTranscript(isFinal);
      },
      onSpokenResponse: (spoken) => setSpokenResponse(spoken),
      onIntentResolved: (intent) => setResolvedIntent(intent),
      onError: (err) => console.warn("[Astra UI] Error:", err),
    });

    if (isOpen && state === "IDLE") {
      controller.startListening();
    }

    return () => {
      if (controller.getState() === "LISTENING") {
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

  const getStateBadgeColor = () => {
    switch (state) {
      case "LISTENING":
        return "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse";
      case "TRANSCRIBING":
      case "THINKING":
      case "GENERATING":
        return "bg-cyan-500/20 text-cyan-400 border-cyan-500/40";
      case "EXECUTING":
        return "bg-amber-500/20 text-amber-400 border-amber-500/40";
      case "SPEAKING":
        return "bg-purple-500/20 text-purple-400 border-purple-500/40";
      case "INTERRUPTED":
        return "bg-amber-500/20 text-amber-300 border-amber-500/40";
      case "ERROR":
        return "bg-rose-500/20 text-rose-400 border-rose-500/40";
      default:
        return "bg-slate-900 text-slate-400 border-slate-800";
    }
  };

  return (
    <>
      {/* Full Cinema Intelligence Console Modal */}
      <AstraIntelligenceConsole
        isOpen={isExpandedConsoleOpen}
        onClose={() => {
          setIsExpandedConsoleOpen(false);
          onClose();
        }}
        onMinimize={() => setIsExpandedConsoleOpen(false)}
        onSendToWorkspace={onDispatchToPrompt}
      />

      {/* Floating Holographic HUD */}
      {!isExpandedConsoleOpen && (
        <AnimatePresence>
          <motion.div
            id="astra-voice-overlay-container"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-20 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-800/90 bg-slate-950/95 backdrop-blur-2xl shadow-2xl overflow-hidden font-sans text-slate-200"
          >
            {/* HUD Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80 bg-slate-950/70">
              <div className="flex items-center space-x-2.5">
                <AstraCoreVisualizer
                  state={state}
                  volume={volume}
                  frequencyBands={frequencyBands}
                  size="sm"
                  onClick={handleToggleMic}
                  className="cursor-pointer"
                />
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold font-mono tracking-wide text-slate-100">
                      ASTRA // HUD
                    </span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase tracking-wider ${getStateBadgeColor()}`}
                    >
                      {state}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-1">
                <button
                  id="astra-expand-to-console-btn"
                  onClick={() => setIsExpandedConsoleOpen(true)}
                  title="Expand to Full Intelligence Console"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>

                <button
                  id="astra-close-button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Dynamic 3D Sphere & Waveform Center */}
            <div className="px-5 py-4 flex flex-col items-center justify-center space-y-3 bg-gradient-to-b from-slate-900/30 to-slate-950/90">
              <div className="py-1">
                <AstraCoreVisualizer
                  state={state}
                  volume={volume}
                  frequencyBands={frequencyBands}
                  size="md"
                  onClick={handleToggleMic}
                  className="cursor-pointer"
                />
              </div>

              {/* Transcript / Spoken Text Display */}
              <div className="w-full min-h-[55px] max-h-[120px] overflow-y-auto px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-left text-xs leading-relaxed">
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
                    {state === "LISTENING"
                      ? "Listening for voice command..."
                      : "Say 'Hey Astra' or speak naturally..."}
                  </p>
                )}
              </div>

              {/* Intent & Dispatch Route */}
              {resolvedIntent && (
                <div className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-[10px] font-mono">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    {resolvedIntent.intent === "IMAGE" && <ImageIcon className="w-3 h-3 text-emerald-400" />}
                    {resolvedIntent.intent === "VIDEO" && <Film className="w-3 h-3 text-cyan-400" />}
                    {resolvedIntent.intent === "CODE" && <Terminal className="w-3 h-3 text-purple-400" />}
                    {resolvedIntent.intent === "GENERAL_REASONING" && <Compass className="w-3 h-3 text-amber-400" />}
                    {resolvedIntent.intent === "MEMORY" && <Bookmark className="w-3 h-3 text-blue-400" />}
                    {resolvedIntent.intent === "FAST_CHAT" && <Cpu className="w-3 h-3 text-emerald-400" />}
                    <span>Routed to {resolvedIntent.targetAgent}</span>
                  </span>
                  <span className="text-emerald-400 font-medium">{resolvedIntent.intent}</span>
                </div>
              )}
            </div>

            {/* HUD Footer Controls */}
            <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-950/80 flex items-center justify-between">
              <div className="text-[11px] text-slate-400 font-sans">
                {state === "SPEAKING" ? (
                  <button
                    id="astra-stop-speaking-button"
                    onClick={handleInterrupt}
                    className="text-purple-400 hover:text-purple-300 flex items-center gap-1 font-medium cursor-pointer"
                  >
                    <VolumeX className="w-3.5 h-3.5" /> Stop Speech
                  </button>
                ) : (
                  <button
                    onClick={() => setIsExpandedConsoleOpen(true)}
                    className="text-slate-400 hover:text-emerald-400 text-[11px] font-mono transition-colors cursor-pointer"
                  >
                    Expand Console →
                  </button>
                )}
              </div>

              <div className="flex items-center space-x-2">
                {transcript && onDispatchToPrompt && (
                  <button
                    id="astra-dispatch-to-prompt-button"
                    onClick={() => onDispatchToPrompt(transcript)}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                  >
                    To Workspace
                  </button>
                )}

                <button
                  id="astra-toggle-mic-button"
                  onClick={handleToggleMic}
                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                    state === "LISTENING"
                      ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.4)]"
                      : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white"
                  }`}
                >
                  {state === "LISTENING" ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </>
  );
};

