/**
 * ASTRA v2 — Context Manager
 * 
 * Manages conversational continuity without sending unlimited history.
 * Composes: System Context + Task Context + Compact Recent History + Memory Summary.
 */

import { ASTRA_CONFIG, ASTRA_SYSTEM_PROMPT } from "../config/astraConfig";

export interface ContextItem {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
}

export class AstraContextManager {
  private history: ContextItem[] = [];
  private conversationSummary: string = "";

  addMessage(role: "user" | "assistant" | "system", content: string): void {
    if (!content || !content.trim()) return;
    this.history.push({
      role,
      content: content.trim(),
      timestamp: Date.now(),
    });

    // Prune if history exceeds max count
    if (this.history.length > ASTRA_CONFIG.context.maxRecentMessages * 2) {
      this.compressHistory();
    }
  }

  private compressHistory(): void {
    const older = this.history.slice(0, -ASTRA_CONFIG.context.maxRecentMessages);
    const recent = this.history.slice(-ASTRA_CONFIG.context.maxRecentMessages);

    // Create a compact memory summary of older interactions
    const summaryPoints: string[] = [];
    older.forEach((item) => {
      if (item.role === "user") {
        summaryPoints.push(`User asked: "${item.content.slice(0, 60)}"`);
      }
    });

    if (summaryPoints.length > 0) {
      this.conversationSummary = `Previous conversation summary: ${summaryPoints.slice(-3).join("; ")}`;
    }

    this.history = recent;
  }

  getPreparedMessages(currentQuery: string, memoryContext?: string): Array<{ role: "system" | "user" | "assistant"; content: string }> {
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [];

    // 1. System Prompt + Summary + Memory
    let systemContent = ASTRA_SYSTEM_PROMPT;
    if (this.conversationSummary) {
      systemContent += `\n\n[Session Summary: ${this.conversationSummary}]`;
    }
    if (memoryContext) {
      systemContent += `\n\n[Relevant Solaris Memory: ${memoryContext}]`;
    }

    messages.push({ role: "system", content: systemContent });

    // 2. Recent pruned history (last N messages)
    const recent = this.history.slice(-ASTRA_CONFIG.context.maxRecentMessages);
    recent.forEach((item) => {
      messages.push({ role: item.role, content: item.content });
    });

    // 3. Current Query
    messages.push({ role: "user", content: currentQuery });

    return messages;
  }

  clear(): void {
    this.history = [];
    this.conversationSummary = "";
  }

  getHistory(): ContextItem[] {
    return [...this.history];
  }
}
