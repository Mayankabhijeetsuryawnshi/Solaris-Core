/**
 * Astra - Voice Activity Detector (VAD)
 * 
 * Uses Web Audio API analyser to measure mic energy levels for speech detection
 * and visual waveform rendering.
 */

export interface VADCallbacks {
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onVolumeChange?: (volume: number) => void;
}

export class VoiceActivityDetector {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private animFrameId: number | null = null;
  private isDetecting: boolean = false;
  private isSpeaking: boolean = false;
  private callbacks: VADCallbacks = {};
  private threshold: number = 0.04;
  private silenceTimer: any = null;

  setCallbacks(callbacks: VADCallbacks) {
    this.callbacks = callbacks;
  }

  async start(): Promise<boolean> {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioCtxClass();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.3;

      this.microphone = this.audioCtx.createMediaStreamSource(this.stream);
      this.microphone.connect(this.analyser);

      this.isDetecting = true;
      this.loop();
      return true;
    } catch (err) {
      console.warn("[Astra VAD] Failed to access microphone:", err);
      return false;
    }
  }

  private loop = () => {
    if (!this.isDetecting || !this.analyser) return;

    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const average = sum / dataArray.length;
    const normalizedVolume = Math.min(1, average / 128);

    this.callbacks.onVolumeChange?.(normalizedVolume);

    if (normalizedVolume > this.threshold) {
      if (!this.isSpeaking) {
        this.isSpeaking = true;
        this.callbacks.onSpeechStart?.();
      }
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }
    } else {
      if (this.isSpeaking && !this.silenceTimer) {
        this.silenceTimer = setTimeout(() => {
          this.isSpeaking = false;
          this.callbacks.onSpeechEnd?.();
          this.silenceTimer = null;
        }, 1200);
      }
    }

    this.animFrameId = requestAnimationFrame(this.loop);
  };

  stop() {
    this.isDetecting = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
    if (this.audioCtx && this.audioCtx.state !== "closed") {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    this.isSpeaking = false;
  }
}
