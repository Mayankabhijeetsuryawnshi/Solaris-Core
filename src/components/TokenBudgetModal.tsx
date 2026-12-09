/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AlertTriangle, DollarSign, Cpu, CheckCircle2, X } from "lucide-react";

interface TokenBudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  promptText: string;
  estimatedTokens: number;
  estimatedCostUSD: number;
  modelCount: number;
}

export default function TokenBudgetModal({
  isOpen,
  onClose,
  onConfirm,
  promptText,
  estimatedTokens,
  estimatedCostUSD,
  modelCount
}: TokenBudgetModalProps) {
  if (!isOpen) return null;

  const totalCost = (estimatedCostUSD * modelCount).toFixed(4);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl relative text-slate-100">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 text-amber-400 mb-4">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">Token Budget Safety Guard</h3>
            <p className="text-xs text-amber-300/80">Large prompt payload detected</p>
          </div>
        </div>

        <p className="text-xs text-slate-300 mb-4 leading-relaxed">
          Your input contains a substantial payload or file attachment. To protect against accidental API overspending or runaway loops, please review the projected usage details below:
        </p>

        <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-3 text-xs mb-5">
          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-slate-400 flex items-center gap-1.5"><Cpu className="w-4 h-4 text-indigo-400"/> Estimated Prompt Tokens:</span>
            <span className="font-mono font-bold text-indigo-300">{estimatedTokens.toLocaleString()} tokens</span>
          </div>

          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-slate-400 flex items-center gap-1.5"><Cpu className="w-4 h-4 text-emerald-400"/> Active Multi-Model Nodes:</span>
            <span className="font-mono font-bold text-emerald-300">{modelCount} Swarm Models</span>
          </div>

          <div className="flex justify-between items-center pt-1">
            <span className="text-slate-200 font-semibold flex items-center gap-1.5"><DollarSign className="w-4 h-4 text-emerald-400"/> Estimated Total API Spend:</span>
            <span className="font-mono font-extrabold text-emerald-400 text-sm">${totalCost} USD</span>
          </div>
        </div>

        <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl text-[11px] text-indigo-200/90 mb-6 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
          <span>
            <strong>Smart Router Active:</strong> Using DeepSeek V3 & Qwen 2.5 open weights instead of Claude Opus reduces this job cost by <strong>~82%</strong>.
          </span>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition-colors"
          >
            Cancel / Edit Prompt
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all shadow-lg shadow-amber-500/20"
          >
            Approve & Dispatch
          </button>
        </div>
      </div>
    </div>
  );
}
