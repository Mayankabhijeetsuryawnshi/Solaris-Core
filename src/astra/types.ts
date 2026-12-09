/**
 * ASTRA v2 — Core Types and Provider Interfaces
 */

export type AstraState =
  | "IDLE"
  | "LISTENING"
  | "TRANSCRIBING"
  | "THINKING"
  | "GENERATING"
  | "EXECUTING"
  | "SPEAKING"
  | "INTERRUPTED"
  | "COMPLETED"
  | "ERROR";

export type AstraResponseDepth =
  | "LEVEL_0_MICRO"
  | "LEVEL_1_SHORT"
  | "LEVEL_2_NORMAL"
  | "LEVEL_3_DEEP"
  | "LEVEL_4_RESEARCH";

export type AstraFollowUpType =
  | "NONE"
  | "DEEPEN"
  | "SUMMARIZE"
  | "SIMPLIFY"
  | "CONTINUE";

export interface AstraAudioFrequencyData {
  low: number; // 0-250 Hz (bass/vowels)
  mid: number; // 250-2500 Hz (speech fundamentals)
  high: number; // 2500-8000 Hz (sibilance/clarity)
  rawVolume: number; // 0-1 normalized
}

export type AstraIntentType =
  | "FAST_CHAT"
  | "GENERAL_REASONING"
  | "CODE"
  | "RESEARCH"
  | "IMAGE"
  | "VIDEO"
  | "PROJECT"
  | "MEMORY"
  | "SYSTEM_COMMAND"
  | "UNKNOWN";

export type SolarisAgentTarget =
  | "Sol"
  | "Astra"
  | "Orion"
  | "Nexus"
  | "Sage"
  | "Lyra"
  | "Sentinel"
  | "Echo";

export interface AstraToolExecutionState {
  moduleName: string;
  action: string;
  status: "STARTING" | "RUNNING" | "COMPLETED" | "ERROR";
  agent: SolarisAgentTarget;
  startTime: number;
  elapsedMs?: number;
  previewUrl?: string;
  codeSnippet?: string;
}

export interface AstraMetrics {
  sttLatencyMs?: number;
  timeToFirstTokenMs?: number;
  timeToFirstAudioMs?: number;
  totalLatencyMs?: number;
  modelUsed?: string;
  provider?: string;
  errorCategory?: string;
}

export interface AstraMessageItem {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  spokenSummary?: string;
  timestamp: number;
  isStreaming?: boolean;
  intent?: AstraIntentType;
  depthLevel?: AstraResponseDepth;
  followUpType?: AstraFollowUpType;
  targetAgent?: SolarisAgentTarget;
  toolExecution?: AstraToolExecutionState;
  modelUsed?: string;
}

export interface AstraSession {
  sessionId: string;
  currentRequestId: string;
  timestamp: number;
  history: AstraMessageItem[];
  activeAbortController: AbortController | null;
  metrics: AstraMetrics;
}

export interface IntentRoutingResult {
  intent: AstraIntentType;
  depthLevel: AstraResponseDepth;
  followUpType?: AstraFollowUpType;
  contextTarget?: string;
  targetAgent: SolarisAgentTarget;
  confidence: number;
  modelTarget: string;
  isFastPath: boolean;
  cleanPrompt: string;
  spokenAck?: string;
  parameters?: Record<string, any>;
}

export interface STTResult {
  text: string;
  language: string;
  confidence: number;
  durationMs: number;
  isFinal: boolean;
}

export interface AstraReadAloudState {
  status: "IDLE" | "READING" | "PAUSED" | "COMPLETED";
  messageId: string | null;
  currentChunkIndex: number;
  totalChunks: number;
  currentSentence: string;
  currentSectionTitle?: string;
  elapsedSeconds: number;
}

export interface ISpeechToTextProvider {
  name: string;
  start(onPartial: (res: STTResult) => void, onFinal: (res: STTResult) => void, onError: (err: string) => void): Promise<void>;
  stop(): void;
  abort(): void;
  isAvailable(): boolean;
}

export interface ITextToSpeechProvider {
  name: string;
  speak(
    text: string,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (err: any) => void,
    onBoundary?: (charIndex: number, charLength: number) => void
  ): Promise<void>;
  speakChunk(text: string): Promise<void>;
  stop(): void;
  pause(): void;
  resume(): void;
  isSpeaking(): boolean;
  onAudioFrequencyData?: (bands: AstraAudioFrequencyData) => void;
}

export interface IAudioInputController {
  start(): Promise<MediaStream | null>;
  stop(): void;
  getStream(): MediaStream | null;
  hasPermission(): Promise<boolean>;
}

export interface IVoiceActivityDetector {
  start(stream: MediaStream, onSpeechStart: () => void, onSpeechEnd: () => void, onVolume: (vol: number) => void): void;
  stop(): void;
}
