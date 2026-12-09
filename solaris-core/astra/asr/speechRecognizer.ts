/**
 * Astra - Speech Recognition Engine (ASR)
 * 
 * Supports:
 * - Web Speech API (SpeechRecognition / webkitSpeechRecognition)
 * - Continuous listening and push-to-talk modes
 * - Real-time interim partial transcripts
 * - Noise and silence detection
 */

export interface ASRCallbacks {
  onStart?: () => void;
  onPartialResult?: (transcript: string) => void;
  onFinalResult?: (transcript: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

export class SpeechRecognizer {
  private recognition: any = null;
  private isListening: boolean = false;
  private callbacks: ASRCallbacks = {};
  private language: string = "en-US";

  constructor(language: string = "en-US") {
    this.language = language;
    this.initRecognition();
  }

  private initRecognition() {
    if (typeof window === "undefined") return;

    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionClass) {
      this.recognition = new SpeechRecognitionClass();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = this.language;

      this.recognition.onstart = () => {
        this.isListening = true;
        this.callbacks.onStart?.();
      };

      this.recognition.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        if (interimTranscript && this.callbacks.onPartialResult) {
          this.callbacks.onPartialResult(interimTranscript);
        }

        if (finalTranscript && this.callbacks.onFinalResult) {
          this.callbacks.onFinalResult(finalTranscript.trim());
        }
      };

      this.recognition.onerror = (event: any) => {
        console.warn("[Astra ASR] Recognition error:", event.error);
        if (event.error !== "no-speech") {
          this.callbacks.onError?.(event.error);
        }
      };

      this.recognition.onend = () => {
        this.isListening = false;
        this.callbacks.onEnd?.();
      };
    }
  }

  setCallbacks(callbacks: ASRCallbacks) {
    this.callbacks = callbacks;
  }

  start() {
    if (!this.recognition) {
      this.initRecognition();
    }

    if (this.recognition && !this.isListening) {
      try {
        this.recognition.start();
      } catch (err: any) {
        console.warn("[Astra ASR] Error starting recognition:", err);
      }
    }
  }

  stop() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (err) {
        // Safe ignore
      }
    }
    this.isListening = false;
  }

  abort() {
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch (err) {
        // Safe ignore
      }
    }
    this.isListening = false;
  }

  isSupported(): boolean {
    return typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  getStatus(): boolean {
    return this.isListening;
  }
}
