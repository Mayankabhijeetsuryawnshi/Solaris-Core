/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Copy, Check, RotateCcw, Clock, AlertTriangle, Terminal, Sparkles, MessageSquare, ShieldCheck, Zap } from "lucide-react";
import { ModelInfo, ModelResponse, ChatMessage } from "../types";
import { motion } from "motion/react";
import { renderFormulasBlock } from "../utils/mathRenderer";
import { sanitizeHtml } from "../utils/sanitizers";
import { auditModelOutput } from "../utils/efficiencyEngine";
import { HallucinationGuard } from "../lib/hallucination/HallucinationGuard";
import { ConfidenceReport } from "../lib/hallucination/types";
import { VerificationBadge } from "./hallucination/VerificationBadge";
import { VerificationPanel } from "./hallucination/VerificationPanel";

interface ModelCardProps {
  model: ModelInfo;
  response: ModelResponse;
  onRegenerate: (modelId: string) => void;
  history?: ChatMessage[];
  responseMode?: "latest" | "history";
  onOpenChat?: (modelId: string) => void;
  theme?: "dark" | "light";
}

export default function ModelCard({ model, response, onRegenerate, history, responseMode, onOpenChat, theme = "dark" }: ModelCardProps) {
  const [copied, setCopied] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [guardReport, setGuardReport] = useState<ConfidenceReport | null>(null);
  const [isGuardExpanded, setIsGuardExpanded] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const qualityAudit = response.content ? auditModelOutput(response.content) : null;
  const wordCount = response.content ? response.content.split(/\s+/).length : 0;
  const wpm = elapsedTime > 0 ? Math.round((wordCount / elapsedTime) * 60) : 0;

  // Run Solaris Hallucination Guard on response content
  useEffect(() => {
    if (response.content && (response.status === "completed" || response.status === "streaming")) {
      const guard = new HallucinationGuard();
      guard.check(response.content).then(report => {
        setGuardReport(report);
      }).catch(err => {
        console.error("HallucinationGuard check failed:", err);
      });
    } else {
      setGuardReport(null);
    }
  }, [response.content, response.status]);

  // Auto-scroll scroll container to bottom as response streams in
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      if (response.status === "streaming" || response.status === "loading") {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [response.content, response.status, history?.length]);

  // Simple live timer while model is loading or streaming
  useEffect(() => {
    let timer: any;
    if (response.status === "loading" || response.status === "streaming") {
      const startTime = Date.now();
      setElapsedTime(0);
      timer = setInterval(() => {
        setElapsedTime(parseFloat(((Date.now() - startTime) / 1000).toFixed(1)));
      }, 100);
    } else if (response.responseTime) {
      setElapsedTime(response.responseTime);
    }
    return () => clearInterval(timer);
  }, [response.status, response.responseTime]);

  const handleCopy = async () => {
    try {
      const textToCopy = response.content || (history && history.length > 0 ? history[history.length - 1].content : "");
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  // Helper to parse markdown code segments and inline images inside standard responses
  const parseInlineStyling = (text: string) => {
    if (!text) return null;
    
    // Split by ` for inline code blocks first to ensure inline code doesn't get double styled
    const codeParts = text.split(/`([^`\n]+)`/g);
    
    return codeParts.map((part, cIdx) => {
      if (cIdx % 2 === 1) {
        return (
          <code key={cIdx} className={`px-1.5 py-0.5 rounded border text-[10.5px] font-mono mx-0.5 font-semibold ${
            theme === "light" ? "bg-slate-100 border-slate-200 text-cyan-700" : "bg-slate-950 border-slate-800 text-cyan-400"
          }`}>
            {part}
          </code>
        );
      }
      
      // Parse bold **text**
      const boldParts = part.split(/\*\*([\s\S]*?)\*\*/g);
      return (
        <React.Fragment key={`bold-group-${cIdx}`}>
          {boldParts.map((bPart, bIdx) => {
            if (bIdx % 2 === 1) {
              return <strong key={bIdx} className={`font-extrabold ${theme === "light" ? "text-slate-950" : "text-white"}`}>{bPart}</strong>;
            }
            
            // Parse italics *text*
            const italicParts = bPart.split(/\*([\s\S]*?)\*/g);
            return (
              <React.Fragment key={`italic-group-${bIdx}`}>
                {italicParts.map((iPart, iIdx) => {
                  if (iIdx % 2 === 1) {
                    return <em key={iIdx} className={`italic ${theme === "light" ? "text-slate-700" : "text-gray-200"}`}>{iPart}</em>;
                  }
                  return <React.Fragment key={`formula-${cIdx}-${bIdx}-${iIdx}`}>{renderFormulasBlock(iPart)}</React.Fragment>;
                })}
              </React.Fragment>
            );
          })}
        </React.Fragment>
      );
    });
  };

  const renderFormattedContent = (rawText: string) => {
    if (!rawText) return null;
    const text = sanitizeHtml(rawText);

    // Split text by code blocks (```)
    const segments = text.split(/(```[\s\S]*?```)/g);

    return segments.map((segment, index) => {
      if (segment.startsWith("```")) {
        const lines = segment.split("\n");
        // Extract language if specified, like "```typescript"
        const firstLine = lines[0];
        const match = firstLine.match(/```(\w*)/);
        const language = match ? match[1] : "code";
        const codeContent = lines.slice(1, lines.length - 1).join("\n");

        return (
          <div key={index} className="my-3 rounded-lg border border-gray-850 bg-slate-950 overflow-hidden font-mono text-[11px] leading-relaxed">
            <div className="flex items-center justify-between px-3 py-1.5 bg-gray-900 border-b border-gray-800 text-[10px] text-gray-500 uppercase tracking-widest font-mono">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3 h-3 text-emerald-400" />
                {language || "code"}
              </span>
              <button 
                onClick={() => navigator.clipboard.writeText(codeContent)}
                className="hover:text-white transition-colors"
                type="button"
              >
                Copy Code
              </button>
            </div>
            <pre className="p-3 overflow-x-auto text-emerald-300">
              <code>{codeContent}</code>
            </pre>
          </div>
        );
      }

      // First check for and extract markdown images: ![description](url)
      const imageRegex = /!\[(.*?)\]\((.*?)\)/g;
      const itemParts: React.ReactNode[] = [];
      let lastIndex = 0;
      let match;

      while ((match = imageRegex.exec(segment)) !== null) {
        const matchIndex = match.index;
        if (matchIndex > lastIndex) {
          itemParts.push(segment.substring(lastIndex, matchIndex));
        }
        const alt = match[1];
        const url = match[2];
        itemParts.push(
          <div key={`img-${matchIndex}`} className="my-3 flex flex-col items-center">
            <img 
              src={url} 
              alt={alt || "Generated Visual"} 
              className="max-w-full rounded-xl border border-gray-880 shadow-xl object-contain bg-slate-950/50 hover:scale-[1.02] transition-transform duration-300 max-h-[300px]"
              referrerPolicy="no-referrer"
            />
            {alt && <span className="text-[10px] text-gray-500 font-mono tracking-wider mt-1.5 uppercase font-medium">{alt}</span>}
          </div>
        );
        lastIndex = imageRegex.lastIndex;
      }

      if (lastIndex < segment.length) {
        itemParts.push(segment.substring(lastIndex));
      }

      // Now map over and parse lines (headers, list items, bold/italic markup)
      return (
        <span key={index}>
          {itemParts.map((item, ipIdx) => {
            if (typeof item === "string") {
              const lines = item.split("\n");
              return (
                <React.Fragment key={ipIdx}>
                  {lines.map((line, lIdx) => {
                    if (!line.trim()) {
                      return <div key={lIdx} className="h-2" />;
                    }

                    // 1. Headers detection (# Level)
                    const headerMatch = line.match(/^(#{1,6})\s+(.*)$/);
                    if (headerMatch) {
                      const level = headerMatch[1].length;
                      const content = headerMatch[2];
                      const formattedText = parseInlineStyling(content);
                      
                      switch (level) {
                        case 1:
                          return <h1 key={lIdx} className="text-[14.5px] font-extrabold text-neutral-100 tracking-tight mt-3 mb-1.5 font-display border-b border-gray-800 pb-1">{formattedText}</h1>;
                        case 2:
                          return <h2 key={lIdx} className="text-[13px] font-bold text-neutral-200 tracking-tight mt-3 mb-1 font-display">{formattedText}</h2>;
                        case 3:
                          return <h3 key={lIdx} className="text-xs font-semibold text-neutral-300 mt-2.5 mb-1 font-display">{formattedText}</h3>;
                        default:
                          return <h4 key={lIdx} className="text-[11px] font-bold text-gray-400 mt-2 mb-1">{formattedText}</h4>;
                      }
                    }

                    // 2. Unordered lists detection (startsWith * or -)
                    const isBulletList = line.trim().startsWith("* ") || line.trim().startsWith("- ");
                    if (isBulletList) {
                      const cleanedContent = line.trim().substring(2);
                      const formattedText = parseInlineStyling(cleanedContent);
                      return (
                        <div key={lIdx} className="flex items-start space-x-1.5 ml-3 my-1 font-sans leading-relaxed text-zinc-350">
                          <span className="text-emerald-400 mt-1.5 shrink-0 select-none text-[8px]">●</span>
                          <span className="flex-grow">{formattedText}</span>
                        </div>
                      );
                    }

                    // Standard paragraph text lines parsed for bold, italics, inline code
                    const formattedLine = parseInlineStyling(line);
                    return <div key={lIdx} className="leading-relaxed my-1 text-zinc-300">{formattedLine}</div>;
                  })}
                </React.Fragment>
              );
            }
            return item;
          })}
        </span>
      );
    });
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`relative flex flex-col justify-between rounded-xl border p-5 min-h-[280px] transition-all duration-200 ${
        theme === "light"
          ? "bg-white border-slate-200 text-slate-800 shadow-sm"
          : "bg-slate-900/50 backdrop-blur-md text-slate-100"
      } ${
        response.status === "streaming" 
          ? "border-emerald-500/50" 
          : response.status === "error"
          ? "border-rose-500/50"
          : theme === "light"
            ? "border-slate-200 hover:border-slate-300"
            : "border-slate-800/80 hover:border-slate-700/80"
      }`}
    >
      {/* Decorative colored left edge trace */}
      <div className={`absolute top-0 left-0 bottom-0 w-[3px] rounded-l-xl bg-gradient-to-b ${model.accentColor}`} />

      {/* Header */}
      <div className={`flex items-center justify-between pb-3 mb-3 border-b ml-1 ${theme === "light" ? "border-slate-100" : "border-gray-800/40"}`}>
        <div className="flex items-center space-x-2.5">
          <div className="relative">
            <span className={`flex h-2.5 w-2.5 rounded-full ${model.bgColor} ${response.status === "streaming" ? "animate-ping absolute inset-0 opacity-75" : ""}`} />
            <span className={`relative flex h-2.5 w-2.5 rounded-full ${model.bgColor}`} />
          </div>
          <div>
            <h4 className={`font-display font-extrabold text-sm tracking-tight ${theme === "light" ? "text-slate-800" : "text-neutral-200"}`}>{model.name}</h4>
            <span role="status" className="text-xs text-gray-400">
              {({idle:"Ready", loading:"Connecting…", streaming:"Replying…", completed:"Reply complete", error:"Reply failed"})[response.status]}
            </span>
          </div>
        </div>

        {/* Action badges */}
        <div className="flex items-center space-x-2">
          {response.status === "completed" && qualityAudit && (
            <span className="px-2 py-0.5 rounded bg-indigo-950/60 border border-indigo-500/30 text-[8px] font-mono text-indigo-300 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              Score: {qualityAudit.score}/100
            </span>
          )}
          {response.status === "streaming" && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-mono text-emerald-400 capitalize animate-pulse font-semibold flex items-center gap-1">
              <Zap className="w-3 h-3 text-emerald-400" />
              {wpm > 0 ? `${wpm} WPM` : "streaming"}
            </span>
          )}
          <span className={`px-2 py-0.5 rounded border text-[9px] font-mono uppercase tracking-widest ${
            theme === "light" ? "bg-slate-50 border-slate-200 text-slate-500" : "bg-gray-950/60 border-gray-800 text-neutral-500"
          }`}>
            {model.provider}
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col justify-start ml-1 overflow-hidden">
        {responseMode === "history" ? (
          <div 
            ref={scrollContainerRef}
            className={`flex-grow text-xs leading-relaxed overflow-y-auto max-h-[260px] pr-1.5 scrollbar-thin whitespace-pre-wrap font-sans ${
              theme === "light" ? "text-slate-700" : "text-neutral-300"
            }`}
          >
            {/* If history is empty and response is idle */}
            {(!history || history.length === 0) && response.status === "idle" && (
              <div className="flex flex-col items-center justify-center text-center text-gray-400 py-12">
                <Sparkles className="w-6 h-6 mb-2 opacity-30" />
                <p className="text-[10px] font-mono tracking-wider uppercase">No log data available</p>
              </div>
            )}

            {/* Display message logs */}
            {history && history.map((msg: ChatMessage) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className={`mb-4 border p-2.5 rounded-lg text-[9.5px] font-mono ${
                    theme === "light" ? "bg-slate-50 border-slate-150 text-emerald-700" : "bg-slate-950/50 border border-slate-850 text-emerald-400"
                  }`}>
                    <div className="flex justify-between items-center mb-1 text-slate-500 text-[8px] font-bold tracking-wider uppercase">
                      <span>👤 USER QUERY</span>
                      <span>{msg.timestamp}</span>
                    </div>
                    <div>{msg.content}</div>
                  </div>
                );
              } else {
                return (
                  <div key={msg.id} className="mb-5 pl-2 border-l-2 border-indigo-500/25 py-1">
                    <div className="flex justify-between items-center mb-1 text-slate-500 text-[8px] font-mono font-bold tracking-wider uppercase">
                      <span className={model.textColor}>🤖 RESPONSE</span>
                      <span>{msg.timestamp}</span>
                    </div>
                    <div className={`text-xs leading-relaxed font-sans mt-1 ${theme === "light" ? "text-slate-750" : "text-neutral-300"}`}>
                      {renderFormattedContent(msg.content)}
                    </div>
                  </div>
                );
              }
            })}

            {/* Real-time Loading / Streaming response at the bottom if active */}
            {response.status === "loading" && (
              <div className="space-y-3 py-2 border-l-2 border-emerald-500/20 pl-2">
                <div className="h-2.5 bg-slate-800/60 rounded-md animate-pulse w-[95%]" />
                <div className="h-2.5 bg-slate-800/60 rounded-md animate-pulse w-[80%]" />
                <div className="h-2.5 bg-slate-800/60 rounded-md animate-pulse w-[40%]" />
              </div>
            )}

            {response.status === "streaming" && (
              <div className="mb-5 pl-2 border-l-2 border-emerald-500/30 py-1">
                <div className="flex justify-between items-center mb-1 text-[8px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                  <span>⚡ STREAMING RESPONSE</span>
                </div>
                <div className="text-xs text-neutral-200 leading-relaxed font-sans mt-1">
                  {renderFormattedContent(response.content)}
                  <span className="inline-block w-1.5 h-3.5 ml-1 bg-emerald-400 animate-pulse align-middle" />
                </div>
              </div>
            )}

            {response.status === "error" && (
              <div className="p-4 rounded-lg bg-rose-950/10 border border-rose-900/30 text-rose-300 text-center font-mono my-4">
                <AlertTriangle className="w-5 h-5 mb-1 text-rose-500 mx-auto" />
                <p className="text-[10px] uppercase text-rose-400 font-bold">Transmission Halted</p>
                <p className="text-[9.5px]/1.4 text-rose-300/80 mt-1">
                  {response.error || "Execution terminated due to API limits."}
                </p>
              </div>
            )}
          </div>
        ) : (
          /* STANDARD OVERWRITE SOURCE (LATEST RESPONSE ONLY) BASED ON THE CURRENT LAYOUT */
          <div ref={scrollContainerRef} className="flex-grow flex flex-col justify-start overflow-hidden">
            {response.status === "idle" && (
              <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-400 py-12">
                <Sparkles className="w-6 h-6 mb-2 opacity-30" />
                <p className="text-[11px] font-mono tracking-wider uppercase pb-1">Awaiting input query</p>
                <p className="text-[9px] text-zinc-500 max-w-[200px] leading-relaxed mx-auto font-mono">Select target models, enter query, and execute.</p>
              </div>
            )}

            {response.status === "loading" && (
              <div className="flex-grow space-y-3 py-2">
                <div className={`h-3 rounded-md animate-pulse w-[95%] ${theme === "light" ? "bg-slate-200" : "bg-slate-800/60"}`} />
                <div className={`h-3 rounded-md animate-pulse w-[80%] ${theme === "light" ? "bg-slate-200" : "bg-slate-800/60"}`} />
                <div className={`h-3 rounded-md animate-pulse w-[88%] ${theme === "light" ? "bg-slate-200" : "bg-slate-800/60"}`} />
                <div className={`h-3 rounded-md animate-pulse w-[70%] ${theme === "light" ? "bg-slate-200" : "bg-slate-800/60"}`} />
              </div>
            )}

            {(response.status === "streaming" || response.status === "completed") && (
              <div className="flex-grow flex flex-col space-y-2 overflow-hidden">
                <div className={`flex-grow text-xs leading-relaxed overflow-y-auto max-h-[220px] pr-1.5 scrollbar-thin whitespace-pre-wrap font-sans ${
                  theme === "light" ? "text-slate-750" : "text-neutral-300"
                }`}>
                  {renderFormattedContent(response.content)}
                  {response.status === "streaming" && <span className="inline-block w-1.5 h-3.5 ml-1 bg-emerald-400 animate-pulse align-middle" />}
                </div>

                {/* Solaris Hallucination Guard Audit Bar */}
                {guardReport && (
                  <div className="pt-2 border-t border-slate-800/60 space-y-2">
                    <VerificationBadge
                      report={guardReport}
                      isExpanded={isGuardExpanded}
                      onExpand={() => setIsGuardExpanded(!isGuardExpanded)}
                    />
                    {isGuardExpanded && (
                      <VerificationPanel
                        report={guardReport}
                        onClose={() => setIsGuardExpanded(false)}
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {response.status === "error" && (
              <div className="flex-grow flex flex-col items-center justify-center p-4 rounded-lg bg-rose-950/10 border border-rose-900/30 text-rose-300 text-center">
                <AlertTriangle className="w-6 h-6 mb-2 text-rose-500 shrink-0" />
                <p className="font-display font-bold text-xs mb-1 text-rose-400">Response Error</p>
                <p className="text-[10px] text-rose-300/80 leading-relaxed font-mono overflow-y-auto max-h-[80px]">
                  {response.error || "A connection timeout or model quota occurred."}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Area with Stats & Controls */}
      <div className={`flex items-center justify-between pt-3 mt-3 border-t ml-1 text-gray-500 text-[10px] font-mono ${
        theme === "light" ? "border-slate-100" : "border-gray-800/40"
      }`}>
        <div className="flex items-center space-x-1.5">
          <Clock className="w-3.5 h-3.5 text-gray-500" />
          <span>
            {response.status === "idle" 
              ? "--" 
              : `${elapsedTime}s`}
          </span>
        </div>

        {/* Card Specific Controls */}
        <div className="flex items-center space-x-1">
          {onOpenChat && (
            <button
              onClick={() => onOpenChat(model.id)}
              className="p-1 px-1.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 hover:border-amber-500/30 transition-all flex items-center space-x-1 cursor-pointer"
              title="Open dedicated chatbot"
            >
              <MessageSquare className="w-3 h-3 text-amber-400" />
              <span className="text-[8px] font-bold uppercase">Chat</span>
            </button>
          )}

          {response.content && (
            <button
              onClick={handleCopy}
              className={`p-1 px-1.5 rounded border transition-colors flex items-center space-x-1 cursor-pointer ${
                theme === "light"
                  ? "bg-slate-50 hover:bg-slate-100 hover:text-slate-900 border-slate-200"
                  : "bg-gray-950/40 hover:bg-gray-900 hover:text-white border-gray-900"
              }`}
              title="Copy answer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-[8px] text-emerald-400 font-bold">COPIED</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span className="text-[8px] text-gray-500">COPY</span>
                </>
              )}
            </button>
          )}

          {response.status !== "idle" && response.status !== "streaming" && response.status !== "loading" && (
            <button
              onClick={() => onRegenerate(model.id)}
              className={`p-1 px-1.5 rounded border transition-colors flex items-center space-x-1 cursor-pointer ${
                theme === "light"
                  ? "bg-slate-50 hover:bg-[#10b981]/10 hover:text-emerald-600 border-slate-200"
                  : "bg-gray-950/40 hover:bg-[#10b981]/15 hover:text-emerald-400 border-gray-900"
              }`}
              aria-label={`${response.status === "error" ? "Retry" : "Regenerate"} ${model.name}`}
            >
              <RotateCcw className="w-3 h-3" />
              <span className="text-[8px]">{response.status === "error" ? "Retry" : "Regenerate"}</span>
            </button>
          )}
        </div>
      </div>

    </motion.div>
  );
}
