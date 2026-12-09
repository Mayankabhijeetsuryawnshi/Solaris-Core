/**
 * ASTRA v2 — Cinema-Grade Futuristic Intelligence Console
 * 
 * Full-scale AI interface with:
 * - Central 3D Particle Intelligence Sphere (audio & state reactive)
 * - Restrained ambient grid & luminous starlight background
 * - Real-time streaming conversation stream with soft gradient reveal
 * - Full-length Read Aloud controls & synchronized active sentence glow highlighting
 * - High-density code blocks, checklists, and structured technical data
 * - Contextual Solaris module dispatch badges & telemetry
 * - Voice & text dual input interface with instant barge-in support
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mic,
  MicOff,
  VolumeX,
  X,
  Minimize2,
  Send,
  Trash2,
  Cpu,
  Layers,
  Sparkles,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { AstraController } from "../controller/astraController";
import {
  AstraState,
  AstraMessageItem,
  AstraToolExecutionState,
  IntentRoutingResult,
  AstraAudioFrequencyData,
  AstraFollowUpType,
  AstraReadAloudState,
} from "../types";
import { AstraCoreVisualizer } from "./AstraCoreVisualizer";
import { AstraAmbientBackground } from "./AstraAmbientBackground";
import { AstraResponseRenderer } from "./AstraResponseRenderer";
import { AstraToolStatusCard } from "./AstraToolStatusCard";
import { AstraActionBar } from "./AstraActionBar";

interface AstraIntelligenceConsoleProps {
  isOpen: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onSendToWorkspace?: (text: string) => void;
}

export const AstraIntelligenceConsole: React.FC<AstraIntelligenceConsoleProps> = ({
  isOpen,
  onClose,
  onMinimize,
  onSendToWorkspace,
}) => {
  const [state, setState] = useState<AstraState>("IDLE");
  const [volume, setVolume] = useState<number>(0);
  const [frequencyBands, setFrequencyBands] = useState<AstraAudioFrequencyData | undefined>(undefined);
  const [transcript, setTranscript] = useState<string>("");
  const [history, setHistory] = useState<AstraMessageItem[]>([]);
  const [inputText, setInputText] = useState<string>("");
  const [activeTool, setActiveTool] = useState<AstraToolExecutionState | null>(null);
  const [currentIntent, setCurrentIntent] = useState<IntentRoutingResult | null>(null);
  const [readAloudState, setReadAloudState] = useState<AstraReadAloudState | undefined>(undefined);
  const [activeSentence, setActiveSentence] = useState<string>("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const controller = AstraController.getInstance();

  useEffect(() => {
    controller.setEvents({
      onStateChange: (newState) => setState(newState),
      onVolumeChange: (vol) => setVolume(vol),
      onFrequencyBands: (bands) => setFrequencyBands(bands),
      onTranscriptUpdate: (text) => setTranscript(text),
      onHistoryUpdate: (newHist) => {
        setHistory(newHist);
        scrollToBottom();
      },
      onToolExecution: (tool) => setActiveTool(tool),
      onIntentResolved: (intent) => setCurrentIntent(intent),
      onReadAloudState: (rState) => setReadAloudState(rState),
      onActiveReadChunk: (chunkIdx, sentence) => setActiveSentence(sentence),
    });

    setHistory(controller.getMessageHistory());
    setReadAloudState(controller.getReadAloudState());

    return () => {
      // Cleanup
    };
  }, []);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  };

  const handleToggleMic = () => {
    controller.toggleListening();
  };

  const handleInterrupt = () => {
    controller.interrupt();
  };

  const handleSendText = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    const query = inputText.trim();
    setInputText("");
    await controller.submitPrompt(query);
  };

  const handleQuickPrompt = async (prompt: string) => {
    await controller.submitPrompt(prompt);
  };

  const handleFollowUp = (type: AstraFollowUpType, customText?: string) => {
    switch (type) {
      case "CONTINUE":
        controller.continueResponse();
        break;
      case "DEEPEN":
        controller.deepenResponse(customText);
        break;
      case "SUMMARIZE":
        controller.summarizeResponse();
        break;
      case "SIMPLIFY":
        controller.simplifyResponse();
        break;
      default:
        if (customText) controller.submitPrompt(customText);
        break;
    }
  };

  const handleClear = () => {
    controller.clearHistory();
    setHistory([]);
    setReadAloudState(undefined);
    setActiveSentence("");
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        id="astra-intelligence-console-backdrop"
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xl"
      >
        <motion.div
          id="astra-intelligence-console-modal"
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="relative flex flex-col w-full max-w-5xl h-[90vh] rounded-2xl border border-slate-800/90 bg-slate-950/95 overflow-hidden shadow-2xl font-sans"
        >
          {/* Ambient Background & Grid */}
          <AstraAmbientBackground state={state} />

          {/* Console Header */}
          <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md">
            <div className="flex items-center space-x-4">
              <AstraCoreVisualizer
                state={state}
                volume={volume}
                frequencyBands={frequencyBands}
                size="sm"
                onClick={handleToggleMic}
                className="cursor-pointer"
              />
              <div>
                <div className="flex items-center space-x-2.5">
                  <h1 className="text-sm font-bold tracking-wider text-slate-100 uppercase font-mono">
                    ASTRA // INTELLIGENCE CORE
                  </h1>
                  <span
                    className={`text-[9px] font-mono px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                      state === "LISTENING"
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse"
                        : state === "SPEAKING"
                        ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 animate-pulse"
                        : state === "THINKING" || state === "GENERATING"
                        ? "bg-cyan-500/20 text-cyan-400 border-cyan-500/40"
                        : state === "EXECUTING"
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                        : "bg-slate-900 text-slate-400 border-slate-800"
                    }`}
                  >
                    {readAloudState?.status === "READING" ? "READING ALOUD" : state}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                  Solaris Voice & Neural Orchestration Layer
                </p>
              </div>
            </div>

            {/* Header Controls */}
            <div className="flex items-center space-x-2">
              {(state === "SPEAKING" || readAloudState?.status === "READING") && (
                <button
                  id="astra-console-stop-audio-btn"
                  onClick={handleInterrupt}
                  className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-xs font-mono flex items-center gap-1.5 hover:bg-cyan-900 transition-colors cursor-pointer"
                >
                  <VolumeX className="w-3.5 h-3.5" /> Stop Speech
                </button>
              )}

              {history.length > 0 && (
                <button
                  id="astra-console-clear-btn"
                  onClick={handleClear}
                  title="Clear history"
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 transition-colors cursor-pointer border border-transparent hover:border-slate-800"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              <button
                id="astra-console-minimize-btn"
                onClick={onMinimize}
                title="Minimize to HUD"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 transition-colors cursor-pointer border border-transparent hover:border-slate-800"
              >
                <Minimize2 className="w-4 h-4" />
              </button>

              <button
                id="astra-console-close-btn"
                onClick={onClose}
                title="Close console"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-900/80 transition-colors cursor-pointer border border-transparent hover:border-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Conversation Stream & Intelligence View */}
          <div className="relative z-10 flex-1 overflow-y-auto px-6 py-6 space-y-6">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-6 py-12">
                <AstraCoreVisualizer
                  state={state}
                  volume={volume}
                  frequencyBands={frequencyBands}
                  size="xl"
                  onClick={handleToggleMic}
                  className="cursor-pointer hover:scale-105 transition-transform"
                />

                <div className="space-y-2">
                  <h2 className="text-base font-semibold text-slate-100 tracking-wide">
                    {state === "LISTENING" ? "Astra is listening..." : "Astra Neural Voice & Intelligence Interface"}
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans max-w-md">
                    Speak naturally or type a technical query. Astra dynamically orchestrates Solaris reasoning, code synthesis, diffusion, and memory with full-response read-aloud.
                  </p>
                </div>

                {/* Quick Prompts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-2">
                  {[
                    "Architect a high-performance distributed caching layer",
                    "Explain Solaris agent consensus mechanism",
                    "Synthesize a dark-mode data visualization dashboard",
                    "Analyze memory usage and optimize vector index",
                  ].map((sample, i) => (
                    <button
                      key={i}
                      onClick={() => handleQuickPrompt(sample)}
                      className="p-3 rounded-xl border border-slate-800/80 bg-slate-900/40 hover:bg-slate-800/60 hover:border-slate-700 text-left text-xs text-slate-300 transition-all font-sans cursor-pointer group"
                    >
                      <span className="text-cyan-400/80 mr-1.5 font-mono text-[11px]">→</span>
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6 max-w-4xl mx-auto">
                {history.map((item) => (
                  <div key={item.id} className="space-y-2">
                    {/* User Card */}
                    {item.role === "user" ? (
                      <div className="flex items-start space-x-3 pl-4">
                        <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 font-mono text-[10px] border border-slate-700 mt-1 shrink-0">
                          U
                        </div>
                        <div className="flex-1 bg-slate-900/60 border border-slate-800/80 rounded-xl px-4 py-3 text-sm text-slate-200 font-sans shadow-sm">
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-1">
                            <span>USER VOICE / PROMPT</span>
                            <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                          </div>
                          <p className="leading-relaxed">{item.content}</p>
                        </div>
                      </div>
                    ) : (
                      /* Astra Assistant Card */
                      <div className="flex items-start space-x-3.5">
                        <div className="mt-1 shrink-0">
                          <AstraCoreVisualizer state={item.isStreaming ? "GENERATING" : "IDLE"} size="sm" />
                        </div>

                        <div className="flex-1 bg-slate-900/40 border border-slate-800/90 rounded-2xl p-5 shadow-xl backdrop-blur-md">
                          {/* Response Meta Header */}
                          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/80 text-[11px] font-mono">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-200">ASTRA</span>
                              {item.depthLevel && (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-950/60 text-cyan-400 text-[10px] border border-cyan-800/50">
                                  {item.depthLevel.replace("LEVEL_", "L").replace("_", " ")}
                                </span>
                              )}
                              {item.targetAgent && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 text-[10px] border border-slate-700/60">
                                  {item.targetAgent}
                                </span>
                              )}
                              {item.modelUsed && (
                                <span className="text-[10px] text-slate-500 hidden sm:inline">
                                  {item.modelUsed}
                                </span>
                              )}
                            </div>
                            <span className="text-slate-500 text-[10px]">
                              {new Date(item.timestamp).toLocaleTimeString()}
                            </span>
                          </div>

                          {/* Tool Status Card if active */}
                          {item.toolExecution && (
                            <AstraToolStatusCard tool={item.toolExecution} />
                          )}

                          {/* Response Markdown Content with Full Read-Aloud & Follow-Up Handlers */}
                          <AstraResponseRenderer
                            messageId={item.id}
                            content={item.content}
                            isStreaming={item.isStreaming}
                            depthLevel={item.depthLevel}
                            spokenSummary={item.spokenSummary}
                            readAloudState={readAloudState}
                            activeSentence={activeSentence}
                            onFollowUp={handleFollowUp}
                            onStartReadAloud={(msgId, text) => controller.startReadAloud(msgId, text)}
                            onPauseReadAloud={() => controller.pauseReadAloud()}
                            onResumeReadAloud={() => controller.resumeReadAloud()}
                            onStopReadAloud={() => controller.stopReadAloud()}
                            onReadAgain={() => controller.readAgainReadAloud()}
                            onNextSection={() => controller.readNextSection()}
                            onSave={(content) => (onSendToWorkspace ? onSendToWorkspace(content) : undefined)}
                          />

                          {/* Action Bar */}
                          {!item.isStreaming && item.content && (
                            <AstraActionBar
                              content={item.content}
                              spokenSummary={item.spokenSummary}
                              onSendToWorkspace={
                                onSendToWorkspace
                                  ? () => onSendToWorkspace(item.content)
                                  : undefined
                              }
                              onExpand={() =>
                                handleFollowUp("DEEPEN")
                              }
                              onSummarize={() =>
                                handleFollowUp("SUMMARIZE")
                              }
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Live Transcript Preview if currently speaking */}
                {transcript && state === "LISTENING" && (
                  <div className="flex items-center space-x-3 pl-4 animate-pulse">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-mono text-[10px] border border-emerald-500/40">
                      <Mic className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-slate-900/40 border border-emerald-500/30 rounded-xl px-4 py-2.5 text-xs font-mono text-emerald-300">
                      "{transcript}"
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Console Input Bar */}
          <div className="relative z-10 p-4 border-t border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
            <form onSubmit={handleSendText} className="flex items-center space-x-3 max-w-4xl mx-auto">
              <button
                type="button"
                id="astra-console-mic-toggle"
                onClick={handleToggleMic}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  state === "LISTENING"
                    ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_16px_rgba(6,182,212,0.5)]"
                    : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {state === "LISTENING" ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>

              <div className="relative flex-1">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    state === "LISTENING"
                      ? "Listening to voice input..."
                      : "Type prompt or question for Astra..."
                  }
                  className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/30 font-sans"
                />
              </div>

              <button
                type="submit"
                id="astra-console-send-btn"
                disabled={!inputText.trim()}
                className="p-3 rounded-xl bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-30 disabled:hover:bg-cyan-500 transition-colors font-medium cursor-pointer"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
