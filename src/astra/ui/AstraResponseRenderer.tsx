/**
 * ASTRA v2 — Streaming Response Renderer with Active Sentence Highlight & Read Aloud Controls
 * 
 * Features:
 * - Read Aloud bar with Play, Pause, Resume, Stop, Read Again, Next Section, and Progress Display
 * - Real-time active sentence glow & gradient highlight during speech synthesis
 * - Engineering-grade Code Blocks with syntax header, line numbers, and copy action
 * - Follow-Up actions: Continue, Go Deeper, Make Shorter, Explain for 12yo
 * - Soft gradient reveal for progressive streaming tokens
 */

import React, { useState } from "react";
import {
  Check,
  Copy,
  Terminal,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  BookOpen,
  Volume2,
  Play,
  Pause,
  Square,
  RotateCcw,
  SkipForward,
  Bookmark,
} from "lucide-react";
import { AstraResponseDepth, AstraFollowUpType, AstraReadAloudState } from "../types";

export interface AstraResponseRendererProps {
  messageId: string;
  content: string;
  isStreaming?: boolean;
  depthLevel?: AstraResponseDepth;
  spokenSummary?: string;
  readAloudState?: AstraReadAloudState;
  activeSentence?: string;
  onFollowUp?: (type: AstraFollowUpType, customText?: string) => void;
  onStartReadAloud?: (messageId: string, text: string) => void;
  onPauseReadAloud?: () => void;
  onResumeReadAloud?: () => void;
  onStopReadAloud?: () => void;
  onReadAgain?: () => void;
  onNextSection?: () => void;
  onSave?: (content: string) => void;
  className?: string;
}

export const AstraResponseRenderer: React.FC<AstraResponseRendererProps> = ({
  messageId,
  content,
  isStreaming = false,
  depthLevel,
  spokenSummary,
  readAloudState,
  activeSentence = "",
  onFollowUp,
  onStartReadAloud,
  onPauseReadAloud,
  onResumeReadAloud,
  onStopReadAloud,
  onReadAgain,
  onNextSection,
  onSave,
  className = "",
}) => {
  const [copiedAll, setCopiedAll] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleCopyAll = () => {
    navigator.clipboard.writeText(content);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleSave = () => {
    onSave?.(content);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Determine if this specific message is currently being read aloud
  const isThisMessageReading = readAloudState?.messageId === messageId && readAloudState.status === "READING";
  const isThisMessagePaused = readAloudState?.messageId === messageId && readAloudState.status === "PAUSED";
  const isThisMessageActive = isThisMessageReading || isThisMessagePaused;

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Parse markdown segments
  const renderFormattedContent = () => {
    if (!content) return null;

    // Split by code blocks first
    const parts = content.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const lines = part.slice(3, -3).trim().split("\n");
        const language = lines[0]?.trim() || "text";
        const code = lines.slice(1).join("\n") || lines[0] || "";
        return <CodeBlock key={index} language={language} code={code} />;
      }

      return (
        <MarkdownSection
          key={index}
          text={part}
          isStreaming={isStreaming && index === parts.length - 1}
          activeSentence={isThisMessageActive ? activeSentence : undefined}
        />
      );
    });
  };

  return (
    <div
      id={`astra-response-${messageId}`}
      className={`prose prose-invert max-w-none text-slate-200 text-sm leading-relaxed font-sans space-y-3 select-text ${className}`}
    >
      {/* Active Read-Aloud Live Progress Bar Header */}
      {isThisMessageActive && readAloudState && (
        <div className="flex items-center justify-between px-3.5 py-2 mb-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 backdrop-blur-md shadow-lg shadow-cyan-950/20 text-xs">
          <div className="flex items-center space-x-2.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
            </span>
            <div className="font-mono text-cyan-300 font-medium tracking-wide flex items-center gap-1.5">
              <span>READING ALOUD</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300">
                Chunk {readAloudState.currentChunkIndex + 1} of {readAloudState.totalChunks}
              </span>
              {readAloudState.currentSectionTitle && (
                <span className="text-cyan-400/90 hidden sm:inline">
                  ({readAloudState.currentSectionTitle})
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 font-mono">
            <span className="text-slate-400 text-[11px] mr-1">
              {formatElapsed(readAloudState.elapsedSeconds)}
            </span>

            {isThisMessageReading ? (
              <button
                onClick={onPauseReadAloud}
                className="p-1 rounded-lg bg-cyan-900/60 hover:bg-cyan-800 text-cyan-200 transition-colors cursor-pointer"
                title="Pause Speech"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onResumeReadAloud}
                className="p-1 rounded-lg bg-cyan-900/60 hover:bg-cyan-800 text-cyan-200 transition-colors cursor-pointer"
                title="Resume Speech"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={onNextSection}
              className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
              title="Next Section"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onStopReadAloud}
              className="p-1 rounded-lg bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800/40 transition-colors cursor-pointer"
              title="Stop Speech"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Formatted Content Body */}
      {renderFormattedContent()}

      {/* Progressive Streaming Indicator */}
      {isStreaming && (
        <div className="flex items-center space-x-2 pt-2 text-xs font-mono text-cyan-400">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span className="tracking-wide">ASTRA / STREAMING INTELLIGENCE</span>
          <span className="inline-block w-1.5 h-3.5 bg-cyan-400 animate-pulse ml-0.5" />
        </div>
      )}

      {/* Interactive Controls & Action Toolbar */}
      {!isStreaming && content && (
        <div className="pt-3 mt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
          {/* Follow-up Quick Action Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {onFollowUp && (
              <>
                <button
                  onClick={() => onFollowUp("CONTINUE")}
                  className="px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 hover:text-emerald-400 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Continue generating next sections"
                >
                  <ArrowRight className="w-3 h-3 text-emerald-400" />
                  <span>Continue</span>
                </button>

                <button
                  onClick={() => onFollowUp("DEEPEN")}
                  className="px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 hover:text-cyan-400 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Expand with comprehensive technical depth"
                >
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  <span>Go Deeper</span>
                </button>

                <button
                  onClick={() => onFollowUp("SUMMARIZE")}
                  className="px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 hover:text-purple-400 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Provide executive summary"
                >
                  <BookOpen className="w-3 h-3 text-purple-400" />
                  <span>Make Shorter</span>
                </button>

                <button
                  onClick={() => onFollowUp("SIMPLIFY")}
                  className="px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 hover:text-amber-400 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Explain intuitively for non-experts"
                >
                  <span>Explain for 12yo</span>
                </button>
              </>
            )}
          </div>

          {/* Read Aloud & Utility Actions */}
          <div className="flex items-center gap-1.5">
            {/* Primary Read Aloud Button */}
            {!isThisMessageActive ? (
              <button
                onClick={() => onStartReadAloud?.(messageId, content)}
                className="px-2.5 py-1 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-800/60 text-xs text-cyan-300 hover:text-cyan-100 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                title="Read entire response aloud"
              >
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-medium">Read Aloud</span>
              </button>
            ) : (
              <button
                onClick={onReadAgain}
                className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 hover:text-cyan-300 flex items-center gap-1 transition-all cursor-pointer"
                title="Read again from beginning"
              >
                <RotateCcw className="w-3 h-3 text-cyan-400" />
                <span>Read Again</span>
              </button>
            )}

            {/* Save Action */}
            <button
              onClick={handleSave}
              className="p-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
              title="Save to Solaris memory"
            >
              <Bookmark className="w-3 h-3 text-cyan-400" />
              <span>{saved ? "Saved" : "Save"}</span>
            </button>

            {/* Copy All Action */}
            <button
              onClick={handleCopyAll}
              className="p-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
              title="Copy entire response"
            >
              {copiedAll ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedAll ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface CodeBlockProps {
  language: string;
  code: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lines = code.split("\n");
  const isLong = lines.length > 24;

  return (
    <div className="my-3 rounded-xl border border-slate-800 bg-slate-950/80 backdrop-blur-md overflow-hidden text-xs font-mono shadow-lg">
      {/* Code Header */}
      <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-slate-800/80 bg-slate-900/60">
        <div className="flex items-center space-x-2 text-slate-400">
          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            {language}
          </span>
          <span className="text-[10px] text-slate-500">({lines.length} lines)</span>
        </div>

        <div className="flex items-center space-x-2">
          {isLong && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1 text-slate-400 hover:text-slate-200 transition-colors text-[10px] flex items-center gap-0.5 cursor-pointer"
            >
              {isCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              <span>{isCollapsed ? "Expand" : "Collapse"}</span>
            </button>
          )}

          <button
            onClick={handleCopy}
            className="p-1 px-2 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors text-[10px] flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-cyan-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      {/* Code Content */}
      <div className={`overflow-x-auto p-3.5 bg-slate-950/50 ${isCollapsed ? "max-h-28 overflow-hidden" : ""}`}>
        <pre className="text-slate-300 font-mono leading-5 text-[12px] flex">
          {/* Line Numbers */}
          <div className="select-none pr-3.5 text-slate-600 text-right border-r border-slate-800/60 font-mono">
            {lines.map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>

          {/* Actual Code */}
          <div className="pl-3.5 flex-1 overflow-x-auto whitespace-pre">
            {code}
          </div>
        </pre>
      </div>
    </div>
  );
};

interface MarkdownSectionProps {
  text: string;
  isStreaming?: boolean;
  activeSentence?: string;
}

const MarkdownSection: React.FC<MarkdownSectionProps> = ({
  text,
  isStreaming = false,
  activeSentence,
}) => {
  const lines = text.split("\n");

  return (
    <div className="space-y-2">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1.5" />;

        // Check if line contains the active spoken sentence
        const isLineActive = activeSentence && trimmed.length > 5 && (trimmed.includes(activeSentence) || activeSentence.includes(trimmed));

        // Headings
        if (trimmed.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className={`text-sm font-semibold mt-4 mb-1 tracking-wide flex items-center gap-2 transition-all ${
                isLineActive ? "text-cyan-300 bg-cyan-950/30 px-2 py-0.5 rounded shadow-sm shadow-cyan-950/30" : "text-slate-200"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              {trimmed.slice(4)}
            </h3>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h2
              key={idx}
              className={`text-base font-semibold mt-5 mb-2 tracking-wide flex items-center gap-2 border-b border-slate-800/80 pb-1 transition-all ${
                isLineActive ? "text-cyan-200 bg-cyan-950/30 px-2 py-0.5 rounded shadow-sm shadow-cyan-950/30" : "text-slate-100"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              {trimmed.slice(3)}
            </h2>
          );
        }
        if (trimmed.startsWith("# ")) {
          return (
            <h1
              key={idx}
              className={`text-lg font-bold mt-6 mb-2 tracking-tight flex items-center gap-2 border-b border-slate-700 pb-1.5 transition-all ${
                isLineActive ? "text-cyan-100 bg-cyan-950/30 px-2 py-0.5 rounded shadow-sm shadow-cyan-950/30" : "text-white"
              }`}
            >
              {trimmed.slice(2)}
            </h1>
          );
        }

        // Blockquotes
        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              className={`my-2 pl-3.5 border-l-2 text-slate-300 italic py-1 rounded-r transition-all ${
                isLineActive ? "border-cyan-400 bg-cyan-950/40 text-cyan-200" : "border-cyan-500/70 bg-slate-900/30"
              }`}
            >
              {trimmed.slice(2)}
            </blockquote>
          );
        }

        // Checklists
        if (trimmed.startsWith("- [ ] ") || trimmed.startsWith("- [x] ")) {
          const isChecked = trimmed.startsWith("- [x] ");
          return (
            <div key={idx} className="flex items-center space-x-2 my-1 text-slate-300">
              <input type="checkbox" checked={isChecked} readOnly className="rounded border-slate-700 bg-slate-900 text-cyan-500" />
              <span className={isChecked ? "line-through text-slate-500" : ""}>
                {trimmed.slice(6)}
              </span>
            </div>
          );
        }

        // Bullet lists
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div
              key={idx}
              className={`flex items-start space-x-2 my-1 pl-1.5 transition-all rounded px-1.5 py-0.5 ${
                isLineActive ? "bg-cyan-950/30 text-cyan-200" : ""
              }`}
            >
              <span className="text-cyan-400 mt-1.5 text-[8px]">●</span>
              <span className="text-slate-300">{renderInlineFormatting(trimmed.slice(2), isLineActive)}</span>
            </div>
          );
        }

        // Numbered lists
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div
              key={idx}
              className={`flex items-start space-x-2 my-1 pl-1.5 transition-all rounded px-1.5 py-0.5 ${
                isLineActive ? "bg-cyan-950/30 text-cyan-200" : ""
              }`}
            >
              <span className="text-cyan-400 font-mono text-xs font-semibold mt-0.5">{numMatch[1]}.</span>
              <span className="text-slate-300">{renderInlineFormatting(numMatch[2], isLineActive)}</span>
            </div>
          );
        }

        // Standard Paragraph with Soft Gradient Reveal if at the streaming tail
        const isTail = isStreaming && idx >= lines.length - 2;
        return (
          <p
            key={idx}
            className={`leading-relaxed transition-all rounded px-1.5 py-0.5 ${
              isLineActive
                ? "bg-cyan-950/40 text-cyan-100 font-medium shadow-sm shadow-cyan-950/30"
                : "text-slate-300"
            } ${isTail ? "animate-pulse text-cyan-200/90 font-medium" : ""}`}
          >
            {renderInlineFormatting(line, isLineActive)}
          </p>
        );
      })}
    </div>
  );
};

/**
 * Parses bold (**text**), inline code (`code`), and italics (*text*)
 */
function renderInlineFormatting(text: string, isActive: boolean = false): React.ReactNode {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return parts.map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className={`px-1.5 py-0.5 mx-0.5 rounded font-mono text-[12px] ${
            isActive ? "bg-cyan-900/60 border border-cyan-500/50 text-cyan-200" : "bg-slate-900 border border-slate-800 text-cyan-400"
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className={`font-semibold ${isActive ? "text-white" : "text-slate-100"}`}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}
