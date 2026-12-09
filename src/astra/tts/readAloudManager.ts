/**
 * ASTRA v2 — Full Response Read-Aloud Engine & Speech Queue Manager
 * 
 * Capabilities:
 * - Reads entire responses regardless of length (multi-page, deep research, technical breakdowns)
 * - Intelligent sentence & section boundary segmentation
 * - Real-time active sentence synchronization for visual glow highlighting
 * - Real-time speech audio frequency generation driving the Astra 3D Particle Sphere
 * - Queue controls: Play, Pause, Resume, Stop, Read Again, Next Section
 * - Low-latency sequential chunk streaming
 */

import { ITextToSpeechProvider, AstraReadAloudState, AstraAudioFrequencyData } from "../types";
import { WebSpeechTTSProvider } from "./webSpeechTTS";
import { AstraLogger } from "../utils/logger";

export interface ReadAloudChunk {
  id: string;
  sectionTitle?: string;
  originalText: string;
  spokenText: string;
}

export interface ReadAloudEvents {
  onStateChange?: (state: AstraReadAloudState) => void;
  onActiveChunk?: (chunkIndex: number, chunk: ReadAloudChunk) => void;
  onFrequencyBands?: (bands: AstraAudioFrequencyData) => void;
  onComplete?: () => void;
}

export class ReadAloudManager {
  private tts: ITextToSpeechProvider;
  private chunks: ReadAloudChunk[] = [];
  private currentChunkIndex: number = -1;
  private status: "IDLE" | "READING" | "PAUSED" | "COMPLETED" = "IDLE";
  private activeMessageId: string | null = null;
  private fullText: string = "";
  private elapsedSeconds: number = 0;
  private timerInterval: any = null;
  private isProcessingQueue: boolean = false;
  private events: ReadAloudEvents = {};

  constructor(ttsProvider?: ITextToSpeechProvider) {
    this.tts = ttsProvider || new WebSpeechTTSProvider();
    if (this.tts.onAudioFrequencyData !== undefined) {
      this.tts.onAudioFrequencyData = (bands) => {
        if (this.status === "READING") {
          this.events.onFrequencyBands?.(bands);
        }
      };
    }
  }

  public setEvents(events: ReadAloudEvents) {
    this.events = events;
  }

  public getState(): AstraReadAloudState {
    const currentChunk = this.chunks[this.currentChunkIndex];
    return {
      status: this.status,
      messageId: this.activeMessageId,
      currentChunkIndex: this.currentChunkIndex,
      totalChunks: this.chunks.length,
      currentSentence: currentChunk ? currentChunk.originalText : "",
      currentSectionTitle: currentChunk?.sectionTitle,
      elapsedSeconds: this.elapsedSeconds,
    };
  }

  private notifyState() {
    this.events.onStateChange?.(this.getState());
  }

  /**
   * Intelligently parses markdown into readable speech chunks while preserving sentences.
   */
  public parseTextToChunks(rawText: string): ReadAloudChunk[] {
    const chunks: ReadAloudChunk[] = [];
    if (!rawText || !rawText.trim()) return chunks;

    const sections = rawText.split(/(^#{1,4}\s+[^\n]+)/gm);
    let currentSectionTitle = "Overview";

    for (let i = 0; i < sections.length; i++) {
      const seg = sections[i].trim();
      if (!seg) continue;

      if (seg.startsWith("#")) {
        currentSectionTitle = seg.replace(/^#{1,4}\s+/, "").trim();
        chunks.push({
          id: `chunk_${chunks.length}`,
          sectionTitle: currentSectionTitle,
          originalText: seg,
          spokenText: `Section: ${currentSectionTitle}.`,
        });
        continue;
      }

      // Check if it's a code block
      if (seg.startsWith("```") && seg.endsWith("```")) {
        const codeLines = seg.slice(3, -3).trim().split("\n");
        const lang = codeLines[0]?.trim() || "code";
        const codeContent = codeLines.slice(1).join(" ") || "";
        chunks.push({
          id: `chunk_${chunks.length}`,
          sectionTitle: currentSectionTitle,
          originalText: seg,
          spokenText: `Here is the ${lang} implementation with ${codeLines.length} lines.`,
        });
        continue;
      }

      // Split paragraphs
      const paragraphs = seg.split(/\n\s*\n/);
      for (const p of paragraphs) {
        const cleanP = p.trim();
        if (!cleanP) continue;

        // Split into sentences, handling abbreviations carefully
        const sentenceRegex = /([A-Z0-9][^.!?]*[.!?]+(?=\s+|$)|[^\n]+)/g;
        const matched = cleanP.match(sentenceRegex);

        if (matched && matched.length > 0) {
          for (const s of matched) {
            const trimmedS = s.trim();
            if (trimmedS.length > 0) {
              chunks.push({
                id: `chunk_${chunks.length}`,
                sectionTitle: currentSectionTitle,
                originalText: trimmedS,
                spokenText: this.sanitizeForSpeech(trimmedS),
              });
            }
          }
        } else {
          chunks.push({
            id: `chunk_${chunks.length}`,
            sectionTitle: currentSectionTitle,
            originalText: cleanP,
            spokenText: this.sanitizeForSpeech(cleanP),
          });
        }
      }
    }

    return chunks;
  }

  private sanitizeForSpeech(text: string): string {
    return text
      .replace(/```[\s\S]*?```/g, " [code snippet] ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/[*#_~]/g, "")
      .replace(/\[(.*?)\]\(.*?\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  public async startReading(messageId: string, rawText: string) {
    this.stop();

    this.activeMessageId = messageId;
    this.fullText = rawText;
    this.chunks = this.parseTextToChunks(rawText);
    this.currentChunkIndex = 0;
    this.elapsedSeconds = 0;
    this.status = "READING";

    if (this.chunks.length === 0) {
      this.status = "COMPLETED";
      this.notifyState();
      return;
    }

    this.startTimer();
    this.notifyState();
    this.processQueue();
  }

  private startTimer() {
    this.stopTimer();
    this.timerInterval = setInterval(() => {
      if (this.status === "READING") {
        this.elapsedSeconds += 1;
        this.notifyState();
      }
    }, 1000);
  }

  private stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private async processQueue() {
    if (this.isProcessingQueue) return;
    this.isProcessingQueue = true;

    while (this.status === "READING" && this.currentChunkIndex < this.chunks.length) {
      const chunk = this.chunks[this.currentChunkIndex];
      this.events.onActiveChunk?.(this.currentChunkIndex, chunk);
      this.notifyState();

      try {
        await this.tts.speak(chunk.spokenText);
      } catch (err) {
        AstraLogger.warn("ReadAloud chunk speak error:", err);
      }

      if (this.status === "READING") {
        this.currentChunkIndex += 1;
      }
    }

    this.isProcessingQueue = false;

    if (this.currentChunkIndex >= this.chunks.length && this.status === "READING") {
      this.status = "COMPLETED";
      this.stopTimer();
      this.notifyState();
      this.events.onComplete?.();
    }
  }

  public pause() {
    if (this.status === "READING") {
      this.status = "PAUSED";
      this.tts.pause();
      this.notifyState();
    }
  }

  public resume() {
    if (this.status === "PAUSED") {
      this.status = "READING";
      this.tts.resume();
      this.notifyState();
      if (!this.isProcessingQueue) {
        this.processQueue();
      }
    }
  }

  public stop() {
    this.status = "IDLE";
    this.tts.stop();
    this.stopTimer();
    this.currentChunkIndex = -1;
    this.activeMessageId = null;
    this.isProcessingQueue = false;
    this.notifyState();
  }

  public readAgain() {
    if (this.activeMessageId && this.fullText) {
      this.startReading(this.activeMessageId, this.fullText);
    }
  }

  public nextSection() {
    if (this.currentChunkIndex < 0 || this.chunks.length === 0) return;
    const currentTitle = this.chunks[this.currentChunkIndex]?.sectionTitle;

    // Find next chunk with different section title
    const nextIdx = this.chunks.findIndex(
      (c, idx) => idx > this.currentChunkIndex && c.sectionTitle && c.sectionTitle !== currentTitle
    );

    if (nextIdx !== -1) {
      this.tts.stop();
      this.currentChunkIndex = nextIdx;
      this.status = "READING";
      this.notifyState();
      if (!this.isProcessingQueue) {
        this.processQueue();
      }
    }
  }

  public isReading(): boolean {
    return this.status === "READING";
  }

  public isPaused(): boolean {
    return this.status === "PAUSED";
  }
}
