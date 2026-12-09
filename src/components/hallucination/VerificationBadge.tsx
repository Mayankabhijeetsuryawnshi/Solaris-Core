// src/components/hallucination/VerificationBadge.tsx

import React from 'react';
import { CheckCircle, AlertTriangle, AlertOctagon, XCircle, ChevronDown, ShieldCheck } from 'lucide-react';
import { ConfidenceReport } from '../../lib/hallucination/types';

interface VerificationBadgeProps {
  report: ConfidenceReport;
  isExpanded?: boolean;
  onExpand: () => void;
  className?: string;
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  report,
  isExpanded = false,
  onExpand,
  className = ''
}) => {
  const colors = {
    low: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20',
    medium: 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20',
    high: 'bg-orange-500/10 text-orange-400 border-orange-500/30 hover:bg-orange-500/20',
    critical: 'bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20'
  };

  const icons = {
    low: <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
    medium: <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
    high: <AlertOctagon className="w-3.5 h-3.5 text-orange-400 shrink-0" />,
    critical: <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
  };

  const statusLabel = {
    low: 'Verified (Guard Pass)',
    medium: 'Check Details',
    high: 'Verify Claims',
    critical: 'Factual Errors Found'
  };

  return (
    <button
      onClick={onExpand}
      className={`verification-badge transition-all flex items-center justify-between gap-2 border rounded-lg px-2.5 py-1 text-xs cursor-pointer select-none font-sans ${colors[report.riskLevel]} ${className}`}
      title="Click to toggle Solaris Hallucination Guard audit report"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        {icons[report.riskLevel]}
        <span className="font-semibold truncate text-[11px]">
          {statusLabel[report.riskLevel]}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 ml-1">
        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-900/80 border border-slate-700/50 font-bold">
          {(report.overallScore * 100).toFixed(0)}%
        </span>
        <ChevronDown className={`w-3.5 h-3.5 opacity-70 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
      </div>
    </button>
  );
};
