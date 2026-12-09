/**
 * Astra - Main Voice Orchestrator & Controller
 * 
 * Coordinates the full voice pipeline:
 * MICROPHONE -> Speech Recognition -> Astra Voice Controller -> Solaris Agent Router ->
 * AI model execution -> Response generation -> Spoken Summary -> Text-to-Speech -> SPEAKER
 * 
 * Manages states: `idle` | `listening` | `processing` | `speaking` | `interrupted` | `error`
 */

import { SpeechRecognizer } from "../asr/speechRecognizer";
import { SpeechSynthesizer } from "../tts/speechSynthesizer";
import { VoiceActivityDetector } from "../vad/voiceDetector";
import { WakeWordDetector } from "../wakeword/wakeDetector";
import { AstraCommandRouter, AstraCommandResolution } from "../tools/astraCommandRouter";
import { AstraVoiceIntelligence } from "../llm/astraVoiceIntelligence";

export type AstraVoiceState = "idle" | "listening" | "processing" | "speaking" | "interrupted" | "error";

export interface AstraControllerCallbacks {
  onStateChange: (state: AstraVoiceState) => void;
  onVolumeChange?: (volume: number) => void;
  onTranscriptUpdate: (transcript: string, isFinal: boolean) => void;
  onSpokenResponse: (spokenText: string) => void;
  onAgentActionDispatched: (resolution: AstraCommandResolution) => void;
  onError?: (error: string) => void;
}

export class AstraController {
  private static instance: AstraController | null = null;

  private asr: SpeechRecognizer;
  private tts: SpeechSynthesizer;
  private vad: VoiceActivityDetector;
  private wake: WakeWordDetector;
  private router: AstraCommandRouter;
  private voiceIntelligence: AstraVoiceIntelligence;

  private state: AstraVoiceState = "idle";
  private callbacks: AstraControllerCallbacks | null = null;
  private currentTranscript: string = "";
  private isContinuousMode: boolean = false;
  private externalExecutor?: (prompt: string, resolution: AstraCommandResolution) => Promise<string | void>;

  private constructor() {
    this.asr = new SpeechRecognizer();
    this.tts = new SpeechSynthesizer();
    this.vad = new VoiceActivityDetector();
    this.wake = new WakeWordDetector();
    this.router = new AstraCommandRouter();
    this.voiceIntelligence = new AstraVoiceIntelligence();

    this.setupListeners();
  }

  public static getInstance(): AstraController {
    if (!AstraController.instance) {
      AstraController.instance = new AstraController();
    }
    return AstraController.instance;
  }

  public setCallbacks(callbacks: AstraControllerCallbacks) {
    this.callbacks = callbacks;
  }

  public setExternalExecutor(executor: (prompt: string, resolution: AstraCommandResolution) => Promise<string | void>) {
    this.externalExecutor = executor;
  }

  private setState(newState: AstraVoiceState) {
    this.state = newState;
    this.callbacks?.onStateChange(newState);
  }

  public getState(): AstraVoiceState {
    return this.state;
  }

  private setupListeners() {
    // ASR Listeners
    this.asr.setCallbacks({
      onStart: () => {
        this.setState("listening");
      },
      onPartialResult: (partial) => {
        this.currentTranscript = partial;
        this.callbacks?.onTranscriptUpdate(partial, false);
      },
      onFinalResult: (finalText) => {
        this.currentTranscript = finalText;
        this.callbacks?.onTranscriptUpdate(finalText, true);
        this.handleSpeechInputComplete(finalText);
      },
      onError: (err) => {
        console.warn("[AstraController] ASR error:", err);
        if (this.state === "listening") {
          this.setState("error");
          this.callbacks?.onError?.(`Voice recognition error: ${err}`);
        }
      },
      onEnd: () => {
        if (this.state === "listening" && !this.isContinuousMode) {
          this.setState("idle");
        }
      }
    });

    // TTS Listeners
    this.tts.setCallbacks({
      onStart: () => {
        this.setState("speaking");
      },
      onEnd: () => {
        if (this.isContinuousMode) {
          this.startListening();
        } else {
          this.setState("idle");
        }
      },
      onInterrupted: () => {
        this.setState("interrupted");
        setTimeout(() => {
          if (this.state === "interrupted") this.setState("idle");
        }, 800);
      }
    });

    // VAD Listeners
    this.vad.setCallbacks({
      onVolumeChange: (vol) => {
        this.callbacks?.onVolumeChange?.(vol);
      },
      onSpeechStart: () => {
        // If user speaks while Astra is speaking, handle instant interruption
        if (this.state === "speaking") {
          this.interrupt();
        }
      }
    });
  }

  public async startListening() {
    // Interrupt any active speech first
    if (this.tts.getSpeakingStatus()) {
      this.tts.stop();
    }

    this.currentTranscript = "";
    this.setState("listening");

    await this.vad.start();
    this.asr.start();
  }

  public stopListening() {
    this.asr.stop();
    this.vad.stop();
    if (this.state === "listening") {
      this.setState("idle");
    }
  }

  public toggleListening() {
    if (this.state === "listening") {
      this.stopListening();
    } else if (this.state === "speaking") {
      this.interrupt();
    } else {
      this.startListening();
    }
  }

  public interrupt() {
    this.tts.stop();
    this.setState("interrupted");
    setTimeout(() => {
      if (this.state === "interrupted") {
        this.setState("idle");
      }
    }, 400);
  }

  private async handleSpeechInputComplete(spokenText: string) {
    if (!spokenText || spokenText.trim().length === 0) {
      this.stopListening();
      return;
    }

    this.stopListening();
    this.setState("processing");

    // 1. Route the voice command through Astra Command Router
    const resolution = this.router.routeVoiceCommand(spokenText);
    this.callbacks?.onAgentActionDispatched(resolution);

    try {
      // 2. Dispatch to Solaris agent system
      let fullResponseText = "";
      if (this.externalExecutor) {
        const res = await this.externalExecutor(spokenText, resolution);
        if (typeof res === "string") {
          fullResponseText = res;
        }
      }

      // 3. Generate concise verbal summary using Nemotron / Qwen3-Next
      const spokenSummary = fullResponseText 
        ? await this.voiceIntelligence.generateSpokenSummary(fullResponseText, spokenText)
        : resolution.spokenAck;

      this.callbacks?.onSpokenResponse(spokenSummary);

      // 4. Play through natural TTS
      await this.tts.speak(spokenSummary);
    } catch (err: any) {
      console.error("[AstraController] Execution failed:", err);
      this.setState("error");
      const errBrief = "I encountered an error executing that request in Solaris.";
      this.callbacks?.onSpokenResponse(errBrief);
      await this.tts.speak(errBrief);
    }
  }

  public async speakText(text: string) {
    if (!text) return;
    this.setState("speaking");
    await this.tts.speak(text);
  }

  public setContinuousMode(enabled: boolean) {
    this.isContinuousMode = enabled;
  }
}
