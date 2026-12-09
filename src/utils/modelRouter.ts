/**
 * Solaris Core - Intelligent Model Router (AI-Layer Upgrade)
 * 
 * Configures model routing according to Solaris v2 specifications:
 * - PRIMARY GENERAL / REASONING: `qwen/qwen3-next-80b-a3b-instruct` (Qwen3-Next)
 * - CODING MODEL: `qwen/qwen3-coder-480b-a35b-instruct` (Qwen3-Coder)
 * - FAST GENERAL / FALLBACK: `minimaxai/minimax-m3` (MiniMax-M3)
 * - MULTIMODAL / VOICE: `nemotron-3-nano-omni-30b-a3b-reasoning` (Nemotron Omni)
 */

export type QueryCategory = 
  | "GENERAL_CHAT"
  | "REASONING"
  | "PLANNING"
  | "RESEARCH"
  | "CODE"
  | "DEBUG"
  | "REFACTOR"
  | "REPOSITORY_ANALYSIS"
  | "FAST_CHAT"
  | "SIMPLE_TASK"
  // Legacy category mappings for backwards compatibility
  | "code"
  | "math_logic"
  | "creative_narrative"
  | "deep_reasoning"
  | "general_qa";

export interface ModelRoutingDecision {
  category: QueryCategory;
  confidence: number;
  primaryModelId: string;
  fallbackModelIds: string[];
  recommendedModelIds: string[];
  reasoning: string;
}

export const SOLARIS_MODELS = {
  QWEN3_NEXT: "qwen/qwen3-next-80b-a3b-instruct",
  QWEN3_CODER: "qwen/qwen3-coder-480b-a35b-instruct",
  MINIMAX_M3: "minimaxai/minimax-m3",
  NEMOTRON_OMNI: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
  COSMOS_VIDEO: "nvidia/cosmos3-nano",
  QWEN_IMAGE: "qwen/qwen-image"
} as const;

export const CATEGORY_MODEL_MAP: Record<string, string[]> = {
  // Upgraded routing rules
  GENERAL_CHAT: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3, "qwen-3-6-27b"],
  REASONING: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3, "deepseek-v4-pro"],
  PLANNING: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3, "glm-5-2"],
  RESEARCH: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3, "hunter-alpha"],
  
  CODE: [SOLARIS_MODELS.QWEN3_CODER, SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
  DEBUG: [SOLARIS_MODELS.QWEN3_CODER, SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
  REFACTOR: [SOLARIS_MODELS.QWEN3_CODER, SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
  REPOSITORY_ANALYSIS: [SOLARIS_MODELS.QWEN3_CODER, SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
  
  FAST_CHAT: [SOLARIS_MODELS.MINIMAX_M3, SOLARIS_MODELS.QWEN3_NEXT],
  SIMPLE_TASK: [SOLARIS_MODELS.MINIMAX_M3, SOLARIS_MODELS.QWEN3_NEXT],

  // Legacy mappings preserved for compatibility
  code: [SOLARIS_MODELS.QWEN3_CODER, SOLARIS_MODELS.QWEN3_NEXT, "kimi-k2-7", "deepseek-v4-pro"],
  math_logic: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3, "deepseek-v4-pro", "nemotron-3-super"],
  creative_narrative: [SOLARIS_MODELS.QWEN3_NEXT, "qwen-2-5-72b", "phi-4-mini", "gemma-4-26b"],
  deep_reasoning: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3, "glm-5-2", "deepseek-v4-pro"],
  general_qa: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3, "qwen-2-5-72b", "mistral-small-4"]
};

export const classifyAndRouteQuery = (prompt: string): ModelRoutingDecision => {
  if (!prompt || prompt.trim().length === 0) {
    return {
      category: "GENERAL_CHAT",
      confidence: 0.5,
      primaryModelId: SOLARIS_MODELS.QWEN3_NEXT,
      fallbackModelIds: [SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.GENERAL_CHAT,
      reasoning: "Default route assigned to primary general model (Qwen3-Next).",
    };
  }

  const p = prompt.toLowerCase().trim();

  // Debug / Bug detection
  const isDebug = p.includes("debug") || p.includes("fix this") || p.includes("bug") || p.includes("error") || p.includes("stack trace");
  
  // Refactor detection
  const isRefactor = p.includes("refactor") || p.includes("clean up") || p.includes("optimize function") || p.includes("modernize");

  // Repository & Architecture analysis
  const isRepoAnalysis = p.includes("repo") || p.includes("repository") || p.includes("architecture analysis") || p.includes("directory structure");

  // Code keywords
  const codeKeywords = [
    "code", "function", "typescript", "javascript", "python", "html", "css", "sql",
    "api", "endpoint", "class", "async", "await", "import", "docker", "git", "react",
    "vite", "component", "algorithm", "verilog", "c++", "c#", "rust", "golang", "syntax"
  ];
  const codeMatches = codeKeywords.filter((k) => p.includes(k)).length;

  // Reasoning & Planning
  const isPlanning = /\bplan(?:ning)?\b/.test(p) || p.includes("roadmap") || p.includes("milestone") || p.includes("strategy");
  const isResearch = p.includes("research") || p.includes("literature") || p.includes("paper") || p.includes("survey");
  const isReasoning = /\b(math|equation|derivative|integral|pde)\b/.test(p) || p.includes("prove") || p.includes("theorem") || p.includes("analyze") || p.includes("tradeoff") || p.includes("compare");

  // Fast / Simple query detection
  const isShortSimple = p.length < 45 && !codeMatches && !isReasoning && !p.includes("explain");

  if (isDebug) {
    return {
      category: "DEBUG",
      confidence: 0.95,
      primaryModelId: SOLARIS_MODELS.QWEN3_CODER,
      fallbackModelIds: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.DEBUG,
      reasoning: "Query classified as debugging task -> Routed to Qwen3-Coder.",
    };
  }

  if (isRefactor) {
    return {
      category: "REFACTOR",
      confidence: 0.92,
      primaryModelId: SOLARIS_MODELS.QWEN3_CODER,
      fallbackModelIds: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.REFACTOR,
      reasoning: "Query classified as code refactoring -> Routed to Qwen3-Coder.",
    };
  }

  if (isRepoAnalysis) {
    return {
      category: "REPOSITORY_ANALYSIS",
      confidence: 0.9,
      primaryModelId: SOLARIS_MODELS.QWEN3_CODER,
      fallbackModelIds: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.REPOSITORY_ANALYSIS,
      reasoning: "Query classified as repository/architecture analysis -> Routed to Qwen3-Coder.",
    };
  }

  if (codeMatches > 0 || p.includes("```")) {
    return {
      category: "CODE",
      confidence: 0.94,
      primaryModelId: SOLARIS_MODELS.QWEN3_CODER,
      fallbackModelIds: [SOLARIS_MODELS.QWEN3_NEXT, SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.CODE,
      reasoning: "Query classified as code generation/programming -> Routed to Qwen3-Coder.",
    };
  }

  if (isPlanning) {
    return {
      category: "PLANNING",
      confidence: 0.9,
      primaryModelId: SOLARIS_MODELS.QWEN3_NEXT,
      fallbackModelIds: [SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.PLANNING,
      reasoning: "Query classified as planning/strategy -> Routed to Qwen3-Next.",
    };
  }

  if (isResearch) {
    return {
      category: "RESEARCH",
      confidence: 0.91,
      primaryModelId: SOLARIS_MODELS.QWEN3_NEXT,
      fallbackModelIds: [SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.RESEARCH,
      reasoning: "Query classified as deep research -> Routed to Qwen3-Next.",
    };
  }

  if (isReasoning) {
    return {
      category: "REASONING",
      confidence: 0.92,
      primaryModelId: SOLARIS_MODELS.QWEN3_NEXT,
      fallbackModelIds: [SOLARIS_MODELS.MINIMAX_M3],
      recommendedModelIds: CATEGORY_MODEL_MAP.REASONING,
      reasoning: "Query classified as analytical reasoning -> Routed to Qwen3-Next.",
    };
  }

  if (isShortSimple) {
    return {
      category: "FAST_CHAT",
      confidence: 0.85,
      primaryModelId: SOLARIS_MODELS.MINIMAX_M3,
      fallbackModelIds: [SOLARIS_MODELS.QWEN3_NEXT],
      recommendedModelIds: CATEGORY_MODEL_MAP.FAST_CHAT,
      reasoning: "Short lightweight interaction -> Routed to low-latency MiniMax-M3.",
    };
  }

  return {
    category: "GENERAL_CHAT",
    confidence: 0.88,
    primaryModelId: SOLARIS_MODELS.QWEN3_NEXT,
    fallbackModelIds: [SOLARIS_MODELS.MINIMAX_M3],
    recommendedModelIds: CATEGORY_MODEL_MAP.GENERAL_CHAT,
    reasoning: "General reasoning and conversation -> Routed to Qwen3-Next.",
  };
};

export const routePrompt = classifyAndRouteQuery;
