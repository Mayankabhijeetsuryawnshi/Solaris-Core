/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Layers, Clock, Play, Download, Trash2, Plus, CheckCircle, Sparkles, X } from "lucide-react";
import { BatchTask } from "../types";

interface BatchProcessingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunBatchNow: (tasks: BatchTask[]) => void;
}

export default function BatchProcessingModal({ isOpen, onClose, onRunBatchNow }: BatchProcessingModalProps) {
  const [tasks, setTasks] = useState<BatchTask[]>([]);

  const [newPrompt, setNewPrompt] = useState("");

  if (!isOpen) return null;

  const handleAddTask = () => {
    if (!newPrompt.trim()) return;
    setTasks(prev => [
      ...prev,
      {
        id: `bt-${Date.now()}`,
        prompt: newPrompt.trim(),
        category: "GENERAL_QA",
        assignedModelId: "qwen-2-5-72b",
        status: "queued",
        scheduledTime: "02:00 AM (Off-Peak Rate)"
      }
    ]);
    setNewPrompt("");
  };

  const handleRemoveTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleDownloadBatchReport = () => {
    const reportText = JSON.stringify(tasks, null, 2);
    const blob = new Blob([reportText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `solaris_batch_queue_${Date.now()}.json`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl relative text-slate-100">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Batch Queue & Off-Peak Scheduler</h3>
              <p className="text-xs text-slate-400">Queue questions for bulk processing • Save 35–50% on API costs</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Box */}
        <div className="my-4 p-3 bg-indigo-950/40 border border-indigo-500/20 rounded-xl text-xs text-indigo-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Off-Peak Batch Window: <strong>02:00 AM – 06:00 AM UTC</strong> (50% token discount)</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px]">
            {tasks.length} Queued
          </span>
        </div>

        {/* Task Creator */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newPrompt}
            onChange={e => setNewPrompt(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAddTask()}
            placeholder="Add prompt to batch queue (e.g. 'Analyze KiCad DRC rules')..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={handleAddTask}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" /> Queue
          </button>
        </div>

        {/* Task List */}
        <div className="flex-grow overflow-y-auto space-y-2 pr-1 mb-4 scrollbar-thin">
          {tasks.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
              No tasks currently queued in batch. Type a prompt above to queue for batch execution.
            </div>
          ) : (
            tasks.map(task => (
            <div key={task.id} className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between hover:border-slate-700 transition-colors">
              <div className="space-y-1 pr-4">
                <p className="text-xs font-medium text-slate-200 line-clamp-1">{task.prompt}</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-400">
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">{task.category}</span>
                  <span className="text-indigo-400 font-medium">Node: {task.assignedModelId}</span>
                  <span className="text-slate-500">{task.scheduledTime}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {task.status}
                </span>
                <button
                  onClick={() => handleRemoveTask(task.id)}
                  className="text-slate-500 hover:text-rose-400 p-1 rounded transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )))
        }</div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <button
            onClick={handleDownloadBatchReport}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4" /> Export Queue JSON
          </button>
          
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-medium hover:bg-slate-700 transition-colors"
            >
              Close
            </button>
            <button
              onClick={() => {
                onRunBatchNow(tasks);
                onClose();
              }}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
            >
              <Play className="w-4 h-4 fill-current" /> Dispatch Immediate Batch
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
