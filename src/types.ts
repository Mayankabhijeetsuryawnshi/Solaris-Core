/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  glowColor: string;
  strengths: string[];
  description: string;
  tier?: 'S-Tier' | 'A-Tier' | 'B-Tier';
  role?: string;
  contextWindow?: string;
  license?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type StreamStatus = 'idle' | 'loading' | 'streaming' | 'completed' | 'error';

export interface ModelResponse {
  modelId: string;
  content: string;
  status: StreamStatus;
  responseTime?: number; // in seconds
  error?: string;
}

export interface CustomWorkflow {
  id: string;
  name: string;
  icon: string;
  promptPrefix: string;
  description: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface ChatSession {
  id: string;
  name: string;
  timestamp: string;
  histories: Record<string, ChatMessage[]>;
}

// Efficiency & Professional Suite Types
export interface SmartRouteInfo {
  category: 'RTL_DESIGN' | 'EMBEDDED_DEBUG' | 'PCB_REVIEW' | 'MATH_SIGNAL' | 'SYSTEM_DESIGN' | 'GENERAL_QA';
  recommendedModelId: string;
  modelName: string;
  estimatedCost: number;
  savingsVsOpus: string;
  reason: string;
}

export interface TokenBudgetConfig {
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  totalEstimatedCostUSD: number;
  cheaperAlternativeModel?: string;
  estimatedSavingsPercent?: number;
  maxTokensPerPrompt?: number;
  maxCostPerPrompt?: number;
  warnOnExceed?: boolean;
}

export interface CacheEntry {
  id: string;
  queryHash: string;
  queryText: string;
  response: string;
  modelId: string;
  timestamp: string;
  hitCount: number;
  costSaved: number;
}

export interface BatchTask {
  id: string;
  prompt: string;
  category: string;
  assignedModelId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  scheduledTime: string;
  response?: string;
  tokenCount?: number;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
  status: 'online' | 'busy' | 'offline';
  currentFocus: string;
}

export interface OutputComment {
  id: string;
  modelId: string;
  author: string;
  content: string;
  timestamp: string;
  resolved: boolean;
}

export interface WorkspaceSnapshot {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  activeModels: string[];
  promptState: string;
  label?: string;
  promptCount?: number;
  selectedModels?: string[];
  notes?: string;
}

export interface CustomPersona {
  id: string;
  name: string;
  role: string;
  icon: string;
  systemDirective: string;
  memoryTraits: string[];
  preferredExplanationStyle: 'rigorous_math' | 'intuitive_visual' | 'code_first' | 'step_by_step';
}

export interface QualityAudit {
  score: number; // 0-100
  syntaxValid: boolean;
  completeness: boolean;
  hasTestbenchOrDerivation: boolean;
  autoRetried: boolean;
  retryModelId?: string;
  notes: string;
}

export interface ScheduledTask {
  id: string;
  title: string;
  prompt: string;
  cronOrTime: string;
  targetModelId: string;
  enabled: boolean;
  lastRun?: string;
  nextRun: string;
}

export interface WorkspacePlugin {
  id: string;
  name: string;
  category: 'PCB_DRC' | 'LTSPICE' | 'GITHUB' | 'DSP_MATLAB' | 'ACADEMIC';
  description: string;
  icon: string;
  enabled: boolean;
  version: string;
  actionLabel: string;
}

