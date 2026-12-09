import { useState, useEffect, lazy, Suspense } from "react";
const LandingPage = lazy(() => import("./components/LandingPage"));
const Workspace = lazy(() => import("./components/Workspace"));
import InkCanvas, {MonochromeContext} from "./components/InkCanvas";
import {selectMode, stored} from "./utils/workDocuments.mjs";
import "./workspaceModes.css";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ToastContainer } from "./components/ToastContainer";
import { CommandPalette } from "./components/CommandPalette";
import { ModelInfo } from "./types";

const defaultModels: ModelInfo[] = [
  {
    id: "glm-5-2",
    name: "GLM-5.2",
    provider: "Z.ai (Zhipu)",
    role: "Lead Architect / RTL Design",
    tier: "S-Tier",
    contextWindow: "1M",
    license: "MIT",
    bgColor: "bg-amber-500",
    textColor: "text-amber-200",
    accentColor: "from-amber-500 to-yellow-600",
    glowColor: "rgba(245, 158, 11, 0.4)",
    strengths: ["Lead Architect", "RTL/Verilog Design", "SWE-Bench Pro 62.1%", "Long Horizon"],
    description: "Top open-weight reasoning + coding combined with 1M context, leading benchmarks on SWE-Bench Pro (62.1%)."
  },
  {
    id: "kimi-k2-7",
    name: "Kimi K2.7 Code",
    provider: "Moonshot AI",
    role: "Code Agent / Debug Specialist",
    tier: "S-Tier",
    contextWindow: "256K",
    license: "Modified MIT",
    bgColor: "bg-cyan-500",
    textColor: "text-cyan-200",
    accentColor: "from-cyan-500 to-teal-600",
    glowColor: "rgba(6, 182, 212, 0.4)",
    strengths: ["Multi-file Repos", "Iterative Debugging", "Tool Calling", "1T MoE / 32B Active"],
    description: "The best open-source coding agent with 1T MoE (32B active) for multi-file repo changes and tool calling."
  },
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "DeepSeek AI",
    role: "Math / Algorithm / Structured Data",
    tier: "S-Tier",
    contextWindow: "1M",
    license: "MIT",
    bgColor: "bg-blue-500",
    textColor: "text-blue-200",
    accentColor: "from-blue-500 to-sky-600",
    glowColor: "rgba(59, 130, 246, 0.4)",
    strengths: ["Mathematical Reasoning", "80.6% SWE-bench", "Compressed Sparse Attn", "Algorithms"],
    description: "1.6T/49B MoE model with Compressed Sparse Attention, leading in math, code generation, and structured data extraction."
  },
  {
    id: "qwen-2-5-72b",
    name: "Qwen 2.5-72B",
    provider: "Alibaba Cloud",
    role: "Fallback / Reliable Workhorse",
    tier: "S-Tier",
    contextWindow: "128K",
    license: "Apache 2.0",
    bgColor: "bg-emerald-500",
    textColor: "text-emerald-200",
    accentColor: "from-emerald-500 to-teal-500",
    glowColor: "rgba(16, 185, 129, 0.4)",
    strengths: ["High-Speed QA", "System Specs", "Versatile QA", "Apache 2.0"],
    description: "Alibaba's top open-weights 72B workhorse, delivering fast responses, high accuracy, and reliable instruction following."
  },
  {
    id: "phi-4-mini",
    name: "Phi-4 Mini 3.8B",
    provider: "Microsoft",
    role: "Edge / Phone / Fast Prototyping",
    tier: "S-Tier",
    contextWindow: "128K",
    license: "MIT",
    bgColor: "bg-orange-500",
    textColor: "text-orange-200",
    accentColor: "from-orange-500 to-amber-600",
    glowColor: "rgba(249, 115, 22, 0.4)",
    strengths: ["On-Device Edge", "Low Latency", "Embedded Verification", "128K Context"],
    description: "Microsoft's lightweight open-weights 3.8B model for rapid edge evaluation, low-power processing, and embedded verification."
  },
  {
    id: "qwen-3-6-27b",
    name: "Qwen 3.6-27B",
    provider: "Alibaba Cloud",
    role: "Local Workhorse / Multilingual",
    tier: "A-Tier",
    contextWindow: "262K",
    license: "Apache 2.0",
    bgColor: "bg-teal-500",
    textColor: "text-teal-200",
    accentColor: "from-teal-500 to-emerald-600",
    glowColor: "rgba(20, 184, 166, 0.4)",
    strengths: ["35+ Languages", "Tool Calling", "Local Self-Hosting", "Quality/Resource Ratio"],
    description: "The ultimate self-hostable workhorse with 700M+ downloads, fluent in 35+ languages and tool calling."
  },
  {
    id: "minimax-m3",
    name: "MiniMax M3",
    provider: "MiniMax",
    role: "Multimodal / Document Analysis",
    tier: "A-Tier",
    contextWindow: "1M",
    license: "Custom",
    bgColor: "bg-purple-500",
    textColor: "text-purple-200",
    accentColor: "from-purple-500 to-pink-600",
    glowColor: "rgba(168, 85, 247, 0.4)",
    strengths: ["Native Multimodal", "59% SWE-bench Pro", "PDF + Code Analysis", "1M Context"],
    description: "Top open-weight score multimodal powerhouse, seamlessly analyzing PDFs, schematics, screenshots, and code."
  },
  {
    id: "mimo-v2-5-pro",
    name: "MiMo-V2.5-Pro",
    provider: "Xiaomi",
    role: "Long-Horizon Agent / Edge-to-Cloud",
    tier: "A-Tier",
    contextWindow: "128K",
    license: "MIT",
    bgColor: "bg-rose-500",
    textColor: "text-rose-200",
    accentColor: "from-rose-500 to-red-600",
    glowColor: "rgba(244, 63, 94, 0.4)",
    strengths: ["1.02T MoE (42B active)", "7x KV Cache Reduction", "Sliding Window Attn", "Edge-to-Cloud"],
    description: "Xiaomi's surprise entry with 6:1 sliding window attention for massive KV cache reduction and agentic reasoning."
  },
  {
    id: "mistral-small-4",
    name: "Mistral Small 4",
    provider: "Mistral AI",
    role: "European / Enterprise / Cost-Efficient",
    tier: "A-Tier",
    contextWindow: "256K",
    license: "Apache 2.0",
    bgColor: "bg-violet-500",
    textColor: "text-violet-200",
    accentColor: "from-violet-500 to-indigo-600",
    glowColor: "rgba(139, 92, 246, 0.4)",
    strengths: ["24B Params", "EU AI Act Compliant", "Single A100 Fit", "Apache 2.0"],
    description: "Sovereign European AI enterprise workhorse, fitting on a single A100 GPU for high-efficiency private deployment."
  },
  {
    id: "gemma-4-26b",
    name: "Gemma 4-26B",
    provider: "Google AI Studio",
    role: "Local Prototyping / Laptop",
    tier: "A-Tier",
    contextWindow: "128K",
    license: "Apache 2.0",
    bgColor: "bg-sky-500",
    textColor: "text-sky-200",
    accentColor: "from-sky-500 to-blue-600",
    glowColor: "rgba(14, 165, 233, 0.4)",
    strengths: ["85 tokens/sec", "140+ Languages", "Laptop Consumer GPU", "GPT-4 Level"],
    description: "Google's hidden gem, delivering 85 t/s on consumer GPUs with GPT-4 level quality across 140+ languages."
  },
  {
    id: "llama-4-scout",
    name: "Llama 4 Scout",
    provider: "Meta / Together AI",
    role: "Whole-Codebase / 10M Context",
    tier: "A-Tier",
    contextWindow: "10M",
    license: "Llama 4 License",
    bgColor: "bg-indigo-500",
    textColor: "text-indigo-200",
    accentColor: "from-indigo-500 to-purple-600",
    glowColor: "rgba(99, 102, 241, 0.4)",
    strengths: ["10M Tokens", "Whole Repo Analysis", "Native Multimodal", "Visual Reasoning"],
    description: "Meta's mega-context model featuring an unprecedented 10M token context window for full repository ingestion."
  },
  {
    id: "nemotron-3-super",
    name: "Nemotron 3 Super",
    provider: "NVIDIA",
    role: "Auditable / RAG / Enterprise",
    tier: "A-Tier",
    contextWindow: "1M",
    license: "NVIDIA Open Model",
    bgColor: "bg-lime-500",
    textColor: "text-lime-200",
    accentColor: "from-lime-500 to-emerald-600",
    glowColor: "rgba(132, 204, 22, 0.4)",
    strengths: ["120B/12B MoE", "Fully Auditable Weights", "Enterprise RAG", "Reproducible"],
    description: "NVIDIA's fully auditable model with published datasets and recipes for regulated enterprise RAG pipelines."
  },
  {
    id: "qwen3-coder-next",
    name: "Qwen3-Coder-Next",
    provider: "Alibaba Cloud",
    role: "Lightweight Coding / Fast Iteration",
    tier: "B-Tier",
    contextWindow: "128K",
    license: "Apache 2.0",
    bgColor: "bg-fuchsia-500",
    textColor: "text-fuchsia-200",
    accentColor: "from-fuchsia-500 to-pink-600",
    glowColor: "rgba(217, 70, 239, 0.4)",
    strengths: ["80B MoE (3B active)", "Cline/Claude Code Compat", "Fast Iteration", "Single GPU"],
    description: "Lightweight coding specialist with 3B active parameters per token, exceeding larger models at code per size."
  },
  {
    id: "hunter-alpha",
    name: "Hunter Alpha",
    provider: "Taskade / Genesis",
    role: "Multi-Agent Swarm Orchestrator",
    tier: "B-Tier",
    contextWindow: "500K",
    license: "Custom",
    bgColor: "bg-red-500",
    textColor: "text-red-200",
    accentColor: "from-red-500 to-rose-600",
    glowColor: "rgba(239, 68, 68, 0.4)",
    strengths: ["100 Sub-Agent Swarms", "Multi-Step Workflow", "Complex Pipelines", "Swarm Coordinator"],
    description: "Specialized multi-agent orchestrator capable of managing 100 sub-agent swarms for multi-step engineering pipelines."
  }
];

// Hosted chat exposes only the model cards mapped by the Pages Function.
const unsupportedHostedModels = new Set(["qwen-2-5-72b", "phi-4-mini", "mimo-v2-5-pro", "mistral-small-4", "hunter-alpha"]);
const activeModels = location.hostname === "solaris-core.pages.dev" || location.hostname.endsWith(".solaris-core.pages.dev")
  ? defaultModels.filter(model => !unsupportedHostedModels.has(model.id))
  : defaultModels;

export default function App() {
  const [mode, setMode] = useState(() => selectMode(stored("solaris.workspaceMode")));
  function changeMode(next: "galaxy" | "monochrome") {
    setMode(next);
    setIsCommandPaletteOpen(false);
    try { localStorage.setItem("solaris.workspaceMode", next); } catch {}
  }
  const [isLaunched, setIsLaunched] = useState<boolean>(() => {
    try {
      return localStorage.getItem("mas_is_launched") === "true";
    } catch (e) {
      return false;
    }
  });

  const [isCodeModeActive, setIsCodeModeActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem("mas_code_mode_active") === "true";
    } catch (e) {
      return false;
    }
  });

  const [physicsModeActive, setPhysicsModeActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem("mas_physics_mode_active") === "true";
    } catch (e) {
      return false;
    }
  });

  const [userPasscode, setUserPasscode] = useState<string>(() => {
    try {
      return localStorage.getItem("mas_user_passcode") || "";
    } catch (e) {
      return "";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("mas_is_launched", String(isLaunched));
    } catch (e) {}
  }, [isLaunched]);

  useEffect(() => {
    try {
      localStorage.setItem("mas_code_mode_active", String(isCodeModeActive));
    } catch (e) {}
  }, [isCodeModeActive]);

  useEffect(() => {
    try {
      localStorage.setItem("mas_physics_mode_active", String(physicsModeActive));
    } catch (e) {}
  }, [physicsModeActive]);

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return (localStorage.getItem("solaris_theme") as "dark" | "light") || "dark";
    } catch (e) {
      return "dark";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("solaris_theme", theme);
    } catch (e) {}
  }, [theme]);

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode]);

  const [monoTheme, setMonoTheme] = useState<"light" | "dark">(() =>
    stored("solaris.monochromeTheme") === "dark" ? "dark" : "light"
  );
  useEffect(() => {
    try { localStorage.setItem("solaris.monochromeTheme", monoTheme); } catch {}
  }, [monoTheme]);
  const activeTheme = mode === "monochrome" ? monoTheme : theme;
  const setActiveTheme = mode === "monochrome" ? setMonoTheme : setTheme;

  const accent = physicsModeActive ? "simulation" : isCodeModeActive ? "code" : "consensus";
  const trailColor = {consensus: "#009b73", code: "#9244ed", simulation: "#008cb8"}[accent];

  return (
    <ErrorBoundary fallbackTitle="Solaris Workspace Application Engine">
      <div 
        id="solaris-root-wrapper" data-mode-accent={accent} 
        className={`w-full h-full min-h-screen transition-colors duration-300 ${
          activeTheme === "light" ? "bg-slate-50 text-slate-900" : "bg-[#040815] text-slate-100"
        }`}
      >
        <nav className={mode === "monochrome" && monoTheme === "light" ? "mode-bar work" : "mode-bar"} aria-label="Workspace mode">
          <span>Solaris</span>{mode === "monochrome" && <button type="button" aria-pressed={monoTheme === "dark"} onClick={() => setMonoTheme(monoTheme === "dark" ? "light" : "dark")}>Dark mode</button>}<div role="group" aria-label="Choose workspace">
            {(["galaxy","monochrome"] as const).map(option =>
              <button key={option} aria-pressed={mode === option} onClick={() => changeMode(option)}>
                {option === "galaxy" ? "Galaxy" : "Monochrome"}
              </button>)}
          </div>
        </nav>
        <InkCanvas monochrome={mode === "monochrome"} trailColor={trailColor} />
        <MonochromeContext.Provider value={mode === "monochrome"}>
        <div className={mode === "monochrome" ? `mode-surface mono ${monoTheme === "dark" ? "mono-dark" : ""}` : "mode-surface"}>
        <Suspense fallback={<p role="status" className="p-6">Opening Galaxy…</p>}>
        {!isLaunched ? (
          <LandingPage
            onLaunch={() => setIsLaunched(true)}
            models={activeModels}
            isCodeModeActive={isCodeModeActive}
            setIsCodeModeActive={(val) => {
              setIsCodeModeActive(val);
              if (val) setPhysicsModeActive(false);
            }}
            physicsModeActive={physicsModeActive}
            setPhysicsModeActive={(val) => {
              setPhysicsModeActive(val);
              if (val) setIsCodeModeActive(false);
            }}
            userPasscode={userPasscode}
            setUserPasscode={setUserPasscode}
            theme={activeTheme}
            setTheme={setActiveTheme}
          />
        ) : (
          <Workspace
            onBack={() => setIsLaunched(false)}
            models={activeModels}
            isCodeModeActive={isCodeModeActive}
            setIsCodeModeActive={setIsCodeModeActive}
            physicsModeActive={physicsModeActive}
            setPhysicsModeActive={setPhysicsModeActive}
            userPasscode={userPasscode}
            setUserPasscode={setUserPasscode}
            theme={activeTheme}
            setTheme={setActiveTheme}
          />
        )}
        <CommandPalette isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} />
        <ToastContainer />
        </Suspense></div>
        </MonochromeContext.Provider>
      </div>
    </ErrorBoundary>
  );
}
