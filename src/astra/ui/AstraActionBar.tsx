/**
 * ASTRA v2 — Response Action Bar
 * 
 * Subtle, non-dominant action controls for responses:
 * Copy, Read Aloud, Deepen/Expand, Summarize, Save to Memory, Send to Workspace.
 */

import React, { useState } from "react";
import {
  Copy,
  Check,
  Volume2,
  Maximize2,
  Sparkles,
  Bookmark,
  Share2,
} from "lucide-react";
import { AstraController } from "../controller/astraController";

interface AstraActionBarProps {
  content: string;
  spokenSummary?: string;
  onExpand?: () => void;
  onSummarize?: () => void;
  onSendToWorkspace?: () => void;
  className?: string;
}

export const AstraActionBar: React.FC<AstraActionBarProps> = ({
  content,
  spokenSummary,
  onExpand,
  onSummarize,
  onSendToWorkspace,
  className = "",
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleReadAloud = async () => {
    const textToSpeak = spokenSummary || content.slice(0, 300);
    const controller = AstraController.getInstance();
    setIsPlayingAudio(true);
    // Trigger TTS through controller
    const { WebSpeechTTSProvider } = await import("../tts/webSpeechTTS");
    const tts = new WebSpeechTTSProvider();
    await tts.speak(textToSpeak, undefined, () => setIsPlayingAudio(false));
  };

  return (
    <div
      id="astra-response-action-bar"
      className={`flex items-center space-x-1.5 pt-2 text-slate-400 opacity-60 hover:opacity-100 transition-opacity ${className}`}
    >
      <button
        id="astra-copy-btn"
        onClick={handleCopy}
        title="Copy response"
        className="p-1.5 rounded-md hover:bg-slate-800/80 hover:text-slate-200 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        <span className="text-[10px] hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
      </button>

      <button
        id="astra-speak-btn"
        onClick={handleReadAloud}
        title="Read aloud"
        className={`p-1.5 rounded-md hover:bg-slate-800/80 hover:text-slate-200 transition-colors text-[11px] flex items-center gap-1 cursor-pointer ${
          isPlayingAudio ? "text-purple-400 animate-pulse" : ""
        }`}
      >
        <Volume2 className="w-3.5 h-3.5" />
        <span className="text-[10px] hidden sm:inline">Listen</span>
      </button>

      {onExpand && (
        <button
          id="astra-expand-btn"
          onClick={onExpand}
          title="Go deeper"
          className="p-1.5 rounded-md hover:bg-slate-800/80 hover:text-slate-200 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="text-[10px] hidden sm:inline">Go Deeper</span>
        </button>
      )}

      {onSummarize && (
        <button
          id="astra-summarize-btn"
          onClick={onSummarize}
          title="Summarize"
          className="p-1.5 rounded-md hover:bg-slate-800/80 hover:text-slate-200 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="text-[10px] hidden sm:inline">Summarize</span>
        </button>
      )}

      {onSendToWorkspace && (
        <button
          id="astra-send-workspace-btn"
          onClick={onSendToWorkspace}
          title="Send to Solaris Workspace"
          className="p-1.5 rounded-md hover:bg-slate-800/80 hover:text-emerald-300 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[10px] hidden sm:inline">To Workspace</span>
        </button>
      )}
    </div>
  );
};
