// src/components/hallucination/VerificationPanel.tsx

import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, ExternalLink, ShieldCheck, FileText, Cpu, Calculator, Code } from 'lucide-react';
import { ConfidenceReport } from '../../lib/hallucination/types';

interface VerificationPanelProps {
  report: ConfidenceReport;
  onClose?: () => void;
  className?: string;
}

export const VerificationPanel: React.FC<VerificationPanelProps> = ({ report, onClose, className = '' }) => {
  return (
    <div className={`verification-panel bg-slate-900/95 backdrop-blur border border-slate-700/80 rounded-xl p-3.5 space-y-3 shadow-xl font-sans text-xs ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-cyan-500/10 border border-cyan-500/30">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              Solaris Hallucination Guard v1.0
            </h3>
            <p className="text-[10px] text-slate-400">
              Verified {report.claimScores.length} claim(s) across datasheets, AST, & CAS engines
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
            report.riskLevel === 'low' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
            report.riskLevel === 'medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
            report.riskLevel === 'high' ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' :
            'bg-red-500/10 text-red-400 border-red-500/30'
          }`}>
            Score: {(report.overallScore * 100).toFixed(0)}%
          </span>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white px-1.5 py-0.5 rounded text-xs bg-slate-800 hover:bg-slate-700"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Summary Message */}
      <div className={`p-2.5 rounded-lg border text-xs font-medium ${
        report.actionRequired === 'block' ? 'bg-red-500/10 border-red-500/30 text-red-300' :
        report.actionRequired === 'warn' ? 'bg-orange-500/10 border-orange-500/30 text-orange-300' :
        report.actionRequired === 'flag' ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' :
        'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
      }`}>
        {report.summary}
      </div>

      {/* Individual Claims Breakdown */}
      <div className="space-y-2 max-h-80 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-700">
        {report.claimScores.length === 0 ? (
          <p className="text-slate-400 text-[11px] italic text-center py-2">
            No verifiable claims detected in this response.
          </p>
        ) : (
          report.claimScores.map((score, i) => (
            <div
              key={i}
              className={`claim-item p-2.5 rounded-lg border space-y-1.5 transition-colors ${
                score.risk === 'high' ? 'bg-red-950/20 border-red-500/30' :
                score.risk === 'medium' ? 'bg-amber-950/20 border-amber-500/30' :
                'bg-slate-950/50 border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 min-w-0">
                  {score.verification.status === 'contradicted' ? (
                    <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                  ) : score.verification.status === 'unverifiable' ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  )}

                  <div className="space-y-0.5 min-w-0">
                    <p className="text-slate-200 text-xs font-mono break-words leading-relaxed">
                      "{score.claim.text}"
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span className="capitalize font-semibold text-cyan-400 flex items-center gap-1">
                        {score.claim.type === 'specification' && <Cpu className="w-3 h-3" />}
                        {score.claim.type === 'code' && <Code className="w-3 h-3" />}
                        {score.claim.type === 'math' && <Calculator className="w-3 h-3" />}
                        {score.claim.type === 'citation' && <FileText className="w-3 h-3" />}
                        {score.claim.type}
                      </span>
                      <span>•</span>
                      <span className="capitalize text-slate-400">{score.claim.category}</span>
                    </div>
                  </div>
                </div>

                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold shrink-0 border ${
                  score.confidence > 0.85 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                  score.confidence > 0.6 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                  'bg-red-500/10 text-red-400 border-red-500/20'
                }`}>
                  {(score.confidence * 100).toFixed(0)}%
                </span>
              </div>

              {/* Correction details if contradicted */}
              {score.verification.status === 'contradicted' && (
                <div className="mt-1.5 p-2 bg-red-950/40 border border-red-500/30 rounded text-[11px] text-red-300 space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <span>⚡ Fact Correction:</span>
                  </p>
                  <p className="text-slate-300">{score.verification.correction}</p>
                  {score.verification.source && (
                    <div className="pt-1 flex items-center gap-1 text-[10px] text-cyan-400">
                      <span>Source: {score.verification.source.title}</span>
                      {score.verification.source.url && (
                        <a href={score.verification.source.url} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-0.5">
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Verified Source */}
              {score.verification.status === 'verified' && score.verification.source && (
                <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span>✓ Verified via {score.verification.source.title}</span>
                </p>
              )}

              {/* Unverifiable warning */}
              {score.verification.status === 'unverifiable' && (
                <p className="text-[10px] text-amber-400">
                  ⚡ Could not locate exact datasheet record — double-check before fabrication.
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Blocked Alert */}
      {report.actionRequired === 'block' && (
        <div className="p-2.5 bg-red-950/50 border border-red-500/40 rounded-lg text-red-200 text-xs font-medium space-y-1">
          <p className="font-bold flex items-center gap-1 text-red-400">
            ⚠️ Response Blocked by Solaris Hallucination Guard
          </p>
          <p className="text-[11px] text-slate-300">
            Critical factual error or hallucinated register/specification detected. The guard prevented unverified information from propagating into your workspace.
          </p>
        </div>
      )}
    </div>
  );
};
