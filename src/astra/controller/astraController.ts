/**
 * ASTRA v2 — Main Controller & Voice Pipeline Orchestrator
 * 
 * Orchestrates the full voice pipeline:
 * MICROPHONE -> VAD -> STT -> INTENT ROUTER -> SOLARIS AGENT -> AI STREAMING -> TTS -> SPEAKER
 * 
 * Features:
 * - Race condition prevention via sessionId & requestId stamping
 * - Barge-in instant speech interruption
 * - Read Aloud engine reading entire structured multi-page responses
 * - Sentence-chunked TTS streaming (lowest Time-To-First-Audio)
 * - Fast-path execution for trivial requests & voice commands
 * - Full-length structured technical response streaming & history management
 * - Contextual tool execution tracking (Orion, Lyra, Nexus, Sol, etc.)
 */

import {
  AstraState,
  IntentRoutingResult,
  STTResult,
  AstraMetrics,
  AstraMessageItem,
  AstraToolExecutionState,
  AstraAudioFrequencyData,
  AstraResponseDepth,
  AstraFollowUpType,
  AstraReadAloudState,
} from "../types";
import { AstraLogger } from "../utils/logger";
import { MicrophoneController } from "../audio/microphoneController";
import { VoiceActivityDetector } from "../audio/voiceActivityDetector";
import { WebSpeechSTTProvider } from "../stt/webSpeechSTT";
import { WebSpeechTTSProvider } from "../tts/webSpeechTTS";
import { ReadAloudManager, ReadAloudChunk } from "../tts/readAloudManager";
import { AstraContextManager } from "../conversation/contextManager";
import { AstraIntentRouter } from "../router/intentRouter";
import { AstraStateMachine } from "../state/stateMachine";

export interface AstraControllerEvents {
  onStateChange?: (state: AstraState) => void;
  onVolumeChange?: (volume: number) => void;
  onFrequencyBands?: (bands: AstraAudioFrequencyData) => void;
  onTranscriptUpdate?: (transcript: string, isFinal: boolean) => void;
  onSpokenResponse?: (spokenText: string) => void;
  onIntentResolved?: (intent: IntentRoutingResult) => void;
  onStreamUpdate?: (messageId: string, fullContent: string, isDone: boolean) => void;
  onToolExecution?: (toolState: AstraToolExecutionState) => void;
  onHistoryUpdate?: (history: AstraMessageItem[]) => void;
  onReadAloudState?: (state: AstraReadAloudState) => void;
  onActiveReadChunk?: (chunkIndex: number, sentence: string, messageId: string) => void;
  onError?: (errorMessage: string) => void;
}

export class AstraController {
  private static instance: AstraController | null = null;

  private stateMachine: AstraStateMachine;
  private mic: MicrophoneController;
  private vad: VoiceActivityDetector;
  private stt: WebSpeechSTTProvider;
  private tts: WebSpeechTTSProvider;
  private readAloudManager: ReadAloudManager;
  private contextManager: AstraContextManager;

  private sessionId: string = "";
  private activeRequestId: string = "";
  private activeAbortController: AbortController | null = null;
  private events: AstraControllerEvents = {};

  private currentMetrics: AstraMetrics = {};
  private requestStartTime: number = 0;
  private isContinuousMode: boolean = false;
  private messageHistory: AstraMessageItem[] = [];

  private externalAgentExecutor?: (prompt: string, intent: IntentRoutingResult) => Promise<string | void>;

  private constructor() {
    this.stateMachine = new AstraStateMachine();
    this.mic = new MicrophoneController();
    this.vad = new VoiceActivityDetector();
    this.stt = new WebSpeechSTTProvider();
    this.tts = new WebSpeechTTSProvider();
    this.readAloudManager = new ReadAloudManager(this.tts);
    this.contextManager = new AstraContextManager();

    this.sessionId = `ses_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    this.stateMachine.setSession(this.sessionId, "init");

    this.stateMachine.subscribe((from, to) => {
      this.events.onStateChange?.(to);
    });

    // Wire Read Aloud events
    this.readAloudManager.setEvents({
      onStateChange: (rState) => {
        this.events.onReadAloudState?.(rState);
        if (rState.status === "READING") {
          if (this.stateMachine.getState() !== "SPEAKING") {
            this.stateMachine.transition("SPEAKING");
          }
        } else if (rState.status === "IDLE" || rState.status === "COMPLETED") {
          if (this.stateMachine.getState() === "SPEAKING") {
            this.stateMachine.transition("IDLE");
          }
        }
      },
      onActiveChunk: (chunkIdx, chunk) => {
        this.events.onActiveReadChunk?.(
          chunkIdx,
          chunk.originalText,
          this.readAloudManager.getState().messageId || ""
        );
      },
      onFrequencyBands: (bands) => {
        this.events.onFrequencyBands?.(bands);
      },
      onComplete: () => {
        if (this.stateMachine.getState() === "SPEAKING") {
          this.stateMachine.transition("IDLE");
        }
      },
    });

    // Pipe TTS audio frequency data to controller events
    this.tts.onAudioFrequencyData = (bands) => {
      if (this.stateMachine.getState() === "SPEAKING") {
        this.events.onFrequencyBands?.(bands);
      }
    };
  }

  public static getInstance(): AstraController {
    if (!AstraController.instance) {
      AstraController.instance = new AstraController();
    }
    return AstraController.instance;
  }

  public setEvents(events: AstraControllerEvents) {
    this.events = events;
  }

  public setExternalAgentExecutor(executor: (prompt: string, intent: IntentRoutingResult) => Promise<string | void>) {
    this.externalAgentExecutor = executor;
  }

  public getState(): AstraState {
    return this.stateMachine.getState();
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public getMessageHistory(): AstraMessageItem[] {
    return [...this.messageHistory];
  }

  public clearHistory(): void {
    this.stopReadAloud();
    this.messageHistory = [];
    this.events.onHistoryUpdate?.(this.messageHistory);
  }

  /**
   * Begins voice capture and listening.
   */
  public async startListening(): Promise<boolean> {
    this.stopReadAloud();
    if (this.tts.isSpeaking()) {
      this.tts.stop();
    }

    this.cancelCurrentTask();

    const stream = await this.mic.start();
    if (!stream) {
      this.stateMachine.transition("ERROR");
      this.events.onError?.("Could not access microphone. Please check permissions.");
      return false;
    }

    this.activeRequestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    this.stateMachine.setSession(this.sessionId, this.activeRequestId);
    this.stateMachine.transition("LISTENING");
    this.requestStartTime = Date.now();
    this.currentMetrics = {};

    this.vad.start(
      stream,
      () => {
        if (this.stateMachine.getState() === "SPEAKING" || this.readAloudManager.isReading()) {
          this.interrupt();
        }
      },
      () => {},
      (vol) => {
        this.events.onVolumeChange?.(vol);
      },
      (bands) => {
        this.events.onFrequencyBands?.(bands);
      }
    );

    this.stt.start(
      (partial: STTResult) => {
        this.events.onTranscriptUpdate?.(partial.text, false);
      },
      (finalRes: STTResult) => {
        this.events.onTranscriptUpdate?.(finalRes.text, true);
        this.handleTranscriptComplete(finalRes.text, this.activeRequestId);
      },
      (err: string) => {
        AstraLogger.warn("STT Error received:", err);
        if (this.stateMachine.getState() === "LISTENING") {
          this.stateMachine.transition("ERROR");
          this.events.onError?.(err);
        }
      }
    );

    return true;
  }

  /**
   * Stops listening cleanly.
   */
  public stopListening(): void {
    this.stt.stop();
    this.vad.stop();
    this.mic.stop();
    if (this.stateMachine.getState() === "LISTENING") {
      this.stateMachine.transition("IDLE");
    }
  }

  /**
   * Toggles listening on/off.
   */
  public toggleListening(): void {
    const s = this.stateMachine.getState();
    if (s === "LISTENING") {
      this.stopListening();
    } else if (s === "SPEAKING" || this.readAloudManager.isReading()) {
      this.interrupt();
    } else {
      this.startListening();
    }
  }

  /**
   * Instant barge-in / speech interruption.
   */
  public interrupt(): void {
    AstraLogger.info("Barge-in / interruption triggered.");
    this.stopReadAloud();
    this.tts.stop();
    this.cancelCurrentTask();
    this.stateMachine.transition("INTERRUPTED");
    setTimeout(() => {
      if (this.stateMachine.getState() === "INTERRUPTED") {
        this.stateMachine.transition("IDLE");
      }
    }, 350);
  }

  /**
   * Cancels in-flight network, AI, or TTS operations.
   */
  public cancelCurrentTask(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    this.stopReadAloud();
    this.tts.stop();
  }

  // ==========================================
  // READ ALOUD CONTROLS
  // ==========================================

  public startReadAloud(messageId: string, text: string) {
    this.stopListening();
    this.tts.stop();
    this.readAloudManager.startReading(messageId, text);
  }

  public pauseReadAloud() {
    this.readAloudManager.pause();
  }

  public resumeReadAloud() {
    this.readAloudManager.resume();
  }

  public stopReadAloud() {
    this.readAloudManager.stop();
  }

  public readAgainReadAloud() {
    this.readAloudManager.readAgain();
  }

  public readNextSection() {
    this.readAloudManager.nextSection();
  }

  public getReadAloudState(): AstraReadAloudState {
    return this.readAloudManager.getState();
  }

  // ==========================================
  // FOLLOW-UP SHORTCUTS
  // ==========================================

  public continueResponse(): void {
    const lastMsg = this.messageHistory.filter(m => m.role === "assistant").pop();
    const prompt = lastMsg ? `Continue explaining from: "${lastMsg.content.slice(-120)}"` : "Continue the explanation.";
    this.submitPrompt(prompt);
  }

  public deepenResponse(section?: string): void {
    const prompt = section ? `Go deeper into ${section}` : "Go deeper into the technical details and trade-offs";
    this.submitPrompt(prompt);
  }

  public summarizeResponse(): void {
    this.submitPrompt("Make it shorter and give me a clear executive summary.");
  }

  public simplifyResponse(): void {
    this.submitPrompt("Explain like I'm 12 with simple intuitive analogies.");
  }

  /**
   * Directly submit a textual or voice prompt for Astra processing.
   */
  public async submitPrompt(promptText: string): Promise<void> {
    if (!promptText || !promptText.trim()) return;
    this.stopReadAloud();
    this.activeRequestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    this.stateMachine.setSession(this.sessionId, this.activeRequestId);
    this.requestStartTime = Date.now();
    await this.handleTranscriptComplete(promptText.trim(), this.activeRequestId);
  }

  /**
   * Processes speech transcript through routing and Solaris execution pipeline.
   */
  private async handleTranscriptComplete(rawTranscript: string, requestId: string) {
    if (!rawTranscript || !rawTranscript.trim()) {
      AstraLogger.info("Empty transcript ignored, returning to listening.");
      return;
    }

    if (requestId !== this.activeRequestId) {
      AstraLogger.warn(`Dropping stale request ${requestId} (active is ${this.activeRequestId})`);
      return;
    }

    this.stopListening();
    this.stopReadAloud();

    const lower = rawTranscript.toLowerCase().trim();

    // 0. Natural Voice Command Interception for Read Aloud Controls
    if (lower === "read this aloud" || lower === "read aloud" || lower === "read the whole thing" || lower === "read it" || lower === "read answer") {
      const lastAssistant = this.messageHistory.filter(m => m.role === "assistant").pop();
      if (lastAssistant && lastAssistant.content) {
        this.startReadAloud(lastAssistant.id, lastAssistant.content);
        return;
      }
    }
    if (lower === "pause" || lower === "pause reading") {
      this.pauseReadAloud();
      return;
    }
    if (lower === "resume" || lower === "resume reading" || lower === "continue reading") {
      this.resumeReadAloud();
      return;
    }
    if (lower === "stop reading" || lower === "stop talking" || lower === "shut up") {
      this.stopReadAloud();
      this.tts.stop();
      return;
    }
    if (lower === "read again" || lower === "start again" || lower === "read from beginning") {
      this.readAgainReadAloud();
      return;
    }
    if (lower === "read next section" || lower === "next section") {
      this.readNextSection();
      return;
    }

    this.currentMetrics.sttLatencyMs = Date.now() - this.requestStartTime;
    this.stateMachine.transition("TRANSCRIBING");

    // 1. Sub-millisecond Intent & Depth Routing
    const routing = AstraIntentRouter.route(rawTranscript);
    this.events.onIntentResolved?.(routing);
    this.currentMetrics.modelUsed = routing.modelTarget;
    this.currentMetrics.provider = "NVIDIA";

    // Add user message to history
    const userMsgId = `usr_${Date.now()}`;
    const userMsg: AstraMessageItem = {
      id: userMsgId,
      role: "user",
      content: rawTranscript,
      timestamp: Date.now(),
      depthLevel: routing.depthLevel,
      followUpType: routing.followUpType,
    };
    this.messageHistory.push(userMsg);
    this.events.onHistoryUpdate?.([...this.messageHistory]);

    // 2. FAST PATH: Immediate answer (e.g. Level 0 micro greeting)
    if (routing.isFastPath && routing.spokenAck) {
      this.stateMachine.transition("SPEAKING");
      this.currentMetrics.timeToFirstTokenMs = 0;
      this.currentMetrics.timeToFirstAudioMs = Date.now() - this.requestStartTime;
      this.events.onSpokenResponse?.(routing.spokenAck);

      const assistantMsg: AstraMessageItem = {
        id: `ast_${Date.now()}`,
        role: "assistant",
        content: routing.spokenAck,
        spokenSummary: routing.spokenAck,
        timestamp: Date.now(),
        intent: routing.intent,
        depthLevel: routing.depthLevel,
        targetAgent: routing.targetAgent,
        modelUsed: routing.modelTarget,
      };
      this.messageHistory.push(assistantMsg);
      this.events.onHistoryUpdate?.([...this.messageHistory]);

      await this.tts.speak(routing.spokenAck);
      this.finishRequest(requestId);
      return;
    }

    // 3. Complex / Routing Tasks:
    this.stateMachine.transition("THINKING");

    this.activeAbortController = new AbortController();
    const abortSignal = this.activeAbortController.signal;

    // Create placeholder assistant message
    const assistantMsgId = `ast_${Date.now()}`;
    const assistantMsg: AstraMessageItem = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      isStreaming: true,
      intent: routing.intent,
      depthLevel: routing.depthLevel,
      followUpType: routing.followUpType,
      targetAgent: routing.targetAgent,
      modelUsed: routing.modelTarget,
    };
    this.messageHistory.push(assistantMsg);
    this.events.onHistoryUpdate?.([...this.messageHistory]);

    try {
      let spokenText = "";
      let fullVisualResponse = "";

      // Contextual Tool Execution Event
      const toolState: AstraToolExecutionState = {
        moduleName: this.getModuleNameFromIntent(routing.intent),
        action: `Synthesizing ${routing.intent.toLowerCase().replace("_", " ")} at ${routing.depthLevel.replace("LEVEL_", "Level ")} via ${routing.targetAgent}`,
        status: "RUNNING",
        agent: routing.targetAgent,
        startTime: Date.now(),
      };
      this.events.onToolExecution?.(toolState);

      // Check if external agent executor provided
      if (this.externalAgentExecutor) {
        this.stateMachine.transition("EXECUTING");
        const agentResult = await this.externalAgentExecutor(routing.cleanPrompt, routing);
        if (typeof agentResult === "string" && agentResult.trim()) {
          fullVisualResponse = agentResult;
          spokenText = this.deriveConciseSpokenSummary(agentResult, routing.cleanPrompt);
        }
      }

      // If no agent result or direct AI query, call server-side Astra voice endpoint
      if (!spokenText || !fullVisualResponse) {
        this.stateMachine.transition("GENERATING");
        const serverRes = await this.executeServerAstraIntent(routing.cleanPrompt, routing, abortSignal);
        spokenText = serverRes.spokenResponse;
        fullVisualResponse = serverRes.fullText || spokenText;
        if (serverRes.depthLevel) {
          assistantMsg.depthLevel = serverRes.depthLevel;
        }
      }

      if (requestId !== this.activeRequestId || abortSignal.aborted) {
        AstraLogger.warn(`Request ${requestId} cancelled before audio output.`);
        return;
      }

      // Complete tool execution
      toolState.status = "COMPLETED";
      toolState.elapsedMs = Date.now() - toolState.startTime;
      this.events.onToolExecution?.(toolState);

      // Progressive visual reveal simulation for natural streaming feel
      if (fullVisualResponse.length > 200) {
        const words = fullVisualResponse.split(" ");
        const step = Math.max(15, Math.floor(words.length / 8));
        for (let i = step; i < words.length; i += step) {
          if (abortSignal.aborted) break;
          assistantMsg.content = words.slice(0, i).join(" ") + " ▌";
          this.events.onStreamUpdate?.(assistantMsgId, assistantMsg.content, false);
          this.events.onHistoryUpdate?.([...this.messageHistory]);
          await new Promise((r) => setTimeout(r, 40));
        }
      }

      // Update assistant message with complete rich content
      assistantMsg.content = fullVisualResponse;
      assistantMsg.spokenSummary = spokenText;
      assistantMsg.isStreaming = false;
      assistantMsg.toolExecution = toolState;
      this.events.onStreamUpdate?.(assistantMsgId, fullVisualResponse, true);
      this.events.onHistoryUpdate?.([...this.messageHistory]);

      // Add to context manager
      this.contextManager.addMessage("user", rawTranscript);
      this.contextManager.addMessage("assistant", spokenText);

      // Speak output
      this.stateMachine.transition("SPEAKING");
      this.currentMetrics.timeToFirstAudioMs = Date.now() - this.requestStartTime;
      this.events.onSpokenResponse?.(spokenText);

      await this.tts.speak(spokenText);
      this.finishRequest(requestId);
    } catch (err: any) {
      if (abortSignal.aborted) return;
      AstraLogger.error("Astra voice pipeline error:", err);
      this.stateMachine.transition("ERROR");

      const recoverMsg = "I encountered an issue processing the request. The request has been preserved in your workspace.";
      assistantMsg.content = recoverMsg;
      assistantMsg.isStreaming = false;
      this.events.onHistoryUpdate?.([...this.messageHistory]);
      this.events.onSpokenResponse?.(recoverMsg);

      await this.tts.speak(recoverMsg);
      this.finishRequest(requestId);
    }
  }

  private getModuleNameFromIntent(intent: string): string {
    switch (intent) {
      case "CODE":
        return "Solaris Code Engine";
      case "IMAGE":
        return "Vision & Diffusion Core";
      case "VIDEO":
        return "Cosmos Video Engine";
      case "RESEARCH":
        return "Deep Research & Search Grid";
      case "MEMORY":
        return "Solaris Neural Memory";
      case "PROJECT":
        return "Project Architect";
      default:
        return "Reasoning Core";
    }
  }

  private async executeServerAstraIntent(
    prompt: string,
    routing: IntentRoutingResult,
    signal: AbortSignal
  ): Promise<{ spokenResponse: string; fullText?: string; depthLevel?: AstraResponseDepth }> {
    const res = await fetch("/api/voice/intent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: prompt,
        intent: routing.intent,
        depthLevel: routing.depthLevel,
        targetAgent: routing.targetAgent,
        context: {
          history: this.contextManager.getHistory().slice(-4),
        },
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }

    const data = await res.json();
    const spokenResponse = data.spokenResponse || routing.spokenAck || "Request completed.";
    const fullText = data.fullResponse || data.analysis || spokenResponse;
    const depthLevel = data.depthLevel as AstraResponseDepth | undefined;
    return { spokenResponse, fullText, depthLevel };
  }

  private deriveConciseSpokenSummary(fullText: string, query: string): string {
    if (fullText.length < 150 && !fullText.includes("```")) {
      return fullText.replace(/[*#_`]/g, "").trim();
    }
    const clean = fullText
      .replace(/```[\s\S]*?```/g, "")
      .replace(/[*#_`]/g, "")
      .trim();

    const firstSentence = clean.match(/[^.!?]+[.!?]+/g)?.[0] || clean.slice(0, 140);
    return `${firstSentence} Output is ready in your Solaris workspace.`;
  }

  private finishRequest(requestId: string) {
    if (requestId === this.activeRequestId) {
      this.currentMetrics.totalLatencyMs = Date.now() - this.requestStartTime;
      AstraLogger.metrics(this.sessionId, requestId, this.currentMetrics);

      if (this.isContinuousMode) {
        this.startListening();
      } else {
        this.stateMachine.transition("IDLE");
      }
    }
  }

  public setContinuousMode(enabled: boolean) {
    this.isContinuousMode = enabled;
  }
}
