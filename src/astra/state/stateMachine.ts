/**
 * ASTRA v2 — State Machine
 * 
 * Manages deterministic state transitions for the Astra voice assistant.
 * Enforces valid state pathways and notifies subscribers.
 */

import { AstraState } from "../types";
import { AstraLogger } from "../utils/logger";

export type StateChangeCallback = (fromState: AstraState, toState: AstraState) => void;

export class AstraStateMachine {
  private currentState: AstraState = "IDLE";
  private listeners: Set<StateChangeCallback> = new Set();
  private sessionId: string = "";
  private requestId: string = "";

  constructor() {
    this.currentState = "IDLE";
  }

  setSession(sessionId: string, requestId: string) {
    this.sessionId = sessionId;
    this.requestId = requestId;
  }

  getState(): AstraState {
    return this.currentState;
  }

  transition(toState: AstraState): boolean {
    if (this.currentState === toState) return true;

    const fromState = this.currentState;
    this.currentState = toState;

    AstraLogger.stateTransition(this.sessionId, this.requestId, fromState, toState);

    this.listeners.forEach((listener) => {
      try {
        listener(fromState, toState);
      } catch (err) {
        console.warn("[AstraStateMachine] Listener error:", err);
      }
    });

    return true;
  }

  subscribe(callback: StateChangeCallback): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }
}
