/**
 * ASTRA v2 — Voice Activity Detector (VAD)
 * 
 * Uses Web Audio API Analyser to detect speech bursts, trailing silence,
 * and provide real-time volume normalization for UI audio waveforms.
 */

import { IVoiceActivityDetector, AstraAudioFrequencyData } from "../types";
import { ASTRA_CONFIG } from "../config/astraConfig";

export class VoiceActivityDetector implements IVoiceActivityDetector {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private animFrameId: number | null = null;
  private isSpeaking: boolean = false;
  private silenceTimer: any = null;
  private maxDurationTimer: any = null;
  private isRunning: boolean = false;

  start(
    stream: MediaStream,
    onSpeechStart: () => void,
    onSpeechEnd: () => void,
    onVolume: (vol: number) => void,
    onFrequencyBands?: (bands: AstraAudioFrequencyData) => void
  ): void {
    this.stop();

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      this.audioCtx = new AudioContextClass();
      if (this.audioCtx.state === "suspended") {
        this.audioCtx.resume();
      }

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = ASTRA_CONFIG.vad.fftSize;
      this.analyser.smoothingTimeConstant = ASTRA_CONFIG.vad.smoothingTimeConstant;

      this.source = this.audioCtx.createMediaStreamSource(stream);
      this.source.connect(this.analyser);

      this.isRunning = true;
      this.isSpeaking = false;

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkVolume = () => {
        if (!this.isRunning || !this.analyser) return;

        this.analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        let lowSum = 0;
        let midSum = 0;
        let highSum = 0;

        const lowCut = Math.floor(bufferLength * 0.2); // ~0 to 400Hz
        const midCut = Math.floor(bufferLength * 0.6); // ~400Hz to 2.4kHz

        for (let i = 0; i < bufferLength; i++) {
          const val = dataArray[i];
          sum += val;
          if (i < lowCut) {
            lowSum += val;
          } else if (i < midCut) {
            midSum += val;
          } else {
            highSum += val;
          }
        }
        const avg = sum / bufferLength;
        const normalizedVol = Math.min(1, avg / 128);

        const lowVal = lowCut > 0 ? Math.min(1, lowSum / (lowCut * 128)) : normalizedVol;
        const midVal = (midCut - lowCut) > 0 ? Math.min(1, midSum / ((midCut - lowCut) * 128)) : normalizedVol;
        const highVal = (bufferLength - midCut) > 0 ? Math.min(1, highSum / ((bufferLength - midCut) * 128)) : normalizedVol;

        onVolume(normalizedVol);

        if (onFrequencyBands) {
          onFrequencyBands({
            low: lowVal,
            mid: midVal,
            high: highVal,
            rawVolume: normalizedVol,
          });
        }

        if (normalizedVol > ASTRA_CONFIG.vad.speechStartThreshold) {
          if (!this.isSpeaking) {
            this.isSpeaking = true;
            onSpeechStart();

            // Set max utterance safeguard
            if (this.maxDurationTimer) clearTimeout(this.maxDurationTimer);
            this.maxDurationTimer = setTimeout(() => {
              if (this.isSpeaking) {
                this.isSpeaking = false;
                onSpeechEnd();
              }
            }, ASTRA_CONFIG.timeouts.maxUtteranceDurationMs);
          }

          if (this.silenceTimer) {
            clearTimeout(this.silenceTimer);
            this.silenceTimer = null;
          }
        } else if (normalizedVol < ASTRA_CONFIG.vad.speechEndThreshold) {
          if (this.isSpeaking && !this.silenceTimer) {
            this.silenceTimer = setTimeout(() => {
              this.isSpeaking = false;
              if (this.maxDurationTimer) clearTimeout(this.maxDurationTimer);
              onSpeechEnd();
              this.silenceTimer = null;
            }, ASTRA_CONFIG.timeouts.silenceTimeoutMs);
          }
        }

        this.animFrameId = requestAnimationFrame(checkVolume);
      };

      this.animFrameId = requestAnimationFrame(checkVolume);
    } catch (err) {
      console.warn("[Astra VAD] Failed to initialize Web Audio Analyser:", err);
    }
  }

  stop(): void {
    this.isRunning = false;
    this.isSpeaking = false;

    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {}
      this.source = null;
    }
    if (this.audioCtx && this.audioCtx.state !== "closed") {
      try {
        this.audioCtx.close();
      } catch {}
      this.audioCtx = null;
    }
    this.analyser = null;
  }
}
