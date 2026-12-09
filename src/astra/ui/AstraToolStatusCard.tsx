/**
 * ASTRA v2 — Tool Execution Status Card
 * 
 * Contextual status card rendered when Astra orchestrates Solaris sub-modules:
 * Code Engine, Image Generator, Video Engine, Memory Subsystem, or Consensus Swarm.
 */

import React, { useEffect, useState } from "react";
import {
  Terminal,
  Image as ImageIcon,
  Film,
  Bookmark,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { AstraToolExecutionState } from "../types";

interface AstraToolStatusCardProps {
  tool: AstraToolExecutionState;
  className?: string;
}

export const AstraToolStatusCard: React.FC<AstraToolStatusCardProps> = ({
  tool,
  className = "",
}) => {
  const [elapsed, setElapsed] = useState<number>(0);

  useEffect(() => {
    if (tool.status === "COMPLETED" || tool.status === "ERROR") {
      setElapsed(tool.elapsedMs || 0);
      return;
    }

    const interval = setInterval(() => {
      setElapsed(Date.now() - tool.startTime);
    }, 100);

    return () => clearInterval(interval);
  }, [tool.status, tool.startTime, tool.elapsedMs]);

  const getIcon = () => {
    switch (tool.agent) {
      case "Orion":
      case "Nexus":
        return <Terminal className="w-4 h-4 text-purple-400" />;
      case "Lyra":
        if (tool.moduleName.toLowerCase().includes("video")) {
          return <Film className="w-4 h-4 text-cyan-400" />;
        }
        return <ImageIcon className="w-4 h-4 text-emerald-400" />;
      case "Echo":
        return <Bookmark className="w-4 h-4 text-blue-400" />;
      case "Sol":
      case "Sage":
      default:
        return <Cpu className="w-4 h-4 text-amber-400" />;
    }
  };

  const getStatusBadge = () => {
    switch (tool.status) {
      case "COMPLETED":
        return (
          <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono">
            <CheckCircle2 className="w-3 h-3" /> COMPLETED ({(elapsed / 1000).toFixed(1)}s)
          </span>
        );
      case "ERROR":
        return (
          <span className="flex items-center gap-1 text-[10px] text-rose-400 font-mono">
            <AlertCircle className="w-3 h-3" /> FAILED
          </span>
        );
      case "RUNNING":
      case "STARTING":
      default:
        return (
          <span className="flex items-center gap-1.5 text-[10px] text-cyan-400 font-mono">
            <Loader2 className="w-3 h-3 animate-spin" /> {(elapsed / 1000).toFixed(1)}s
          </span>
        );
    }
  };

  return (
    <div
      id={`astra-tool-${tool.moduleName.toLowerCase().replace(/\s+/g, "-")}`}
      className={`my-3 p-3.5 rounded-xl border border-slate-800/90 bg-slate-900/60 backdrop-blur-md transition-all ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
            {getIcon()}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-200">ASTRA</span>
              <span className="text-slate-600">→</span>
              <span className="text-xs font-mono font-medium text-emerald-400">
                {tool.moduleName}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/50">
                {tool.agent}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">{tool.action}</p>
          </div>
        </div>

        <div>{getStatusBadge()}</div>
      </div>

      {tool.previewUrl && (
        <div className="mt-3 overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
          <img
            src={tool.previewUrl}
            alt="Generated artifact"
            className="w-full h-48 object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      )}
    </div>
  );
};
