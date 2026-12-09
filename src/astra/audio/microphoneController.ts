/**
 * ASTRA v2 — Microphone Controller
 * 
 * Manages clean audio capture sessions, permissions, device enumeration,
 * and safe release of tracks to prevent feedback or orphaned streams.
 */

import { IAudioInputController } from "../types";
import { AstraLogger } from "../utils/logger";

export class MicrophoneController implements IAudioInputController {
  private activeStream: MediaStream | null = null;
  private isCapturing: boolean = false;

  async hasPermission(): Promise<boolean> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      if ((navigator as any).permissions?.query) {
        const status = await (navigator as any).permissions.query({ name: "microphone" });
        return status.state === "granted";
      }
    } catch {
      // Ignore query errors, fallback to standard stream test
    }
    return false;
  }

  async start(): Promise<MediaStream | null> {
    if (this.isCapturing && this.activeStream) {
      return this.activeStream;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      AstraLogger.warn("Microphone not supported in this browser environment.");
      return null;
    }

    try {
      this.stop(); // Stop any legacy tracks first

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      this.activeStream = stream;
      this.isCapturing = true;
      AstraLogger.info("Microphone stream acquired successfully.");
      return stream;
    } catch (err: any) {
      AstraLogger.error("Failed to acquire microphone stream:", err);
      this.stop();
      return null;
    }
  }

  stop(): void {
    if (this.activeStream) {
      try {
        this.activeStream.getTracks().forEach((track) => {
          track.stop();
        });
      } catch (err) {
        // Safe ignore
      }
      this.activeStream = null;
    }
    this.isCapturing = false;
  }

  getStream(): MediaStream | null {
    return this.activeStream;
  }
}
