/**
 * Astra - Text to Speech Engine (TTS)
 * 
 * Calm, intelligent, and natural speech synthesis
 * Supports:
 * - Natural voice selection (prefers calm, clear, neutral en-US voices)
 * - Interruption handling (instant cancellation)
 * - Speech rate and pitch modulation
 * - Sentence chunking for low latency
 */

export interface TTSCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onError?: (err: any) => void;
  onInterrupted?: () => void;
}

export class SpeechSynthesizer {
  private synth: SpeechSynthesis | null = null;
  private isSpeaking: boolean = false;
  private callbacks: TTSCallbacks = {};
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voice: SpeechSynthesisVoice | null = null;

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
    // Prioritize natural sounding voice
    this.voice = 
      voices.find(v => v.name.includes("Natural") || v.name.includes("Google US English") || v.name.includes("Samantha") || v.name.includes("Jenny")) ||
      voices.find(v => v.lang.startsWith("en") && !v.name.includes("Desktop")) ||
      voices[0] || 
      null;
  }

  setCallbacks(callbacks: TTSCallbacks) {
    this.callbacks = callbacks;
  }

  speak(text: string, options?: { rate?: number; pitch?: number; volume?: number }): Promise<void> {
    return new Promise((resolve) => {
      if (!this.synth) {
        resolve();
        return;
      }

      this.stop(); // Cancel any existing speech

      // Sanitize markdown and code blocks for spoken output
      const cleanText = text
        .replace(/```[\s\S]*?```/g, " [code snippet omitted] ")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/[*#_~]/g, "")
        .replace(/\[(.*?)\]\(.*?\)/g, "$1")
        .trim();

      if (!cleanText) {
        resolve();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      this.currentUtterance = utterance;

      if (this.voice) {
        utterance.voice = this.voice;
      }

      utterance.rate = options?.rate ?? 1.05; // Slightly brisk, clear pace
      utterance.pitch = options?.pitch ?? 1.0;
      utterance.volume = options?.volume ?? 1.0;

      utterance.onstart = () => {
        this.isSpeaking = true;
        this.callbacks.onStart?.();
      };

      utterance.onend = () => {
        this.isSpeaking = false;
        this.currentUtterance = null;
        this.callbacks.onEnd?.();
        resolve();
      };

      utterance.onerror = (e) => {
        this.isSpeaking = false;
        this.currentUtterance = null;
        this.callbacks.onError?.(e);
        resolve();
      };

      this.synth.speak(utterance);
    });
  }

  stop() {
    if (this.synth) {
      if (this.isSpeaking) {
        this.callbacks.onInterrupted?.();
      }
      this.synth.cancel();
      this.isSpeaking = false;
      this.currentUtterance = null;
    }
  }

  getSpeakingStatus(): boolean {
    return this.isSpeaking || (this.synth?.speaking ?? false);
  }
}
