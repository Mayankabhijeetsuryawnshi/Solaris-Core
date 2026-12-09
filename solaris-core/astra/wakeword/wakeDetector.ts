/**
 * Astra - Wake Word & Activation Controller
 * 
 * Supports:
 * - Phrase activation: "Hey Astra", "Astra", "Solaris"
 * - Push-to-talk activation
 * - Continuous listening mode
 */

export interface WakeWordCallbacks {
  onWakeDetected: (trigger: string, rawText: string) => void;
}

export class WakeWordDetector {
  private wakePhrases = ["hey astra", "astra", "solaris", "solaris voice"];
  private callbacks: WakeWordCallbacks = { onWakeDetected: () => {} };

  constructor(callbacks?: WakeWordCallbacks) {
    if (callbacks) this.callbacks = callbacks;
  }

  setCallbacks(callbacks: WakeWordCallbacks) {
    this.callbacks = callbacks;
  }

  checkTranscript(transcript: string): { triggered: boolean; command: string } {
    const clean = transcript.toLowerCase().trim();
    for (const phrase of this.wakePhrases) {
      if (clean.includes(phrase)) {
        const parts = clean.split(phrase);
        const command = parts.slice(1).join(phrase).trim();
        this.callbacks.onWakeDetected(phrase, command);
        return { triggered: true, command };
      }
    }
    return { triggered: false, command: clean };
  }
}
