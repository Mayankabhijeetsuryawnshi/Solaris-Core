/**
 * ASTRA v2 — Structured Logger
 * 
 * Safely logs session transitions, timing metrics, and errors without exposing credentials.
 */

import { AstraMetrics, AstraState } from "../types";

export class AstraLogger {
  private static sanitize(obj: any): any {
    if (!obj || typeof obj !== "object") return obj;
    const clean: any = Array.isArray(obj) ? [] : {};
    for (const key of Object.keys(obj)) {
      const lower = key.toLowerCase();
      if (
        lower.includes("key") ||
        lower.includes("secret") ||
        lower.includes("auth") ||
        lower.includes("token") ||
        lower.includes("password")
      ) {
        clean[key] = "[REDACTED]";
      } else if (typeof obj[key] === "object") {
        clean[key] = AstraLogger.sanitize(obj[key]);
      } else {
        clean[key] = obj[key];
      }
    }
    return clean;
  }

  static stateTransition(sessionId: string, requestId: string, fromState: AstraState, toState: AstraState) {
    console.log(`[Astra:State] [Session: ${sessionId.slice(0, 8)}] [Req: ${requestId.slice(0, 8)}] ${fromState} -> ${toState}`);
  }

  static metrics(sessionId: string, requestId: string, metrics: AstraMetrics) {
    console.log(`[Astra:Metrics] [Session: ${sessionId.slice(0, 8)}] [Req: ${requestId.slice(0, 8)}]`, {
      sttLatencyMs: metrics.sttLatencyMs,
      timeToFirstTokenMs: metrics.timeToFirstTokenMs,
      timeToFirstAudioMs: metrics.timeToFirstAudioMs,
      totalLatencyMs: metrics.totalLatencyMs,
      modelUsed: metrics.modelUsed,
      provider: metrics.provider,
    });
  }

  static info(message: string, meta?: any) {
    if (meta) {
      console.log(`[Astra:Info] ${message}`, AstraLogger.sanitize(meta));
    } else {
      console.log(`[Astra:Info] ${message}`);
    }
  }

  static warn(message: string, meta?: any) {
    if (meta) {
      console.warn(`[Astra:Warn] ${message}`, AstraLogger.sanitize(meta));
    } else {
      console.warn(`[Astra:Warn] ${message}`);
    }
  }

  static error(message: string, error?: any) {
    console.error(`[Astra:Error] ${message}`, error?.message || error || "");
  }
}
