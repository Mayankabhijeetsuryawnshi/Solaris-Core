/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Plug, Check, Cpu, FileCode, GitPullRequest, Activity, Power, X } from "lucide-react";
import { WorkspacePlugin } from "../types";

interface PluginsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunPluginAction: (plugin: WorkspacePlugin) => void;
}

export default function PluginsManagerModal({
  isOpen,
  onClose,
  onRunPluginAction
}: PluginsManagerModalProps) {
  const [plugins, setPlugins] = useState<WorkspacePlugin[]>([
    {
      id: "plg-kicad",
      name: "KiCad PCB DRC Inspector",
      category: "PCB_DRC",
      description: "Auto-scans PCB layout files (.kicad_pcb) for trace clearance rules, thermal relief via patterns, and layer stackup warnings.",
      icon: "Cpu",
      enabled: true,
      version: "v2.4.1",
      actionLabel: "Scan Active PCB Layout"
    },
    {
      id: "plg-ltspice",
      name: "LTSpice Circuit Netlist Analyzer",
      category: "LTSPICE",
      description: "Parses SPICE netlists (.cir / .asc), runs AC frequency response sweeps, and calculates gain/phase margins.",
      icon: "Activity",
      enabled: true,
      version: "v1.8.0",
      actionLabel: "Analyze Circuit Netlist"
    },
    {
      id: "plg-github",
      name: "GitHub PR Release Note Generator",
      category: "GITHUB",
      description: "Connects to active GitHub repo, inspects commit diffs, and auto-generates Markdown changelogs and release documentation.",
      icon: "GitPullRequest",
      enabled: true,
      version: "v3.1.0",
      actionLabel: "Generate PR Changelog"
    },
    {
      id: "plg-matlab",
      name: "MATLAB / Python Signal Transformer",
      category: "DSP_MATLAB",
      description: "Converts Python NumPy/SciPy filter equations into vectorized MATLAB scripts and C++ fixed-point DSP math.",
      icon: "FileCode",
      enabled: true,
      version: "v2.0.5",
      actionLabel: "Convert Signal Script"
    }
  ]);

  if (!isOpen) return null;

  const handleTogglePlugin = (id: string) => {
    setPlugins(prev => prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-teal-500/30 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl relative text-slate-100">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-teal-500/10 border border-teal-500/30 rounded-xl text-teal-400">
              <Plug className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Engineering Plugin & Extension Ecosystem</h3>
              <p className="text-xs text-slate-400">Extend your workspace with KiCad, LTSpice, GitHub, and MATLAB plugins</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Plugin Cards List */}
        <div className="my-4 flex-grow overflow-y-auto space-y-3 pr-1 scrollbar-thin">
          {plugins.map(plg => (
            <div
              key={plg.id}
              className={`p-4 rounded-xl border transition-all ${
                plg.enabled
                  ? "bg-slate-950 border-teal-500/40 shadow-md"
                  : "bg-slate-950/40 border-slate-800 opacity-60"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-slate-100">{plg.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-teal-950 border border-teal-500/30 text-teal-300 font-mono text-[9px]">
                    {plg.version}
                  </span>
                </div>

                <button
                  onClick={() => handleTogglePlugin(plg.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                    plg.enabled
                      ? "bg-teal-500/20 border border-teal-500/40 text-teal-300"
                      : "bg-slate-800 text-slate-400 border border-slate-700"
                  }`}
                >
                  <Power className="w-3 h-3" />
                  {plg.enabled ? "Active" : "Disabled"}
                </button>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mb-3">{plg.description}</p>

              {plg.enabled && (
                <div className="flex justify-end pt-2 border-t border-slate-800/60">
                  <button
                    onClick={() => {
                      onRunPluginAction(plg);
                      onClose();
                    }}
                    className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Plug className="w-3.5 h-3.5" />
                    {plg.actionLabel}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
          <span>Modular Extension Framework active</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-xs"
          >
            Close Plugins
          </button>
        </div>

      </div>
    </div>
  );
}
