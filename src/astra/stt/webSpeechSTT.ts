/**
 * ASTRA v2 — Speech to Text (STT) Provider
 * 
 * Web Speech API Adapter with fallback normalization, duration measurement,
 * confidence scoring, and empty-transcript suppression.
 */

import { ISpeechToTextProvider, STTResult } from "../types";
import { ASTRA_CONFIG } from "../config/astraConfig";
import { AstraLogger } from "../utils/logger";

export class WebSpeechSTTProvider implements ISpeechToTextProvider {
  name = "WebSpeechSTTProvider";
  private recognition: any = null;
  private isListening: boolean = false;
  private startTime: number = 0;
  private timeoutTimer: any = null;

  isAvailable(): boolean {
    return typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  async start(
    onPartial: (res: STTResult) => void,
    onFinal: (res: STTResult) => void,
    onError: (err: string) => void
  ): Promise<void> {
    if (!this.isAvailable()) {
      onError("Speech recognition is not supported in this browser environment.");
      return;
    }

    this.stop();

    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    this.recognition = new SpeechRecognitionClass();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = "en-US";
    this.recognition.maxAlternatives = 1;

    this.startTime = Date.now();

    this.recognition.onstart = () => {
      this.isListening = true;
      AstraLogger.info("STT listening started.");

      // Set timeout safeguard
      if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
      this.timeoutTimer = setTimeout(() => {
        if (this.isListening) {
          AstraLogger.warn("STT timeout reached.");
          this.stop();
          onError("Speech recognition timed out.");
        }
      }, ASTRA_CONFIG.timeouts.sttTimeoutMs);
    };

    this.recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";
      let confidence = 0.9;

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        const transcript = item[0]?.transcript || "";
        confidence = item[0]?.confidence || 0.9;

        if (item.isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }

      const durationMs = Date.now() - this.startTime;

      if (interim.trim()) {
        onPartial({
          text: interim.trim(),
          language: "en-US",
          confidence,
          durationMs,
          isFinal: false,
        });
      }

      if (final.trim()) {
        if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
        onFinal({
          text: final.trim(),
          language: "en-US",
          confidence,
          durationMs,
          isFinal: true,
        });
      }
    };

    this.recognition.onerror = (event: any) => {
      if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
      if (event.error === "no-speech") {
        // Benign silence
        return;
      }
      AstraLogger.warn("STT recognition error:", event.error);
      onError(event.error || "Speech recognition error.");
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
    };

    try {
      this.recognition.start();
    } catch (err: any) {
      AstraLogger.error("Failed to start SpeechRecognition:", err);
      onError(err.message || "Failed to start recognition.");
    }
  }

  stop(): void {
    if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {}
    }
    this.isListening = false;
  }

  abort(): void {
    if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {}
    }
    this.isListening = false;
  }
}
