/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { History, RotateCcw, Clock, GitCommit, FileText, Check, X } from "lucide-react";
import { WorkspaceSnapshot } from "../types";
import { getWorkspaceSnapshots } from "../utils/efficiencyEngine";

interface VersionHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onRestoreSnapshot: (snapshot: WorkspaceSnapshot) => void;
}

export default function VersionHistoryDrawer({ isOpen, onClose, onRestoreSnapshot }: VersionHistoryDrawerProps) {
  const [snapshots, setSnapshots] = useState<WorkspaceSnapshot[]>([]);

  useEffect(() => {
    if (isOpen) {
      const saved = getWorkspaceSnapshots();
      if (saved.length > 0) {
        setSnapshots(saved);
      } else {
        setSnapshots([
          {
            id: "snap-now",
            title: "Current Workspace State",
            description: "Active workspace configuration",
            label: "Current Workspace State",
            timestamp: "Just now",
            activeModels: ["qwen-2-5-72b"],
            promptState: "Active Workspace State"
          }
        ]);
      }
    }
  }, [isOpen]);

  const [selectedSnap, setSelectedSnap] = useState<WorkspaceSnapshot | null>(null);
  const activeSnap = selectedSnap || snapshots[0] || null;
  const [restoredId, setRestoredId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRestore = (snap: WorkspaceSnapshot) => {
    onRestoreSnapshot(snap);
    setRestoredId(snap.id);
    setTimeout(() => setRestoredId(null), 2500);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-[100] w-full max-w-md bg-slate-900 border-l border-slate-800 p-5 shadow-2xl flex flex-col text-slate-100 animate-in slide-in-from-right duration-250">
      
      {/* Header */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded-xl text-purple-400">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">Version History & Time-Travel</h3>
            <p className="text-xs text-slate-400">Restore any prompt or workspace state</p>
          </div>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Time Travel Timeline List */}
      <div className="my-4 flex-grow overflow-y-auto space-y-3 pr-1 scrollbar-thin">
        {snapshots.map(snap => {
          const isSelected = activeSnap?.id === snap.id;
          return (
            <div
              key={snap.id}
              onClick={() => setSelectedSnap(snap)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? "bg-slate-950 border-purple-500/60 shadow-lg shadow-purple-500/10 ring-1 ring-purple-500/40"
                  : "bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-950"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-xs text-slate-100 flex items-center gap-1.5">
                  <GitCommit className={`w-4 h-4 ${isSelected ? "text-purple-400" : "text-slate-500"}`} />
                  {snap.title || snap.label || "Workspace Snapshot"}
                </span>
                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {snap.timestamp}
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-snug mb-2 pl-5">{snap.description || snap.notes || "Captured state"}</p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px] pl-5">
                <span className="text-purple-300 font-mono">
                  {(snap.activeModels || snap.selectedModels || []).length} Active Models
                </span>
                
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRestore(snap);
                  }}
                  className="px-2.5 py-1 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 rounded-lg font-semibold flex items-center gap-1 transition-colors"
                >
                  {restoredId === snap.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" /> Restored!
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3 h-3" /> Restore
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Snapshot Inspector */}
      <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
        <p className="font-bold text-slate-200">Selected Snapshot State Inspector:</p>
        <div className="text-[11px] text-slate-400 font-mono space-y-1">
          <p>• ID: {selectedSnap.id}</p>
          <p>• Active Models: {selectedSnap.selectedModels.join(", ")}</p>
          <p>• Prompts Logged: {selectedSnap.promptCount}</p>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-4 border-t border-slate-800 flex justify-end">
        <button
          onClick={onClose}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-xs"
        >
          Close Drawer
        </button>
      </div>

    </div>
  );
}
