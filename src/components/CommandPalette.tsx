import React, { useState, useEffect } from "react";
import { Search, Cpu, Terminal, Sparkles, Code2, Flame, Shield, X } from "lucide-react";
import { useWorkspaceStore } from "../store/workspaceStore";
import { useFleetStore } from "../store/fleetStore";
import { useToastStore } from "../store/toastStore";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<Props> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState("");
  const { isCodeModeActive, setIsCodeModeActive, physicsModeActive, setPhysicsModeActive, setLayoutMode } =
    useWorkspaceStore();
  const { setResponseMode } = useFleetStore();
  const { addToast } = useToastStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // parent toggle handle
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actions = [
    {
      id: "toggle-code",
      title: "Toggle Logic Synthesis Code Mode",
      icon: <Code2 className="w-4 h-4 text-emerald-400" />,
      perform: () => {
        setIsCodeModeActive(!isCodeModeActive);
        addToast({ type: "info", title: `Code Mode ${!isCodeModeActive ? "Enabled" : "Disabled"}` });
      },
    },
    {
      id: "toggle-physics",
      title: "Toggle 3D Celestial Physics Space",
      icon: <Sparkles className="w-4 h-4 text-sky-400" />,
      perform: () => {
        setPhysicsModeActive(!physicsModeActive);
        addToast({ type: "info", title: `3D Physics Space ${!physicsModeActive ? "Enabled" : "Disabled"}` });
      },
    },
    {
      id: "layout-grid",
      title: "Set Layout Mode: Grid Matrix",
      icon: <Cpu className="w-4 h-4 text-purple-400" />,
      perform: () => {
        setLayoutMode("grid");
        addToast({ type: "success", title: "Layout switched to Grid Matrix" });
      },
    },
    {
      id: "layout-vertical",
      title: "Set Layout Mode: Stream Feed",
      icon: <Terminal className="w-4 h-4 text-amber-400" />,
      perform: () => {
        setLayoutMode("vertical");
        addToast({ type: "success", title: "Layout switched to Vertical Feed" });
      },
    },
    {
      id: "response-history",
      title: "Toggle Response History View",
      icon: <Flame className="w-4 h-4 text-rose-400" />,
      perform: () => {
        setResponseMode("history");
        addToast({ type: "info", title: "Viewing turn-by-turn history" });
      },
    },
  ];

  const filtered = actions.filter((a) => a.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 px-4 animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or query... (e.g. Code, Physics, Grid)"
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none font-mono"
            autoFocus
          />
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2 max-h-80 overflow-y-auto divide-y divide-slate-800/40">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">No matching commands found.</div>
          ) : (
            filtered.map((action) => (
              <button
                key={action.id}
                onClick={() => {
                  action.perform();
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-800/60 transition-colors text-xs text-slate-200 group"
              >
                <div className="p-1.5 rounded-lg bg-slate-800 group-hover:bg-slate-700">{action.icon}</div>
                <span className="flex-1 font-medium">{action.title}</span>
                <span className="text-[10px] text-slate-500 font-mono">Execute</span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500 font-mono">
          <span>Navigate with Keyboard</span>
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3 text-emerald-400" /> SOC2 Verified
          </span>
        </div>
      </div>
    </div>
  );
};
