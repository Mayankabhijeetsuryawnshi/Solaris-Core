/**
 * ASTRA v2 — Text to Speech (TTS) Provider with Real-time Speech Analysis
 * 
 * Calm, intelligent, and natural speech synthesis.
 * Features:
 * - Real-time speech audio energy and frequency emulation mapped to particle sphere
 * - Sentence/word boundary tracking
 * - Markdown & code snippet audio sanitization
 * - Instant cancellation on user barge-in / interruption
 */

import { ITextToSpeechProvider, AstraAudioFrequencyData } from "../types";
import { AstraLogger } from "../utils/logger";

export class WebSpeechTTSProvider implements ITextToSpeechProvider {
  name = "WebSpeechTTSProvider";
  private synth: SpeechSynthesis | null = null;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private isCurrentlySpeaking: boolean = false;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private animFrameId: number | null = null;
  public onAudioFrequencyData?: (bands: AstraAudioFrequencyData) => void;

  constructor() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    if (!voices || voices.length === 0) return;

    // Prioritize natural, pleasant English voices
    this.selectedVoice =
      voices.find((v) => v.name.includes("Natural") && v.lang.startsWith("en")) ||
      voices.find((v) => (v.name.includes("Google US English") || v.name.includes("Samantha") || v.name.includes("Jenny") || v.name.includes("Ava")) && v.lang.startsWith("en")) ||
      voices.find((v) => v.lang === "en-US") ||
      voices.find((v) => v.lang.startsWith("en")) ||
      voices[0];
  }

  public sanitizeText(raw: string): string {
    return raw
      .replace(/```[a-zA-Z]*\n([\s\S]*?)```/g, " [Here is the code block] ")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^#{1,6}\s+(.*)$/gm, "Section: $1. ")
      .replace(/[*#_~]/g, "")
      .replace(/\[(.*?)\]\(.*?\)/g, "$1")
      .replace(/\|.*?\|/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  private startSpeechCadenceSimulation() {
    this.stopSpeechCadenceSimulation();
    const startTime = Date.now();

    const updateCadence = () => {
      if (!this.isCurrentlySpeaking) {
        this.onAudioFrequencyData?.({
          low: 0,
          mid: 0,
          high: 0,
          rawVolume: 0,
        });
        return;
      }

      const elapsed = (Date.now() - startTime) / 1000;
      // Synthesize rich syllable and formant dynamics (vowels, consonants, rhythm)
      const syllableCadence = Math.sin(elapsed * 9.5) * 0.4 + Math.sin(elapsed * 16.0) * 0.25 + 0.5;
      const breathEnvelope = Math.sin(elapsed * 2.2) * 0.15 + 0.85;

      const rawVol = Math.max(0.12, Math.min(1.0, syllableCadence * breathEnvelope * 0.75));
      const low = Math.max(0.1, Math.min(1.0, (Math.sin(elapsed * 6.5) * 0.35 + 0.6) * rawVol * 1.1));
      const mid = Math.max(0.15, Math.min(1.0, (Math.sin(elapsed * 12.0) * 0.4 + 0.6) * rawVol * 1.25));
      const high = Math.max(0.05, Math.min(1.0, (Math.cos(elapsed * 18.0) * 0.3 + 0.5) * rawVol * 0.9));

      this.onAudioFrequencyData?.({
        low,
        mid,
        high,
        rawVolume: rawVol,
      });

      this.animFrameId = requestAnimationFrame(updateCadence);
    };

    this.animFrameId = requestAnimationFrame(updateCadence);
  }

  private stopSpeechCadenceSimulation() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  async speak(
    text: string,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (err: any) => void,
    onBoundary?: (charIndex: number, charLength: number) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      if (!this.synth) {
        onEnd?.();
        resolve();
        return;
      }

      this.stop(); // Drop any active utterance immediately

      const clean = this.sanitizeText(text);
      if (!clean) {
        onEnd?.();
        resolve();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(clean);
      this.activeUtterance = utterance;

      if (!this.selectedVoice) this.loadVoices();
      if (this.selectedVoice) utterance.voice = this.selectedVoice;

      utterance.rate = 1.05; // Natural crisp pace
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      utterance.onstart = () => {
        this.isCurrentlySpeaking = true;
        this.startSpeechCadenceSimulation();
        onStart?.();
      };

      utterance.onboundary = (e) => {
        if (e.charIndex !== undefined) {
          onBoundary?.(e.charIndex, e.charLength || 0);
        }
      };

      utterance.onend = () => {
        this.isCurrentlySpeaking = false;
        this.stopSpeechCadenceSimulation();
        this.activeUtterance = null;
        onEnd?.();
        resolve();
      };

      utterance.onerror = (e) => {
        this.isCurrentlySpeaking = false;
        this.stopSpeechCadenceSimulation();
        this.activeUtterance = null;
        if (e.error !== "canceled" && e.error !== "interrupted") {
          AstraLogger.warn("TTS playback error:", e.error);
          onError?.(e);
        }
        resolve();
      };

      try {
        this.synth.speak(utterance);
      } catch (err) {
        AstraLogger.error("Failed to invoke speech synthesis:", err);
        this.isCurrentlySpeaking = false;
        this.stopSpeechCadenceSimulation();
        resolve();
      }
    });
  }

  async speakChunk(text: string): Promise<void> {
    const clean = this.sanitizeText(text);
    if (!clean) return;
    return this.speak(clean);
  }

  stop(): void {
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch {}
    }
    this.isCurrentlySpeaking = false;
    this.stopSpeechCadenceSimulation();
    this.activeUtterance = null;
  }

  pause(): void {
    if (this.synth && this.isCurrentlySpeaking) {
      try {
        this.synth.pause();
      } catch {}
      this.isCurrentlySpeaking = false;
      this.stopSpeechCadenceSimulation();
    }
  }

  resume(): void {
    if (this.synth && this.synth.paused) {
      try {
        this.synth.resume();
        this.isCurrentlySpeaking = true;
        this.startSpeechCadenceSimulation();
      } catch {}
    }
  }

  isSpeaking(): boolean {
    return this.isCurrentlySpeaking || (this.synth?.speaking ?? false);
  }
}
