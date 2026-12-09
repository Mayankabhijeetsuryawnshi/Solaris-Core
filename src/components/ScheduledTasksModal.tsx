/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Calendar, Clock, Plus, Play, Trash2, CheckCircle2, Bell, X } from "lucide-react";
import { ScheduledTask } from "../types";

interface ScheduledTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerTaskNow: (task: ScheduledTask) => void;
}

export default function ScheduledTasksModal({
  isOpen,
  onClose,
  onTriggerTaskNow
}: ScheduledTasksModalProps) {
  const [tasks, setTasks] = useState<ScheduledTask[]>([]);

  const [newTitle, setNewTitle] = useState("");
  const [newPrompt, setNewPrompt] = useState("");

  if (!isOpen) return null;

  const handleAddTask = () => {
    if (!newTitle.trim() || !newPrompt.trim()) return;
    setTasks(prev => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        title: newTitle.trim(),
        prompt: newPrompt.trim(),
        cronOrTime: "Daily at 08:00 AM",
        targetModelId: "qwen-2-5-72b",
        enabled: true,
        nextRun: "Tomorrow, 8:00 AM"
      }
    ]);
    setNewTitle("");
    setNewPrompt("");
  };

  const handleToggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t));
  };

  const handleRemoveTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl relative text-slate-100">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-sky-500/10 border border-sky-500/30 rounded-xl text-sky-400">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Scheduled Tasks & Habit Reminders</h3>
              <p className="text-xs text-slate-400">Automate paper summaries, flashcard quizzes, and weekly code audits</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Task Form */}
        <div className="my-4 bg-slate-950 p-3.5 border border-slate-800 rounded-xl space-y-2">
          <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-sky-400" /> Create Scheduled Automation:
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder="Task Title (e.g. 'Daily DSP Flashcard Quiz')..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newPrompt}
              onChange={e => setNewPrompt(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAddTask()}
              placeholder="Prompt to execute automatically (e.g. 'Generate 3 Z-transform review questions')..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
            />
            <button
              onClick={handleAddTask}
              className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <Plus className="w-4 h-4" /> Schedule
            </button>
          </div>
        </div>

        {/* Task List */}
        <div className="flex-grow overflow-y-auto space-y-2.5 pr-1 mb-4 scrollbar-thin">
          {tasks.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
              No scheduled tasks created yet. Use the form above to add an automated reminder or task.
            </div>
          ) : (
            tasks.map(t => (
            <div key={t.id} className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between hover:border-slate-700 transition-colors">
              <div className="space-y-1 pr-3 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-slate-100">{t.title}</span>
                  <span className="px-1.5 py-0.5 rounded bg-sky-950 border border-sky-500/30 text-sky-300 font-mono text-[10px]">
                    {t.cronOrTime}
                  </span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-1">{t.prompt}</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-0.5">
                  <span>Target: <strong className="text-sky-400 font-mono">{t.targetModelId}</strong></span>
                  <span>Next: <strong className="text-slate-300">{t.nextRun}</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onTriggerTaskNow(t)}
                  className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" /> Run Now
                </button>

                <input
                  type="checkbox"
                  checked={t.enabled}
                  onChange={() => handleToggleTask(t.id)}
                  className="w-4 h-4 accent-sky-500 rounded cursor-pointer"
                />

                <button
                  onClick={() => handleRemoveTask(t.id)}
                  className="text-slate-500 hover:text-rose-400 p-1 rounded transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )))
        }</div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-xs"
          >
            Close Scheduler
          </button>
        </div>

      </div>
    </div>
  );
}
