/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { ArrowLeft, Sparkles, Trash2, Sliders, Activity, Sun, Moon, Layers, History, UserCheck, Calendar, Plug, Download } from "lucide-react";
import { ModelInfo } from "../types";
import ControlCluster from "./ControlCluster";

interface WorkspaceHeaderProps {
  onBack: () => void;
  models: ModelInfo[];
  isCodeModeActive: boolean;
  setIsCodeModeActive: (val: boolean) => void;
  physicsModeActive: boolean;
  setPhysicsModeActive: (val: boolean) => void;
  layoutMode: "grid" | "side-by-side";
  setLayoutMode: (val: "grid" | "side-by-side") => void;
  responseMode: "latest" | "history";
  setResponseMode: (val: "latest" | "history") => void;
  isMasterCodeModeActive: boolean;
  setIsMasterCodeModeActive: (val: boolean) => void;
  selectedModelIds: string[];
  setSelectedModelIds: React.Dispatch<React.SetStateAction<string[]>>;
  handleClearWorkspace: () => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (val: boolean) => void;
  activeModels: ModelInfo[];
  theme?: "dark" | "light";
  setTheme?: (val: "dark" | "light") => void;
  onOpenBatchModal?: () => void;
  onOpenHistoryDrawer?: () => void;
  onOpenPersonaModal?: () => void;
  onOpenScheduledTasksModal?: () => void;
  onOpenPluginsModal?: () => void;
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  onBack,
  models,
  isCodeModeActive,
  setIsCodeModeActive,
  physicsModeActive,
  setPhysicsModeActive,
  layoutMode,
  setLayoutMode,
  responseMode,
  setResponseMode,
  isMasterCodeModeActive,
  setIsMasterCodeModeActive,
  selectedModelIds,
  setSelectedModelIds,
  handleClearWorkspace,
  isSidebarOpen,
  setIsSidebarOpen,
  activeModels,
  theme = "dark",
  setTheme,
  onOpenBatchModal,
  onOpenHistoryDrawer,
  onOpenPersonaModal,
  onOpenScheduledTasksModal,
  onOpenPluginsModal,
}) => {
  return (
    <>
      {/* Workspace Header */}
      <header className={`border-b transition-all duration-700 bg-opacity-80 backdrop-blur-md px-4 md:px-6 py-3 md:py-4 flex items-center justify-between z-10 shrink-0 ${
        theme === "light"
          ? "bg-white/90 border-slate-200"
          : `border-gray-800/60 ${isCodeModeActive ? "bg-[#0b051c]/80" : "bg-[#07090e]/80"}`
      }`}>
        <div className="flex items-center space-x-3 md:space-x-4">
          <button 
            onClick={onBack}
            className={`p-2 rounded-lg transition-colors cursor-pointer border ${
              theme === "light"
                ? "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                : "bg-gray-950 hover:bg-slate-900 border-gray-900 text-neutral-400 hover:text-white"
            }`}
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center space-x-2">
            <div className={`w-7 h-7 md:w-8 md:h-8 rounded-lg flex items-center justify-center font-bold text-xs md:text-sm transition-all duration-500 ${
              isCodeModeActive 
                ? "bg-gradient-to-tr from-purple-500 to-fuchsia-400 text-white shadow-[0_0_15px_rgba(168,85,247,0.45)]" 
                : "bg-gradient-to-tr from-emerald-500 to-purple-500 text-black"
            }`}>
              {isCodeModeActive ? "CL" : "AI"}
            </div>
            <div className="text-left">
              <h1 className={`font-display font-extrabold text-sm md:text-base tracking-tight leading-none ${
                theme === "light" ? "text-slate-850" : "text-white"
              }`}>
                {isMasterCodeModeActive 
                  ? (isSidebarOpen ? "Master Synth" : "Claude Fable 5 Master Synth") 
                  : isCodeModeActive 
                    ? (isSidebarOpen ? "Code Module" : "Claude Code Module") 
                    : "AI"}
              </h1>
              <span className={`text-[9px] font-mono transition-colors duration-500 ${isMasterCodeModeActive ? 'text-amber-400 font-bold' : isCodeModeActive ? 'text-purple-400' : 'text-emerald-400'}`}>
                {isMasterCodeModeActive ? "Autonomous Multi-Agent Swarm" : isCodeModeActive ? "Collaborative Fleet Conductor" : `${activeModels.length}x Model${activeModels.length === 1 ? '' : 's'} Active`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 flex-wrap md:flex-nowrap justify-end shrink min-w-0">
          {isCodeModeActive ? (
            /* Master Synthesizer Toggle switch for PRO mode */
            <div className={`flex items-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg border transition-all duration-500 scale-90 sm:scale-100 ${
              theme === "light"
                ? isMasterCodeModeActive
                  ? "bg-amber-100/60 border-amber-300 shadow-sm"
                  : "bg-slate-100 border-slate-200"
                : isMasterCodeModeActive 
                  ? "bg-amber-950/45 border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.35)]" 
                  : "bg-slate-950 border-gray-800/60"
            }`}>
              <Sparkles className={`w-3.5 h-3.5 transition-all duration-500 ${isMasterCodeModeActive ? "text-amber-400 animate-pulse" : "text-gray-500"}`} />
              <span className={`font-mono text-[9px] md:text-[10px] uppercase tracking-wider transition-colors duration-500 ${isMasterCodeModeActive ? 'text-amber-300 font-extrabold' : 'text-gray-400 font-normal'}`}>
                {isSidebarOpen ? "Master" : "MASTER SYNTH"}
              </span>
              <button
                type="button"
                onClick={() => setIsMasterCodeModeActive(!isMasterCodeModeActive)}
                className={`relative inline-flex h-4.5 w-8 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-300 ${
                  isMasterCodeModeActive ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]" : "bg-neutral-800"
                }`}
                title="Toggle Master Code synthesizer"
              >
                <span
                  className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-neutral-200 shadow ring-0 transition duration-300 ease-in-out ${
                    isMasterCodeModeActive ? "translate-x-3.5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          ) : (
            /* Universal Swarm Toggle switch for NORMAL/general subjects mode */
            <div className={`flex items-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg border transition-all duration-500 scale-90 sm:scale-100 ${
              isMasterCodeModeActive 
                ? "bg-emerald-950/45 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.35)]" 
                : "bg-slate-950 border-gray-800/60"
            }`}>
              <Activity className={`w-3.5 h-3.5 transition-all duration-500 ${isMasterCodeModeActive ? "text-emerald-400 animate-pulse" : "text-gray-500"}`} />
              <span className={`font-mono text-[9px] md:text-[10px] uppercase tracking-wider transition-colors duration-500 ${isMasterCodeModeActive ? 'text-emerald-300 font-extrabold' : 'text-gray-400 font-normal'}`}>
                {isSidebarOpen ? "Swarm" : "SWARM DEBATE"}
              </span>
              <button
                type="button"
                onClick={() => setIsMasterCodeModeActive(!isMasterCodeModeActive)}
                className={`relative inline-flex h-4.5 w-8 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-300 ${
                  isMasterCodeModeActive ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-neutral-800"
                }`}
                title="Toggle Universal Fleet Swarm debating and creative consensus"
              >
                <span
                  className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-neutral-200 shadow ring-0 transition duration-300 ease-in-out ${
                    isMasterCodeModeActive ? "translate-x-3.5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          )}



          {/* Command Palette Trigger */}
          <button
            onClick={() => {
              window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
            }}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-colors flex items-center gap-1.5 cursor-pointer ${
              theme === "light"
                ? "bg-slate-100 hover:bg-cyan-50 hover:text-cyan-700 border-slate-200 text-slate-600"
                : "bg-neutral-900 hover:bg-cyan-950/30 hover:text-cyan-300 border-neutral-800 text-neutral-400"
            }`}
            title="Open Command Palette (Cmd+K / Ctrl+K)"
          >
            <span className="font-extrabold text-[10px] text-cyan-400">⌘K</span>
            <span className="hidden lg:inline text-[10px]">Palette</span>
          </button>

          {/* Quick Shortcuts for Suite Features */}
          {onOpenPersonaModal && (
            <button
              onClick={onOpenPersonaModal}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-purple-500/50 text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
              title="Custom Personas & Memory Rules"
            >
              <UserCheck className="w-4 h-4" />
            </button>
          )}

          {onOpenScheduledTasksModal && (
            <button
              onClick={onOpenScheduledTasksModal}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-sky-500/50 text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
              title="Scheduled Automations & Habit Triggers"
            >
              <Calendar className="w-4 h-4" />
            </button>
          )}

          {onOpenPluginsModal && (
            <button
              onClick={onOpenPluginsModal}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-teal-500/50 text-teal-400 hover:text-teal-300 transition-colors cursor-pointer"
              title="Plugins & Extensions Ecosystem"
            >
              <Plug className="w-4 h-4" />
            </button>
          )}

          {/* Integrated high-tech ControlCluster */}
          <ControlCluster
            isCodeModeActive={isCodeModeActive}
            setIsCodeModeActive={setIsCodeModeActive}
            physicsModeActive={physicsModeActive}
            setPhysicsModeActive={setPhysicsModeActive}
            layoutMode={layoutMode}
            setLayoutMode={setLayoutMode}
            theme={theme}
            isSidebarOpen={isSidebarOpen}
          />

          {/* Clear Button */}
          <button
            onClick={handleClearWorkspace}
            className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center space-x-1.5 cursor-pointer ${
              theme === "light"
                ? "bg-slate-100 hover:bg-rose-50 hover:text-rose-600 border-slate-200 text-slate-600"
                : "bg-neutral-900 hover:bg-rose-950/20 hover:text-rose-400 border-neutral-800 text-neutral-400"
            }`}
            title="Clear entire workspace state"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isSidebarOpen ? "Clear" : "Clear Board"}
            </span>
          </button>

          {/* Theme Toggle (Black & White mode) */}
          {setTheme && (
            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className={`p-2 rounded-lg transition-colors cursor-pointer border ${
                theme === "light"
                  ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600 hover:text-slate-900"
                  : "bg-neutral-900 hover:bg-slate-900 border-neutral-800 text-neutral-400 hover:text-white"
              }`}
              title={`Switch to ${theme === "light" ? "Dark" : "Light"} mode`}
            >
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          )}

          {/* Sidebar Toggle */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              theme === "light"
                ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600 hover:text-slate-900"
                : "bg-neutral-900 hover:bg-slate-900 border-neutral-800 text-neutral-400 hover:text-white"
            }`}
            title="Toggle Toolbox Sidebar"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* User Model Selector Bar */}
      <div className={`px-4 md:px-6 py-2.5 flex flex-wrap items-center gap-2 relative z-10 shrink-0 border-b transition-colors duration-700 ${
        theme === "light"
          ? "bg-slate-50 border-slate-200"
          : "bg-[#090d16]/40 border-gray-900/60"
      }`}>
        <span className={`font-mono text-[9.5px] tracking-wider uppercase mr-1 ${
          theme === "light" ? "text-slate-500" : "text-zinc-400"
        }`}>Query Targets:</span>
        <div className="flex flex-wrap gap-1.5">
          {models.map(model => {
            const isActive = selectedModelIds.includes(model.id);
            return (
              <motion.button
                key={model.id}
                whileHover={{ y: -1 }}
                onClick={() => {
                  if (isActive) {
                    if (selectedModelIds.length > 1) {
                      setSelectedModelIds(prev => prev.filter(id => id !== model.id));
                    }
                  } else {
                    setSelectedModelIds(prev => [...prev, model.id]);
                  }
                }}
                className={`px-3 py-1 rounded-lg text-[10.5px] font-medium transition-all duration-200 flex items-center gap-1.5 border cursor-pointer select-none ${
                  isActive
                    ? isCodeModeActive
                      ? "bg-purple-500/10 border-purple-500/40 text-purple-600 dark:text-purple-300 font-semibold"
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-semibold"
                    : isCodeModeActive
                      ? theme === "light"
                        ? "bg-purple-50/20 border-slate-200 text-purple-400 hover:text-purple-600 hover:border-slate-300"
                        : "bg-[#05030d]/30 border-slate-800/60 text-purple-400/60 hover:text-purple-300 hover:border-slate-700/60"
                      : theme === "light"
                        ? "bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300"
                        : "bg-slate-900/40 border-slate-800/60 text-slate-400 hover:text-slate-200 hover:border-slate-700/60"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? model.bgColor : 'bg-zinc-400'}`} />
                <span>{model.name}</span>
                {isActive && <span className={`text-[8px] font-bold ${isCodeModeActive ? 'text-purple-400' : 'text-emerald-500'}`}>✓</span>}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Interactive Workspace Modes Toolbar */}
      <div className={`px-4 md:px-6 py-2 flex flex-wrap items-center justify-between gap-4 relative z-10 shrink-0 text-xs border-b transition-colors duration-700 ${
        theme === "light"
          ? "bg-white border-slate-200"
          : "bg-[#060a12]/60 border-gray-950"
      }`}>
        {/* Left Block: Layout Select Mode */}
        <div className="flex items-center gap-2">
          <span className={`font-mono text-[9px] tracking-wider uppercase ${
            theme === "light" ? "text-slate-500" : "text-zinc-400"
          }`}>Board View:</span>
          <div className={`p-0.5 rounded-lg flex border ${
            theme === "light"
              ? "bg-slate-100 border-slate-200"
              : "bg-slate-950/70 border-gray-900/80"
          }`}>
            <button
              onClick={() => setLayoutMode("grid")}
              className={`px-2.5 py-1 rounded-md text-[9.5px] font-mono uppercase tracking-wider transition-all cursor-pointer border-0 ${
                layoutMode === "grid" 
                  ? theme === "light"
                    ? "bg-white text-emerald-600 font-extrabold shadow-sm"
                    : "bg-slate-800 text-emerald-400 font-bold shadow-sm" 
                  : theme === "light"
                    ? "text-slate-500 hover:text-slate-800 bg-transparent"
                    : "text-zinc-500 hover:text-zinc-300 bg-transparent"
              }`}
            >
              Grid Wrap
            </button>
            <button
              onClick={() => setLayoutMode("side-by-side")}
              className={`px-2.5 py-1 rounded-md text-[9.5px] font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 border-0 ${
                layoutMode === "side-by-side" 
                  ? theme === "light"
                    ? "bg-white text-emerald-600 font-extrabold shadow-sm"
                    : "bg-slate-800 text-emerald-400 font-bold shadow-sm" 
                  : theme === "light"
                    ? "text-slate-500 hover:text-slate-800 bg-transparent"
                    : "text-zinc-500 hover:text-zinc-300 bg-transparent"
              }`}
            >
              Side-by-Side Lanes
            </button>
          </div>
        </div>

        {/* Right Block: Responses Mode */}
        <div className="flex items-center gap-2">
          <span className={`font-mono text-[9px] tracking-wider uppercase font-medium ${
            theme === "light" ? "text-slate-500" : "text-zinc-400"
          }`}>History Mode:</span>
          <div className={`p-0.5 rounded-lg flex border ${
            theme === "light"
              ? "bg-slate-100 border-slate-200"
              : "bg-slate-950/70 border-gray-900/80"
          }`}>
            <button
              onClick={() => setResponseMode("latest")}
              className={`px-2.5 py-1 rounded-md text-[9.5px] font-mono uppercase tracking-wider transition-all cursor-pointer border-0 ${
                responseMode === "latest" 
                  ? theme === "light"
                    ? "bg-white text-cyan-600 font-extrabold shadow-sm"
                    : "bg-slate-800 text-cyan-400 font-bold shadow-sm" 
                  : theme === "light"
                    ? "text-slate-500 hover:text-slate-800 bg-transparent"
                    : "text-zinc-500 hover:text-zinc-300 bg-transparent"
              }`}
              title="Show only the newest answer for each model card"
            >
              Overwrite (Latest)
            </button>
            <button
              onClick={() => setResponseMode("history")}
              className={`px-2.5 py-1 rounded-md text-[9.5px] font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 border-0 ${
                responseMode === "history" 
                  ? theme === "light"
                    ? "bg-white text-emerald-600 font-extrabold shadow-sm"
                    : "bg-slate-800 text-emerald-400 font-bold shadow-sm" 
                  : theme === "light"
                    ? "text-slate-500 hover:text-slate-800 bg-transparent"
                    : "text-zinc-500 hover:text-zinc-300 bg-transparent"
              }`}
              title="Saves and appends past answers so you can scroll up and view history"
            >
              Keep Past Responses
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
