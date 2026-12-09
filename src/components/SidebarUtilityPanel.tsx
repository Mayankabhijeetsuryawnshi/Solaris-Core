/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sliders, X, PenTool, Sparkles, BookOpen, Layers, 
  MessageSquare, Terminal, Binary, Code, Cpu, Copy, 
  Volume2, Activity, Trash2, ShieldCheck, 
  ImageIcon, Sparkle, FileUp as FileUpIcon,
  Check, RefreshCw
} from "lucide-react";
import { CustomWorkflow, ModelInfo, ChatSession } from "../types";
import OperationsDashboard from "./OperationsDashboard";
import MoreFeaturesUtilitySection from "./MoreFeaturesUtilitySection";

export interface SidebarUtilityPanelProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (val: boolean) => void;
  isMobile: boolean;
  isCodeModeActive: boolean;
  setIsCodeModeActive: (val: boolean) => void;
  physicsModeActive: boolean;
  setPhysicsModeActive: (val: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  
  // Workflows
  customWorkflows: CustomWorkflow[];
  activeWorkflowId: string;
  setActiveWorkflowId: (id: string) => void;

  // Modes
  oracleModeActive: boolean;
  setOracleModeActive: (val: boolean) => void;
  forgeModeActive: boolean;
  setForgeModeActive: (val: boolean) => void;

  // Code synthesis tab
  codePromptInput: string;
  setCodePromptInput: (val: string) => void;
  compositeState: "idle" | "synthesis-fleet" | "claude-refining" | "completed" | "error";
  fleetLoading: Record<string, "idle" | "running" | "done" | "failed">;
  fleetOutputs?: Record<string, string>;
  activeModels: ModelInfo[];
  claudeUnifiedResult: string;
  codeError: string;
  handleCodeSynthesis: () => void;
  feedingLevel: number;
  setFeedingLevel: (lvl: number) => void;
  setPromptInput: React.Dispatch<React.SetStateAction<string>>;

  // Image tab
  imageSubTab: "generate" | "scan";
  setImageSubTab: (tab: "generate" | "scan") => void;
  imagePrompt: string;
  setImagePrompt: (prompt: string) => void;
  imgStyle: string;
  setImgStyle: (style: string) => void;
  imgRatio: string;
  setImgRatio: (ratio: string) => void;
  imgRunning: boolean;
  generatedImg: string;
  setGeneratedImg: (url: string) => void;
  imgElementLoading: boolean;
  setImgElementLoading: (val: boolean) => void;
  imgError: string;
  imgHistory: string[];
  setImgHistory: React.Dispatch<React.SetStateAction<string[]>>;
  usePromptToJson: boolean;
  setUsePromptToJson: (val: boolean) => void;
  structuredPromptData: any;
  setStructuredPromptData: (data: any) => void;
  isParsingToJson: boolean;
  parsingToJsonError: string;
  handleParsePromptToJson: () => void;
  handleGenerateImage: () => void;

  // Vision Scan
  scanMode: "general" | "ui" | "ocr" | "diagram";
  setScanMode: (mode: "general" | "ui" | "ocr" | "diagram") => void;
  scanAttachment: { previewUrl: string } | null;
  setScanAttachment: (val: any) => void;
  handleAttachmentUpload: (e: React.ChangeEvent<HTMLInputElement>, isScan: boolean) => void;
  handleScanImage: () => void;
  scanRunning: boolean;
  scanResult: string;
  scanError: string;

  // Document tab
  handleUploadDocumentText: (e: React.ChangeEvent<HTMLInputElement>) => void;
  summaryRunning: boolean;
  summaryOutput: string;
  docFileName: string;

  // Audio tab
  audioTopicInput: string;
  setAudioTopicInput: (val: string) => void;
  audioRunning: boolean;
  transcribedText: string;
  handleTranscribeAudioMessage: () => void;

  // VFX/Simulation controls
  telemetryFps: number;
  telemetryVram: number;
  telemetryPath: string;
  vfxColorPreset: string;
  setVfxColorPreset: (preset: string) => void;
  vfxShaderMode: "path-traced" | "ambient";
  setVfxShaderMode: (mode: "path-traced" | "ambient") => void;
  vfxFpsCap: number;
  setVfxFpsCap: (cap: number) => void;
  vfxTrailWidth: number;
  setVfxTrailWidth: (w: number) => void;
  vfxTrailLength: number;
  setVfxTrailLength: (l: number) => void;
  vfxParticleCount: number;
  setVfxParticleCount: (c: number) => void;
  vfxPhysicsFriction: number;
  setVfxPhysicsFriction: (f: number) => void;
  vfxLatticeDist: number;
  setVfxLatticeDist: (d: number) => void;
  vfxBloomGlow: number;
  setVfxBloomGlow: (g: number) => void;
  vfxAberration: number;
  setVfxAberration: (a: number) => void;
  vfxSoundEnabled: boolean;
  setVfxSoundEnabled: (enabled: boolean) => void;

  // Sessions Logs tab
  syncStatus: "idle" | "syncing" | "synced" | "error";
  userPasscode: string;
  syncAndSwitchIdentity: (code: string) => void;
  handleCreateNewSession: () => void;
  sessions: ChatSession[];
  currentSessionId: string;
  handleSelectSession: (id: string) => void;
  handleRenameSession: (id: string, name: string) => void;
  handleDeleteSession: (id: string, e: React.MouseEvent) => void;

  // Cognitive Cartography
  getCartographyTopology: () => any;
  selectedCartNode: string | null;
  setSelectedCartNode: (node: string | null) => void;

  // Connection drawer
  serverStatus: "online" | "checking" | "offline";

  // Theme support
  theme?: "dark" | "light";
  setTheme?: (val: "dark" | "light") => void;
}

export const SidebarUtilityPanel: React.FC<SidebarUtilityPanelProps> = ({
  isSidebarOpen,
  setIsSidebarOpen,
  isMobile,
  isCodeModeActive,
  setIsCodeModeActive,
  physicsModeActive,
  setPhysicsModeActive,
  activeTab,
  setActiveTab,
  customWorkflows,
  activeWorkflowId,
  setActiveWorkflowId,
  oracleModeActive,
  setOracleModeActive,
  forgeModeActive,
  setForgeModeActive,
  codePromptInput,
  setCodePromptInput,
  compositeState,
  fleetLoading,
  fleetOutputs,
  activeModels,
  claudeUnifiedResult,
  handleCodeSynthesis,
  feedingLevel,
  setFeedingLevel,
  setPromptInput,
  imageSubTab,
  setImageSubTab,
  imagePrompt,
  setImagePrompt,
  imgStyle,
  setImgStyle,
  imgRatio,
  setImgRatio,
  imgRunning,
  generatedImg,
  setGeneratedImg,
  imgElementLoading,
  setImgElementLoading,
  imgHistory,
  setImgHistory,
  usePromptToJson,
  setUsePromptToJson,
  structuredPromptData,
  setStructuredPromptData,
  isParsingToJson,
  handleParsePromptToJson,
  handleGenerateImage,
  scanMode,
  setScanMode,
  scanAttachment,
  handleAttachmentUpload,
  handleScanImage,
  scanRunning,
  scanResult,
  handleUploadDocumentText,
  summaryRunning,
  summaryOutput,
  docFileName,
  audioTopicInput,
  setAudioTopicInput,
  audioRunning,
  transcribedText,
  handleTranscribeAudioMessage,
  telemetryFps,
  telemetryVram,
  vfxColorPreset,
  setVfxColorPreset,
  vfxShaderMode,
  setVfxShaderMode,
  vfxFpsCap,
  setVfxFpsCap,
  vfxTrailWidth,
  setVfxTrailWidth,
  vfxTrailLength,
  setVfxTrailLength,
  vfxParticleCount,
  setVfxParticleCount,
  vfxPhysicsFriction,
  setVfxPhysicsFriction,
  vfxLatticeDist,
  setVfxLatticeDist,
  vfxBloomGlow,
  setVfxBloomGlow,
  vfxAberration,
  setVfxAberration,
  vfxSoundEnabled,
  setVfxSoundEnabled,
  syncStatus,
  userPasscode,
  syncAndSwitchIdentity,
  handleCreateNewSession,
  sessions,
  currentSessionId,
  handleSelectSession,
  handleRenameSession,
  handleDeleteSession,
  getCartographyTopology,
  selectedCartNode,
  setSelectedCartNode,
  serverStatus,
  theme = "dark",
  setTheme = () => {}
}) => {
  const [passcodeInput, setPasscodeInput] = React.useState("");
  const [selectedOutputModelId, setSelectedOutputModelId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (fleetOutputs && Object.keys(fleetOutputs).length > 0 && !selectedOutputModelId) {
      setSelectedOutputModelId(Object.keys(fleetOutputs)[0]);
    }
  }, [fleetOutputs, selectedOutputModelId]);

  if (!isSidebarOpen) return null;

  return (
    <motion.div
      initial={{ x: isMobile ? "100%" : 0, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: isMobile ? "100%" : 0, opacity: 0 }}
      transition={{ type: "tween", duration: 0.2 }}
      className={`utility-panel ${
        isMobile 
          ? "utility-drawer fixed bottom-0 right-0 z-50 w-[min(100%,340px)] shadow-2xl border-l" 
          : "utility-docked sticky shrink-0 border-l w-[340px] self-start"
      } bg-slate-950/95 border-slate-800/80 flex flex-col justify-between transition-all duration-300 overflow-hidden text-slate-200 font-sans`}
    >
      {/* 1. Refined Header */}
      <div className="px-4 py-3.5 border-b border-slate-800/80 bg-slate-950/80 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Sliders className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="font-sans font-bold text-xs tracking-tight text-slate-100 flex items-center space-x-2">
              <span>Utility Panel</span>
            </h3>
            <p className="text-[10px] text-slate-400 font-sans">Workspace parameters & tools</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-slate-800/60 transition-colors cursor-pointer"
          title="Close Panel"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. Scrollable Body */}
      <div className="p-4 space-y-4 overflow-y-auto min-h-0 flex-grow scrollbar-thin text-left">
        
        {/* Navigation Tabs (Segmented Control) */}
        <div className="p-1 bg-slate-900/80 border border-slate-800/60 rounded-lg flex flex-wrap gap-1 select-none">
          {[
            { key: "workflows", label: "Preset" },
            { key: "modes", label: "Mode" },
            { key: "code", label: "Logic" },
            { key: "image", label: "Image" },
            { key: "document", label: "Docs" },
            { key: "audio", label: "Audio" },
            { key: "vfx", label: "Sim" },
            { key: "history", label: "Logs" },
            { key: "cartography", label: "Map" },
            { key: "ops", label: "Ops" },
            { key: "more", label: "More" },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 min-w-[50px] py-1 px-1 rounded-md text-[10px] font-medium transition-colors duration-200 cursor-pointer text-center truncate ${
                activeTab === tab.key
                  ? "bg-slate-800 text-emerald-400 font-semibold border border-slate-700/60"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Views */}
        <div className="space-y-3">
          
          {/* TAB 1: Workflows / Presets */}
          {activeTab === "workflows" && (
            <div className="space-y-3">
              <p className="text-[11px] text-slate-400 leading-snug font-sans">
                Select a preset to tailor multi-model output formatting, analytical focus, and depth rules.
              </p>
              <div className="space-y-2.5">
                {customWorkflows.map(cw => {
                  const isSelected = activeWorkflowId === cw.id;
                  const getWorkflowDesc = (id: string) => {
                    if (cw.description) return cw.description;
                    if (id === "developer") return "Programming, APIs, debugging & system design";
                    if (id === "creative") return "Creative writing, design & ideation";
                    if (id === "socratic") return "Teaching, guided analysis & step-by-step logic";
                    return "Balanced reasoning & everyday workflows";
                  };

                  return (
                    <button
                      key={cw.id}
                      onClick={() => setActiveWorkflowId(cw.id)}
                      className={`w-full py-2 px-2.5 rounded-lg border text-left transition-all duration-200 text-xs flex items-center justify-between cursor-pointer group ${
                        isSelected 
                          ? "bg-slate-900/80 border-slate-700/60 border-l-[3px] border-l-emerald-400" 
                          : "bg-slate-900/30 border-slate-800/40 hover:bg-slate-850/40 hover:border-slate-700/50"
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                        <div className={`p-1 rounded-md shrink-0 border transition-colors ${
                          isSelected 
                            ? "bg-slate-950 border-slate-700 text-emerald-400" 
                            : "bg-slate-950 border-slate-800/80 text-slate-500 group-hover:text-slate-300"
                        }`}>
                          {cw.id === "developer" ? <PenTool className="w-3.5 h-3.5" /> : cw.id === "creative" ? <Sparkles className="w-3.5 h-3.5" /> : cw.id === "socratic" ? <BookOpen className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <h4 className={`font-medium text-xs truncate ${isSelected ? "text-slate-100 font-semibold" : "text-slate-300 group-hover:text-slate-100"}`}>
                            {cw.name}
                          </h4>
                          <p className="text-[11px] text-slate-400 line-clamp-1 leading-tight mt-0.5 font-sans">
                            {getWorkflowDesc(cw.id)}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <div className="shrink-0 flex items-center space-x-1 pl-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: Modes */}
          {activeTab === "modes" && (
            <div className="space-y-3">
              <p className="text-[11px] text-slate-400 leading-snug font-sans">
                Choose the operational engine mode for response generation across active models.
              </p>
              <div className="space-y-2.5">
                {/* Consensus Mode */}
                <div data-accent-card="consensus" data-active={!oracleModeActive && !isCodeModeActive && !physicsModeActive && !forgeModeActive} className={`py-2 px-2.5 rounded-lg border transition-all duration-200 text-left ${
                  (!oracleModeActive && !isCodeModeActive && !physicsModeActive && !forgeModeActive)
                    ? "bg-slate-900/80 border-slate-700/60 border-l-[3px] border-l-emerald-400" 
                    : "bg-slate-900/30 border-slate-800/40 hover:bg-slate-850/40 hover:border-slate-700/50"
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <div className={`p-1 rounded-md shrink-0 border ${
                        (!oracleModeActive && !isCodeModeActive && !physicsModeActive && !forgeModeActive)
                          ? "bg-slate-950 border-slate-700 text-emerald-400" 
                          : "bg-slate-950 border-slate-800/80 text-slate-500"
                      }`}>
                        <MessageSquare className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="font-medium text-xs text-slate-100">Consensus Mode</h4>
                        <p className="text-[11px] text-slate-400 font-sans line-clamp-1">Multi-model swarm reasoning & debate</p>
                      </div>
                    </div>
                    <button aria-pressed={!oracleModeActive && !isCodeModeActive && !physicsModeActive && !forgeModeActive}
                      onClick={() => {
                        setOracleModeActive(false);
                        setIsCodeModeActive(false);
                        setPhysicsModeActive(false);
                        setForgeModeActive(false);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium transition-colors cursor-pointer ${
                        (!oracleModeActive && !isCodeModeActive && !physicsModeActive && !forgeModeActive)
                          ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" 
                          : "bg-slate-950 border border-slate-800/60 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {(!oracleModeActive && !isCodeModeActive && !physicsModeActive && !forgeModeActive) ? "Active" : "Select"}
                    </button>
                  </div>
                </div>

                {/* Code Mode */}
                <div data-accent-card="code" data-active={isCodeModeActive} className={`py-2 px-2.5 rounded-lg border transition-all duration-200 text-left ${
                  isCodeModeActive 
                    ? "bg-slate-900/80 border-slate-700/60 border-l-[3px] border-l-purple-400" 
                    : "bg-slate-900/30 border-slate-800/40 hover:bg-slate-850/40 hover:border-slate-700/50"
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <div className={`p-1 rounded-md shrink-0 border ${
                        isCodeModeActive 
                          ? "bg-slate-950 border-slate-700 text-purple-400" 
                          : "bg-slate-950 border-slate-800/80 text-slate-500"
                      }`}>
                        <Terminal className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="font-medium text-xs text-slate-100">Code Mode</h4>
                        <p className="text-[11px] text-slate-400 font-sans line-clamp-1">Collaborative logic & architecture synthesis</p>
                      </div>
                    </div>
                    <button aria-pressed={isCodeModeActive}
                      onClick={() => {
                        setIsCodeModeActive(!isCodeModeActive);
                        if (!isCodeModeActive) {
                          setOracleModeActive(false);
                          setPhysicsModeActive(false);
                          setForgeModeActive(false);
                        }
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium transition-colors cursor-pointer ${
                        isCodeModeActive 
                          ? "bg-purple-500/10 border border-purple-500/20 text-purple-300" 
                          : "bg-slate-950 border border-slate-800/60 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {isCodeModeActive ? "Active" : "Select"}
                    </button>
                  </div>
                </div>

                {/* Simulation Mode */}
                <div data-accent-card="simulation" data-active={physicsModeActive} className={`py-2 px-2.5 rounded-lg border transition-all duration-200 text-left ${
                  physicsModeActive 
                    ? "bg-slate-900/80 border-slate-700/60 border-l-[3px] border-l-cyan-400" 
                    : "bg-slate-900/30 border-slate-800/40 hover:bg-slate-850/40 hover:border-slate-700/50"
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <div className={`p-1 rounded-md shrink-0 border ${
                        physicsModeActive 
                          ? "bg-slate-950 border-slate-700 text-cyan-400" 
                          : "bg-slate-950 border-slate-800/80 text-slate-500"
                      }`}>
                        <Binary className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="font-medium text-xs text-slate-100">Simulation Mode</h4>
                        <p className="text-[11px] text-slate-400 font-sans line-clamp-1">Physics & orbital telemetry modeling</p>
                      </div>
                    </div>
                    <button aria-pressed={physicsModeActive}
                      onClick={() => {
                        setPhysicsModeActive(!physicsModeActive);
                        if (!physicsModeActive) {
                          setOracleModeActive(false);
                          setIsCodeModeActive(false);
                          setForgeModeActive(false);
                        }
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium transition-colors cursor-pointer ${
                        physicsModeActive 
                          ? "bg-cyan-500/10 border border-cyan-500/20 text-cyan-300" 
                          : "bg-slate-950 border border-slate-800/60 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {physicsModeActive ? "Active" : "Select"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Logic Synthesis / Code */}
          {activeTab === "code" && (
            <div className="space-y-3">
              <div className="p-2.5 rounded-lg border border-slate-800/80 bg-slate-900/40 space-y-1">
                <div className="flex items-center space-x-2 text-emerald-400">
                  <Cpu className="w-3.5 h-3.5" />
                  <h4 className="text-xs font-semibold text-slate-100">Logic Orchestrator</h4>
                </div>
                <p className="text-[11px] text-slate-400 font-sans">Synthesize drafts across selected model fleet.</p>
              </div>

              <div className="space-y-2 font-sans">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                  Synthesis Directive
                </label>
                <textarea
                  value={codePromptInput}
                  onChange={(e) => setCodePromptInput(e.target.value)}
                  placeholder="e.g. Implement a reactive state cache with automatic expiry and fallback handlers..."
                  className="w-full bg-slate-950 border border-slate-800/80 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:border-slate-700 focus:outline-none h-20 resize-none font-mono"
                />
              </div>

              {/* Analysis Depth */}
              <div className="p-2.5 border border-slate-800/80 rounded-lg bg-slate-900/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-400 font-semibold uppercase">Analysis Depth</span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                    {feedingLevel === 0 ? "Off" : `${feedingLevel}x`}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1 p-0.5 bg-slate-950 rounded border border-slate-800">
                  {([0, 8, 9, 10, 11, 12] as const).map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFeedingLevel(lvl)}
                      className={`py-1 rounded text-[10px] font-mono font-medium transition-all cursor-pointer ${
                        feedingLevel === lvl
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {lvl === 0 ? "Off" : `${lvl}x`}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleCodeSynthesis}
                disabled={compositeState === "synthesis-fleet" || !codePromptInput.trim()}
                className={`w-full py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center space-x-2 border cursor-pointer ${
                  codePromptInput.trim() && compositeState !== "synthesis-fleet"
                    ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30"
                    : "bg-slate-900/40 border-slate-800 text-slate-600 cursor-not-allowed"
                }`}
              >
                <Code className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {compositeState === "synthesis-fleet" 
                    ? "Swarm Synthesizing..." 
                    : "Run Logic Synthesis"}
                </span>
              </button>

              {/* Status List */}
              {(compositeState === "synthesis-fleet" || compositeState === "completed") && (
                <div className="p-2.5 border border-slate-800/80 rounded-lg bg-slate-950/60 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">Swarm Execution Pipeline</span>
                  <div className="space-y-1 max-h-[140px] overflow-y-auto scrollbar-thin">
                    {activeModels.map(m => {
                      const status = fleetLoading[m.id] || "idle";
                      return (
                        <div key={m.id} className="flex items-center justify-between text-[11px] py-1 px-2 bg-slate-900/40 rounded border border-slate-800/60">
                          <span className="text-slate-300 flex items-center gap-1.5 font-medium">
                            <span className={`w-1.5 h-1.5 rounded-full ${m.bgColor}`} />
                            {m.name}
                          </span>
                          <span className="font-mono text-[10px]">
                            {status === "running" && <span className="text-amber-400 animate-pulse">Drafting</span>}
                            {status === "done" && <span className="text-emerald-400">✓ Ready</span>}
                            {status === "failed" && <span className="text-rose-400">✗ Failed</span>}
                            {status === "idle" && <span className="text-slate-600">Queued</span>}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Swarm Outputs Display */}
              {((fleetOutputs && Object.keys(fleetOutputs).length > 0) || claudeUnifiedResult) && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-emerald-400 font-semibold uppercase">Swarm Synthesis Outputs</span>
                    {selectedOutputModelId && fleetOutputs && fleetOutputs[selectedOutputModelId] && (
                      <button
                        onClick={() => navigator.clipboard.writeText(fleetOutputs[selectedOutputModelId])}
                        className="text-[10px] font-mono text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    )}
                  </div>

                  {/* Model Selector Tabs for Swarm Outputs */}
                  {fleetOutputs && Object.keys(fleetOutputs).length > 0 && (
                    <div className="flex flex-wrap gap-1 p-1 bg-slate-950 rounded border border-slate-800 text-[10px]">
                      {activeModels.filter(m => fleetOutputs[m.id]).map(m => (
                        <button
                          key={m.id}
                          onClick={() => setSelectedOutputModelId(m.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                            (selectedOutputModelId === m.id || (!selectedOutputModelId && activeModels[0]?.id === m.id))
                              ? "bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="p-2.5 border border-slate-800 rounded-lg bg-slate-950 font-mono text-[11px] text-slate-300 leading-relaxed max-h-[220px] overflow-y-auto scrollbar-thin select-text">
                    <pre className="whitespace-pre-wrap">
                      {fleetOutputs && selectedOutputModelId && fleetOutputs[selectedOutputModelId]
                        ? fleetOutputs[selectedOutputModelId]
                        : claudeUnifiedResult || "No output generated."}
                    </pre>
                  </div>

                  <button
                    onClick={() => {
                      const textToSend = fleetOutputs && selectedOutputModelId && fleetOutputs[selectedOutputModelId]
                        ? fleetOutputs[selectedOutputModelId]
                        : claudeUnifiedResult;
                      if (textToSend) {
                        setPromptInput(`Adopt synthesized result:\n\n\`\`\`\n${textToSend}\n\`\`\``);
                      }
                    }}
                    className="w-full py-1.5 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-850 text-slate-300 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    Send Selected Synthesis to Main Prompt
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Image */}
          {activeTab === "image" && (
            <div className="space-y-3">
              {/* Segmented subtab */}
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-950 border border-slate-800 rounded-md text-[11px]">
                <button
                  onClick={() => setImageSubTab("generate")}
                  className={`py-1 rounded text-center transition-colors cursor-pointer ${
                    imageSubTab === "generate" ? "bg-slate-800 text-slate-100 font-semibold" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Asset Generator
                </button>
                <button
                  onClick={() => setImageSubTab("scan")}
                  className={`py-1 rounded text-center transition-colors cursor-pointer ${
                    imageSubTab === "scan" ? "bg-slate-800 text-slate-100 font-semibold" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Vision Scanner
                </button>
              </div>

              {imageSubTab === "generate" ? (
                <div className="space-y-3">
                  <div className="space-y-1 font-sans">
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-semibold block">Prompt Description</label>
                    <textarea
                      value={imagePrompt}
                      onChange={(e) => setImagePrompt(e.target.value)}
                      placeholder="e.g. Minimalist vector icon of a quantum core processor..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:border-slate-700 focus:outline-none h-16 resize-none"
                    />
                  </div>

                  {/* Ratio Selector */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-semibold block">Aspect Ratio</label>
                    <div className="grid grid-cols-4 gap-1 p-0.5 bg-slate-950 border border-slate-800 rounded-md text-[10px] font-mono">
                      {["1:1", "16:9", "9:16", "4:3"].map(r => (
                        <button
                          key={r}
                          onClick={() => setImgRatio(r)}
                          className={`py-1 rounded text-center cursor-pointer transition-colors ${
                            imgRatio === r ? "bg-slate-800 text-slate-100 font-bold" : "text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Style Pills */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-semibold block">Style Preset</label>
                    <div className="grid grid-cols-3 gap-1 text-[10px]">
                      {[
                        { id: "none", label: "Default" },
                        { id: "graphics", label: "Flat Graphic" },
                        { id: "3d_render", label: "3D Render" },
                        { id: "blueprint", label: "Blueprint" },
                        { id: "futurist", label: "Futuristic" },
                        { id: "photorealistic", label: "Photoreal" },
                      ].map(st => (
                        <button
                          key={st.id}
                          onClick={() => setImgStyle(st.id)}
                          className={`p-1 rounded border text-center transition-colors cursor-pointer truncate ${
                            imgStyle === st.id ? "bg-slate-800 border-slate-700 text-slate-100 font-semibold" : "bg-slate-950/60 border-slate-800 text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleGenerateImage}
                    disabled={imgRunning || !imagePrompt.trim()}
                    className={`w-full py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center space-x-2 border cursor-pointer ${
                      imagePrompt.trim() && !imgRunning
                        ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30"
                        : "bg-slate-900/40 border-slate-800 text-slate-600 cursor-not-allowed"
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{imgRunning ? "Generating Image..." : "Generate Asset"}</span>
                  </button>

                  {/* Image Display */}
                  {generatedImg && (
                    <div className="space-y-2 pt-1">
                      <div className="rounded-lg overflow-hidden border border-slate-800 bg-black aspect-video relative group">
                        <img 
                          src={generatedImg} 
                          alt="Generated Asset" 
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 font-sans">
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Upload an image to scan UI elements, structural diagrams, or OCR text blocks.
                  </p>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-semibold block">Scan Target</label>
                    <div className="grid grid-cols-2 gap-1 text-[10px]">
                      {[
                        { id: "general", label: "General Visual" },
                        { id: "ui", label: "UI / Component" },
                        { id: "ocr", label: "OCR Document" },
                        { id: "diagram", label: "Architecture Diagram" },
                      ].map(sc => (
                        <button
                          key={sc.id}
                          onClick={() => setScanMode(sc.id as any)}
                          className={`p-1.5 rounded border text-center cursor-pointer transition-colors ${
                            scanMode === sc.id ? "bg-slate-800 border-slate-700 text-slate-100 font-semibold" : "bg-slate-950/60 border-slate-800 text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border border-dashed border-slate-800 hover:border-slate-700 bg-slate-950/50 p-3 rounded-lg text-center space-y-2">
                    {scanAttachment ? (
                      <div className="space-y-2">
                        <img src={scanAttachment.previewUrl} alt="Scan Target" className="h-20 mx-auto rounded object-cover border border-slate-800" />
                        <span className="text-[10px] font-mono text-emerald-400 block">✓ Image Loaded</span>
                      </div>
                    ) : (
                      <label className="cursor-pointer block space-y-1">
                        <FileUpIcon className="w-5 h-5 text-slate-500 mx-auto" />
                        <span className="text-xs text-slate-300 block font-medium">Click to select image file</span>
                        <span className="text-[10px] text-slate-500 block">PNG, JPG, WebP</span>
                        <input type="file" accept="image/*" onChange={(e) => handleAttachmentUpload(e, true)} className="hidden" />
                      </label>
                    )}
                  </div>

                  {scanAttachment && (
                    <button
                      onClick={handleScanImage}
                      disabled={scanRunning}
                      className="w-full py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 cursor-pointer transition-colors"
                    >
                      {scanRunning ? "Scanning Target..." : "Execute Vision Scan"}
                    </button>
                  )}

                  {scanResult && (
                    <div className="p-2.5 border border-slate-800 rounded-lg bg-slate-950 text-xs text-slate-300 leading-relaxed font-sans max-h-[160px] overflow-y-auto scrollbar-thin select-text">
                      {scanResult}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Document */}
          {activeTab === "document" && (
            <div className="space-y-3 font-sans">
              <p className="text-[11px] text-slate-400 leading-snug">
                Upload raw text or code files to extract summaries, key pillars, and structural notes.
              </p>

              <div className="border border-dashed border-slate-800 hover:border-slate-700 bg-slate-950/50 p-4 rounded-lg text-center space-y-2">
                <label className="cursor-pointer block space-y-1">
                  <FileUpIcon className="w-5 h-5 text-slate-500 mx-auto" />
                  <span className="text-xs text-slate-300 block font-medium">Upload Document File</span>
                  <span className="text-[10px] text-slate-500 block">TXT, MD, JS, TS, JSON</span>
                  <input type="file" accept=".txt,.md,.js,.ts,.tsx,.json,.csv" onChange={handleUploadDocumentText} className="hidden" />
                </label>
              </div>

              {docFileName && (
                <div className="text-[11px] font-mono text-emerald-400 flex items-center justify-between px-2 py-1 bg-slate-900/60 rounded border border-slate-800">
                  <span className="truncate">{docFileName}</span>
                  <span>{summaryRunning ? "Processing..." : "Loaded"}</span>
                </div>
              )}

              {summaryOutput && (
                <div className="p-2.5 border border-slate-800 rounded-lg bg-slate-950 text-xs text-slate-300 leading-relaxed max-h-[200px] overflow-y-auto scrollbar-thin select-text">
                  {summaryOutput}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: Audio */}
          {activeTab === "audio" && (
            <div className="space-y-3 font-sans">
              <p className="text-[11px] text-slate-400 leading-snug">
                Simulate voice transcription to feed spoken directives directly into the multi-model stream.
              </p>

              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400 uppercase font-semibold block">Spoken Topic / Focus</label>
                <input
                  type="text"
                  value={audioTopicInput}
                  onChange={(e) => setAudioTopicInput(e.target.value)}
                  placeholder="e.g. System latency optimizations"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 placeholder-slate-600 focus:border-slate-700 focus:outline-none"
                />
              </div>

              <button
                onClick={handleTranscribeAudioMessage}
                disabled={audioRunning}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 cursor-pointer transition-colors flex items-center justify-center space-x-2"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{audioRunning ? "Transcribing Audio..." : "Simulate Voice Input"}</span>
              </button>

              {transcribedText && (
                <div className="p-2.5 border border-slate-800 rounded-lg bg-slate-950 text-xs text-slate-300 leading-relaxed font-mono">
                  "{transcribedText}"
                </div>
              )}
            </div>
          )}

          {/* TAB 7: VFX / Simulation */}
          {activeTab === "vfx" && (
            <div className="space-y-3 font-sans">
              <div className="p-2.5 rounded-lg border border-slate-800/80 bg-slate-900/40 flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Renderer Stats</span>
                <span className="font-mono text-[10px] text-slate-400">{telemetryFps} FPS | {telemetryVram} GB VRAM</span>
              </div>

              {/* Sliders */}
              <div className="space-y-2.5 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">FPS Limit</span>
                    <span className="font-mono text-slate-200">{vfxFpsCap}</span>
                  </div>
                  <input type="range" min="30" max="240" value={vfxFpsCap} onChange={(e) => setVfxFpsCap(Number(e.target.value))} className="w-full accent-emerald-500" />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Particle Density</span>
                    <span className="font-mono text-slate-200">{vfxParticleCount}</span>
                  </div>
                  <input type="range" min="10" max="100" value={vfxParticleCount} onChange={(e) => setVfxParticleCount(Number(e.target.value))} className="w-full accent-emerald-500" />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Lattice Spacing</span>
                    <span className="font-mono text-slate-200">{vfxLatticeDist}</span>
                  </div>
                  <input type="range" min="50" max="250" value={vfxLatticeDist} onChange={(e) => setVfxLatticeDist(Number(e.target.value))} className="w-full accent-emerald-500" />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Bloom Intensity</span>
                    <span className="font-mono text-slate-200">{vfxBloomGlow}</span>
                  </div>
                  <input type="range" min="0" max="40" value={vfxBloomGlow} onChange={(e) => setVfxBloomGlow(Number(e.target.value))} className="w-full accent-emerald-500" />
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: History / Logs */}
          {activeTab === "history" && (
            <div className="space-y-3 font-sans">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold">Chat Sessions ({sessions.length})</span>
                <button
                  onClick={handleCreateNewSession}
                  className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 transition-colors cursor-pointer"
                >
                  + New Session
                </button>
              </div>

              <div className="space-y-1.5 max-h-[220px] overflow-y-auto scrollbar-thin">
                {sessions.map(s => {
                  const isSelected = s.id === currentSessionId;
                  return (
                    <div
                      key={s.id}
                      onClick={() => handleSelectSession(s.id)}
                      className={`p-2 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between ${
                        isSelected 
                          ? "bg-slate-800/60 border-slate-700/80 border-l-2 border-l-emerald-400" 
                          : "bg-slate-900/30 border-slate-800/60 hover:bg-slate-850/40"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <h4 className={`font-semibold text-xs truncate ${isSelected ? "text-slate-100" : "text-slate-300"}`}>{s.name}</h4>
                        <span className="text-[10px] text-slate-500 font-mono block">{s.timestamp}</span>
                      </div>
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const newName = prompt("Rename session:", s.name);
                            if (newName) handleRenameSession(s.id, newName);
                          }}
                          className="p-1 text-slate-500 hover:text-slate-300"
                          title="Rename"
                        >
                          <PenTool className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteSession(s.id, e)}
                          disabled={sessions.length <= 1}
                          className="p-1 text-slate-500 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 9: Cartography (Debate Topology) */}
          {activeTab === "cartography" && (
            <div className="space-y-3 font-sans">
              <p className="text-[11px] text-slate-400 leading-snug">
                Real-time topological graph of model reasoning nodes and consensus bridges.
              </p>

              {(() => {
                const topology = getCartographyTopology();
                return (
                  <div className="border border-slate-800 rounded-lg bg-black p-2 relative h-[220px] overflow-hidden flex items-center justify-center">
                    <svg className="w-full h-full" viewBox="0 0 320 220">
                      {topology.links.map((link: any, idx: number) => {
                        const source = topology.nodes.find((n: any) => n.id === link.source);
                        const target = topology.nodes.find((n: any) => n.id === link.target);
                        if (!source || !target) return null;
                        return (
                          <line
                            key={idx}
                            x1={source.x} y1={source.y}
                            x2={target.x} y2={target.y}
                            stroke="rgba(16, 185, 129, 0.4)"
                            strokeWidth="1"
                          />
                        );
                      })}
                      {topology.nodes.map((node: any) => (
                        <g
                          key={node.id}
                          onClick={() => setSelectedCartNode(node.id)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={node.x} cy={node.y} r={node.type === "root" ? 12 : 8}
                            fill={node.type === "root" ? "#10b981" : "#06b6d4"}
                            opacity="0.8"
                          />
                          <text x={node.x} y={node.y - 14} textAnchor="middle" fill="#e2e8f0" fontSize="8" className="select-none font-mono">
                            {node.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 10: Operations Dashboard */}
          {activeTab === "ops" && (
            <OperationsDashboard theme={theme} setTheme={setTheme} />
          )}

          {/* TAB 11: More Features Section */}
          {activeTab === "more" && (
            <MoreFeaturesUtilitySection setPromptInput={setPromptInput} />
          )}

        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-3 text-xs">
        <p role="status">{chatConnectionLabel(serverStatus)}</p>
      </div>
    </motion.div>
  );
};

export default SidebarUtilityPanel;

export function chatConnectionLabel(status: "checking" | "online" | "offline") {
  return status === "online" ? "Chat ready" : status === "checking" ? "Checking chat connection…" : "Chat temporarily unavailable";
}
