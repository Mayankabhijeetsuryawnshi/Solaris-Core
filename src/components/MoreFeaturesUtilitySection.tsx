/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Timer, Mic, Volume2, ShieldCheck, Github, Search, CheckCircle, AlertTriangle, XCircle, Play
} from "lucide-react";
import { HallucinationGuard } from "../lib/hallucination/HallucinationGuard";
import { ConfidenceReport } from "../lib/hallucination/types";
import { VerificationPanel } from "./hallucination/VerificationPanel";

export interface MoreFeaturesUtilitySectionProps {
  onSendMessage?: (prompt: string) => void;
  setPromptInput?: (prompt: string) => void;
}

export const MoreFeaturesUtilitySection: React.FC<MoreFeaturesUtilitySectionProps> = ({
  onSendMessage,
  setPromptInput
}) => {
  const [activeSubCategory, setActiveSubCategory] = useState<"productivity" | "integrations">("productivity");

  // --- PRODUCTIVITY & SAFETY STATES ---
  // Focus Mode
  const [pomodoroSeconds, setPomodoroSeconds] = useState(1500); // 25 min
  const [pomodoroActive, setPomodoroActive] = useState(false);

  // Hallucination Guard Interactive Tester
  const [testClaimText, setTestClaimText] = useState("The STM32F407 microcontroller has 12 ADC channels and the LM7805 regulator has 95% power efficiency.");
  const [auditReport, setAuditReport] = useState<ConfidenceReport | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);

  const handleRunHallucinationGuard = async (sampleText?: string) => {
    const textToTest = sampleText || testClaimText;
    setIsAuditing(true);
    try {
      const guard = new HallucinationGuard();
      const report = await guard.check(textToTest);
      setAuditReport(report);
    } catch (err) {
      console.error("Audit failed:", err);
    } finally {
      setIsAuditing(false);
    }
  };

  useEffect(() => {
    let interval: any = null;
    if (pomodoroActive && pomodoroSeconds > 0) {
      interval = setInterval(() => setPomodoroSeconds(s => s - 1), 1000);
    } else if (pomodoroSeconds === 0) {
      setPomodoroActive(false);
    }
    return () => clearInterval(interval);
  }, [pomodoroActive, pomodoroSeconds]);

  // Voice Output
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const handleSpeakText = (text: string) => {
    if ("speechSynthesis" in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-3 font-sans text-xs">
      
      {/* Sub-Category Pills Header */}
      <div className="p-1 bg-slate-900/90 border border-slate-800 rounded-lg flex items-center justify-between gap-1 overflow-x-auto scrollbar-none">
        {[
          { key: "productivity", label: "🎯 Focus & Safety", title: "Focus Mode, Voice & Auditor" },
          { key: "integrations", label: "🌐 Connect", title: "GitHub & arXiv Integrations" }
        ].map(cat => (
          <button
            key={cat.key}
            onClick={() => setActiveSubCategory(cat.key as any)}
            title={cat.title}
            className={`py-1.5 px-3 rounded-md text-[11px] font-medium transition-all flex-1 text-center cursor-pointer ${
              activeSubCategory === cat.key
                ? "bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* SUB-CATEGORY: PRODUCTIVITY & SAFETY */}
      {activeSubCategory === "productivity" && (
        <div className="space-y-3.5">
          
          {/* Focus Mode & Pomodoro Timer */}
          <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
                <Timer className="w-3.5 h-3.5 text-rose-400" /> Focus Mode & Pomodoro
              </span>
              <span className="text-[10px] text-rose-400 font-mono">2.5h Deep Work Today</span>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
              <span className="text-xl font-mono font-bold text-rose-400">
                {Math.floor(pomodoroSeconds / 60).toString().padStart(2, "0")}:{(pomodoroSeconds % 60).toString().padStart(2, "0")}
              </span>

              <div className="flex gap-1.5">
                <button
                  onClick={() => setPomodoroActive(!pomodoroActive)}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded-lg text-xs cursor-pointer"
                >
                  {pomodoroActive ? "Pause" : "Start"}
                </button>
                <button
                  onClick={() => {
                    setPomodoroActive(false);
                    setPomodoroSeconds(1500);
                  }}
                  className="px-2 py-1 bg-slate-800 text-slate-300 hover:text-white rounded-lg text-xs cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Voice Input & Read Aloud */}
          <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2">
            <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
              <Mic className="w-3.5 h-3.5 text-indigo-400" /> Voice Input & Speech Synthesizer
            </span>

            <div className="flex gap-2">
              <button
                onClick={() => setIsListening(!isListening)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isListening ? "bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse" : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-850"
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                {isListening ? "Listening..." : "Voice Input"}
              </button>

              <button
                onClick={() => handleSpeakText("Solaris multi-model workspace active.")}
                className="flex-1 py-1.5 bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-850 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
                {isSpeaking ? "Stop Voice" : "Test Voice Output"}
              </button>
            </div>
          </div>

          {/* Hallucination & Confidence Scoring Sandbox */}
          <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" /> Solaris Hallucination Guard Sandbox
              </span>
              <span className="text-[10px] text-cyan-400 font-mono font-semibold">Active Engine</span>
            </div>

            <p className="text-[10px] text-slate-400 leading-snug">
              Audits claims against datasheet specifications (STM32/8085/7805), AST syntax validators, and symbolic math engines.
            </p>

            <textarea
              value={testClaimText}
              onChange={e => setTestClaimText(e.target.value)}
              placeholder="Paste any model response or technical statement to fact-check..."
              className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 h-16 focus:border-cyan-500/50 outline-none resize-none"
            />

            {/* Quick Test Samples */}
            <div className="flex flex-wrap gap-1">
              <span className="text-[9px] text-slate-400 py-0.5">Preset Tests:</span>
              {[
                { label: "STM32 & 7805 Hallucination", text: "The STM32F407 microcontroller has 12 ADC channels and the LM7805 regulator has 95% power efficiency." },
                { label: "Math Derivation Error", text: "The Fourier transform of sin(2π f0 t) is delta(f - f0)." },
                { label: "Code Register Typo", text: "GPIOA->MODER |= 0xFF;" }
              ].map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setTestClaimText(sample.text);
                    handleRunHallucinationGuard(sample.text);
                  }}
                  className="px-1.5 py-0.5 rounded text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/50 cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => handleRunHallucinationGuard()}
              disabled={isAuditing}
              className="w-full py-1.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950" />
              {isAuditing ? "Extracting & Fact-Checking Claims..." : "Run Hallucination Audit"}
            </button>

            {auditReport && (
              <div className="mt-2">
                <VerificationPanel
                  report={auditReport}
                  onClose={() => setAuditReport(null)}
                />
              </div>
            )}
          </div>

        </div>
      )}

      {/* SUB-CATEGORY: INTEGRATIONS & LOCAL */}
      {activeSubCategory === "integrations" && (
        <div className="space-y-3.5">
          
          {/* GitHub & Workspace Sync */}
          <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2">
            <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
              <Github className="w-3.5 h-3.5 text-slate-200" /> GitHub & Notion Sync
            </span>

            <div className="space-y-1.5">
              <div className="p-2 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between text-[11px]">
                <span className="text-slate-300 font-mono">solaris-workspace/main</span>
                <span className="text-emerald-400 font-mono text-[9px]">• Connected</span>
              </div>
            </div>
          </div>

          {/* arXiv / IEEE Paper Search */}
          <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2">
            <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
              <Search className="w-3.5 h-3.5 text-cyan-400" /> arXiv & IEEE Xplore Integration
            </span>

            <div className="p-2 bg-slate-950 border border-slate-800 rounded-lg text-[10px] space-y-1">
              <p className="font-semibold text-slate-200">Subthreshold CMOS Logic Design for Ultra-Low Power IoT</p>
              <p className="text-slate-400">arXiv:2401.09812 • IEEE Micro 2025</p>
              <button className="px-2 py-0.5 bg-cyan-950 text-cyan-300 border border-cyan-500/30 rounded text-[9px] cursor-pointer">
                Download PDF & Summarize
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};

export default MoreFeaturesUtilitySection;
