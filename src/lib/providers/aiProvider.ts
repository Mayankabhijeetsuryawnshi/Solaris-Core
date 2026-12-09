/**
 * Solaris v2 - AI Provider Layer & Abstractions
 * 
 * Provides unified interface for NVIDIA Integrate API (Qwen3-Next, Qwen3-Coder, MiniMax-M3, Nemotron),
 * with resilient streaming, retry policies, rate limiting, and fallback cascades.
 */

export type ModelArchetype = 
  | "QWEN3_NEXT" 
  | "QWEN3_CODER" 
  | "MINIMAX_M3" 
  | "NEMOTRON_OMNI";

export type TaskCategory = 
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
  | "VOICE_INTELLIGENCE";

export interface AIProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
  image?: {
    data: string;
    mimeType: string;
  };
}

export interface GenerateOptions {
  model?: string;
  archetype?: ModelArchetype;
  taskCategory?: TaskCategory;
  messages: AIMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  systemPrompt?: string;
}

export interface GenerationResult {
  text: string;
  modelUsed: string;
  provider: string;
  finishReason?: string;
  latencyMs: number;
  fallbackUsed?: boolean;
}

export interface AIClassificationResult {
  taskCategory: TaskCategory;
  recommendedArchetype: ModelArchetype;
  recommendedModel: string;
  confidence: number;
  reasoning: string;
}

export interface AIProvider {
  name: string;
  generate(options: GenerateOptions): Promise<GenerationResult>;
  stream(options: GenerateOptions, onChunk: (text: string) => void): Promise<GenerationResult>;
  classify(prompt: string): Promise<AIClassificationResult>;
}

// Canonical model IDs for NVIDIA API
export const NVIDIA_MODELS = {
  PRIMARY_REASONING: "qwen/qwen3-next-80b-a3b-instruct",
  CODING: "qwen/qwen3-coder-480b-a35b-instruct",
  FAST_GENERAL: "minimaxai/minimax-m3",
  VOICE_INTELLIGENCE: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
  IMAGE_GEN: "qwen/qwen-image",
  IMAGE_EDIT: "qwen/qwen-image-edit",
  VIDEO_GEN: "nvidia/cosmos3-nano"
} as const;

// Task to Model routing map
export const TASK_ROUTING_TABLE: Record<TaskCategory, { archetype: ModelArchetype; modelId: string }> = {
  GENERAL_CHAT: { archetype: "QWEN3_NEXT", modelId: NVIDIA_MODELS.PRIMARY_REASONING },
  REASONING: { archetype: "QWEN3_NEXT", modelId: NVIDIA_MODELS.PRIMARY_REASONING },
  PLANNING: { archetype: "QWEN3_NEXT", modelId: NVIDIA_MODELS.PRIMARY_REASONING },
  RESEARCH: { archetype: "QWEN3_NEXT", modelId: NVIDIA_MODELS.PRIMARY_REASONING },
  
  CODE: { archetype: "QWEN3_CODER", modelId: NVIDIA_MODELS.CODING },
  DEBUG: { archetype: "QWEN3_CODER", modelId: NVIDIA_MODELS.CODING },
  REFACTOR: { archetype: "QWEN3_CODER", modelId: NVIDIA_MODELS.CODING },
  REPOSITORY_ANALYSIS: { archetype: "QWEN3_CODER", modelId: NVIDIA_MODELS.CODING },
  
  FAST_CHAT: { archetype: "MINIMAX_M3", modelId: NVIDIA_MODELS.FAST_GENERAL },
  SIMPLE_TASK: { archetype: "MINIMAX_M3", modelId: NVIDIA_MODELS.FAST_GENERAL },

  VOICE_INTELLIGENCE: { archetype: "NEMOTRON_OMNI", modelId: NVIDIA_MODELS.VOICE_INTELLIGENCE }
};
