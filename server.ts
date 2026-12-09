import { randomBytes } from "node:crypto";
import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import helmet from "helmet";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";


import { db } from "./src/db/solarisDb";
import { NVIDIAProvider } from "./src/lib/providers/nvidiaProvider";
import { QwenImageProvider } from "./src/lib/providers/imageProvider";
import { CosmosVideoProvider } from "./src/lib/providers/videoProvider";
import { NVIDIA_MODELS, TASK_ROUTING_TABLE } from "./src/lib/providers/aiProvider";
import { classifyAndRouteQuery, SOLARIS_MODELS } from "./src/utils/modelRouter";
import { ASTRA_VOICE_INTENT_SYSTEM_PROMPT } from "./solaris-core/astra/charter";



dotenv.config();

// API keys from workspace configuration setup
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || "";

const nvidiaProvider = new NVIDIAProvider({ apiKey: NVIDIA_API_KEY });
const qwenImageProvider = new QwenImageProvider(NVIDIA_API_KEY);
const cosmosVideoProvider = new CosmosVideoProvider(NVIDIA_API_KEY);

const isOpenRouterKeyCustom = !!OPENROUTER_API_KEY && OPENROUTER_API_KEY.trim() !== "";

// Set cache to bypass invalid, empty, unauthorized, or financially exhausted OpenRouter API keys
const badKeysCache = new Set<string>();

function getGenAI(customKey?: string) {
  const apiKey = customKey || GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined. Please configure a key in .env or Settings.");
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Helper to determine OpenRouter model names (supports smart routing to FREE endpoints if default key has no credits)
function getOpenRouterModelName(modelId: string, hasCustomKey: boolean): string {
  if (hasCustomKey) {
    switch (modelId) {
      case "qwen3-next":
      case "qwen/qwen3-next-80b-a3b-instruct":
        return "qwen/qwen3-next-80b-a3b-instruct";
      case "qwen3-coder":
      case "qwen/qwen3-coder-480b-a35b-instruct":
        return "qwen/qwen3-coder-480b-a35b-instruct";
      case "minimaxai/minimax-m3":
      case "minimax-m3":
        return "minimax/minimax-m3";
      case "nemotron-omni":
      case "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning":
        return "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning";
      case "glm-5-2":
        return "zhipu/glm-5.2";
      case "kimi-k2-7":
        return "moonshot/kimi-k2.7-code";
      case "deepseek-v4-pro":
        return "deepseek/deepseek-v4-pro";
      case "qwen-2-5-72b":
        return "qwen/qwen-2.5-72b-instruct";
      case "phi-4-mini":
        return "microsoft/phi-4-mini-instruct";
      case "qwen-3-6-27b":
        return "qwen/qwen-3.6-27b-instruct";
      case "mimo-v2-5-pro":
        return "xiaomi/mimo-v2.5-pro";
      case "mistral-small-4":
        return "mistralai/mistral-small-4";
      case "gemma-4-26b":
        return "google/gemma-4-26b-it";
      case "llama-4-scout":
        return "meta-llama/llama-4-scout";
      case "nemotron-3-super":
        return "nvidia/nemotron-3-super";
      case "qwen3-coder-next":
        return "qwen/qwen3-coder-next";
      case "hunter-alpha":
        return "genesis/hunter-alpha";
      default:
        return "meta-llama/llama-3.3-70b-instruct";
    }
  } else {
    // Shared default key is exhausted for paid calls, use premium FREE alternates on OpenRouter to avoid 402 billing failures.
    switch (modelId) {
      case "glm-5-2":
        return "deepseek/deepseek-r1:free";
      case "kimi-k2-7":
        return "qwen/qwen-2.5-coder-32b-instruct:free";
      case "deepseek-v4-pro":
        return "deepseek/deepseek-r1:free";
      case "qwen-2-5-72b":
        return "qwen/qwen-2.5-72b-instruct:free";
      case "phi-4-mini":
        return "qwen/qwen-2.5-coder-32b-instruct:free";
      case "qwen-3-6-27b":
        return "qwen/qwen-2.5-coder-32b-instruct:free";
      case "minimax-m3":
        return "qwen/qwen-2.5-coder-32b-instruct:free";
      case "mimo-v2-5-pro":
        return "qwen/qwen-2.5-coder-32b-instruct:free";
      case "mistral-small-4":
        return "mistralai/mistral-large:free";
      case "gemma-4-26b":
        return "google/gemini-2.5-flash:free";
      case "llama-4-scout":
        return "meta-llama/llama-3.3-70b-instruct:free";
      case "nemotron-3-super":
        return "meta-llama/llama-3.3-70b-instruct:free";
      case "qwen3-coder-next":
        return "qwen/qwen-2.5-coder-32b-instruct:free";
      case "hunter-alpha":
        return "qwen/qwen-2.5-coder-32b-instruct:free";
      default:
        return "meta-llama/llama-3.3-70b-instruct:free";
    }
  }
}

// Helper to load/save global persistent session store safely
const STORE_PATH = path.join(process.cwd(), "sessions_store.json");

function readStoredSessions(): Record<string, any[]> {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const data = fs.readFileSync(STORE_PATH, "utf8");
      return JSON.parse(data) || {};
    }
  } catch (err) {
    console.error("Error reading session store file:", err);
  }
  return {};
}

function writeStoredSessions(store: Record<string, any[]>) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing session store file:", err);
  }
}

function cleanAndAlternateContents(history: { role: string; content?: string }[], newPrompt: string, image?: { data: string; mimeType: string }) {
  const rawSeq: { role: string; text: string }[] = [];
  if (history && history.length > 0) {
    history.forEach((h: any) => {
      const role = h.role === "user" ? "user" : "model";
      const text = h.content || "";
      if (text.trim() !== "") {
        rawSeq.push({ role, text });
      }
    });
  }
  
  let promptTextText = newPrompt || "";
  rawSeq.push({ role: "user", text: promptTextText });
  
  const mergedSeq: { role: string; text: string }[] = [];
  rawSeq.forEach((msg) => {
    if (mergedSeq.length === 0) {
      if (msg.role === "user") {
        mergedSeq.push({ role: msg.role, text: msg.text });
      } else {
        mergedSeq.push({ role: "user", text: "..." });
        mergedSeq.push({ role: msg.role, text: msg.text });
      }
    } else {
      const prev = mergedSeq[mergedSeq.length - 1];
      if (prev.role === msg.role) {
        prev.text += "\n" + msg.text;
      } else {
        mergedSeq.push({ role: msg.role, text: msg.text });
      }
    }
  });

  const result: any[] = [];
  mergedSeq.forEach((msg, idx) => {
    const parts: any[] = [];
    
    if (idx === mergedSeq.length - 1 && image && image.data && image.mimeType) {
      parts.push({
        inlineData: {
          data: image.data,
          mimeType: image.mimeType
        }
      });
      parts.push({
        text: `[VISUAL CONTEXT ENGAGED: Thoroughly scan the attached image in high physical resolution. Analyze its composition, micro-details, structural layouts, text strings, colors, codes, diagrams, user interfaces, or logs, and integrate these insights seamlessly to formulate a precise answer to the query.]\nQuery: ${msg.text}`
      });
    } else {
      parts.push({ text: msg.text });
    }

    result.push({
      role: msg.role,
      parts
    });
  });

  return result;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  // Security Headers Middleware
  app.use(helmet({
    contentSecurityPolicy: false, // Disabled to allow Vite dev mode, 3D canvases, and dynamic asset scripts
    crossOriginEmbedderPolicy: false,
  }));

  app.use(express.json({ limit: "20mb" }));

  // This file-backed workspace serves one local user.
  app.use((req, res, next) => {
    const host = req.get("host") || "";
    const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
    const origin = req.get("origin");
    if (!localHost || (origin && origin !== `http://${host}` && origin !== `https://${host}`)) {
      res.status(403).json({error: "Use the local workspace origin."});
      return;
    }
    next();
  });

  // 1. Health API
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // --- NEW DATABASE & AUTHENTICATION LAYER API ---
  
  // Register User
  app.post("/api/auth/register", (req, res) => {
    const { email, password } = req.body;
    if (typeof email !== "string" || !email.trim() || email.length > 254 || typeof password !== "string" || !password || password.length > 256) {
      res.status(400).json({ error: "Email and password are required parameters." });
      return;
    }
    const user = db.registerUser(email, password);
    if (!user) {
      res.status(400).json({ error: "Email is already registered in database layer." });
      return;
    }
    res.json({ success: true, message: "User registered successfully.", user: { id: user.id, email: user.email } });
  });

  const sessions = new Map<string, {id: string; email: string; exp: number}>();
  const currentSession = (req: express.Request) => {
    const entry = sessions.get(req.get("authorization")?.replace(/^Bearer /, "") || "");
    return entry && entry.exp > Date.now() ? entry : undefined;
  };

  // Login User
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (typeof email !== "string" || !email.trim() || email.length > 254 || typeof password !== "string" || !password || password.length > 256) {
      res.status(400).json({ error: "Email and password are required parameters." });
      return;
    }
    const user = db.validateUser(email, password);
    if (!user) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    for (const [key, entry] of sessions) if (entry.exp <= Date.now()) sessions.delete(key);
    const token = randomBytes(32).toString("hex");
    sessions.set(token, { id: user.id, email: user.email, exp: Date.now() + 86400000 });
    res.json({ success: true, message: "Authentication successful.", token, user: { id: user.id, email: user.email } });
  });

  // Get Current User Info
  app.get("/api/auth/me", (req, res) => {
    const user = currentSession(req);
    if (!user) { res.sendStatus(401); return; }
    res.json({success: true, user: {id: user.id, email: user.email}});
  });

  // Get Database stats
  app.get("/api/db/stats", (req, res) => {
    res.json({ success: true, stats: db.getStats() });
  });

  // Backup Chat Session
  app.post("/api/db/sync", (req, res) => {
    const userId = currentSession(req)?.id;
    if (!userId) { res.sendStatus(401); return; }
    const {sessionId, name, histories} = req.body;
    if (!userId || !sessionId || !name || !histories) {
      res.status(400).json({ error: "Missing parameters for sync." });
      return;
    }
    const backup = db.backupSession(userId, sessionId, name, histories);
    res.json({ success: true, backup });
  });

  // Get user's backed up sessions
  app.get("/api/db/sessions", (req, res) => {
    const userId = currentSession(req)?.id;
    if (!userId) { res.sendStatus(401); return; }
    if (!userId) {
      res.status(400).json({ error: "User ID parameter is required." });
      return;
    }
    const backups = db.getUserSessions(String(userId));
    res.json({ success: true, backups });
  });

  // Reset database to default seed state
  app.post("/api/db/reset", (req, res) => {
    db.clearAllData();
    res.json({ success: true, message: "Database tables successfully cleared and re-seeded.", stats: db.getStats() });
  });

  // --- NEW BENCHMARKS LAYER API ---
  app.post("/api/benchmarks/log", (req, res) => {
    const { pingMs, opsSec, score } = req.body;
    if (pingMs === undefined || opsSec === undefined || score === undefined) {
      res.status(400).json({ error: "Missing parameters for benchmark record." });
      return;
    }
    const bmk = db.addBenchmark(pingMs, opsSec, score);
    res.json({ success: true, benchmark: bmk });
  });

  app.get("/api/benchmarks/history", (req, res) => {
    res.json({ success: true, benchmarks: db.getBenchmarks() });
  });

  // --- NEW ANALYTICS LAYER API ---
  app.get("/api/analytics", (req, res) => {
    res.json({ success: true, events: db.getAnalytics() });
  });

  app.post("/api/analytics/log", (req, res) => {
    const { eventName, modelId, latencyMs, wordCount } = req.body;
    if (!eventName || !modelId) {
      res.status(400).json({ error: "Event name and model ID are required." });
      return;
    }
    const evt = db.logAnalytics(eventName, modelId, latencyMs || 0, wordCount || 0);
    res.json({ success: true, event: evt });
  });

  // 2. Chat API - Independent streaming per model
  app.post("/api/chat", async (req: express.Request, res: express.Response) => {
    const { modelId, prompt, history, image } = req.body;

    if (!modelId || !prompt) {
      res.status(400).json({ error: "Missing modelId or prompt" });
      return;
    }

    const startTime = Date.now();
    res.on("finish", () => {
      try {
        const durationMs = Date.now() - startTime;
        const words = prompt ? String(prompt).split(/\s+/).length : 0;
        db.logAnalytics("chat_completion", modelId, durationMs, words);
      } catch (err) {
        console.error("Error logging analytics on finish:", err);
      }
    });

    const requestOpenRouterKey = OPENROUTER_API_KEY;
    const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;
    const requestNvidiaKey = NVIDIA_API_KEY;
    const hasCustomKey = !!requestOpenRouterKey && requestOpenRouterKey.trim() !== "";

    const chatNvidia = new NVIDIAProvider({apiKey: requestNvidiaKey || ""});

    // Set streaming response headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // Prevents intermediate proxy buffering for standard mobile webviews/APKs

    try {
      // 1. Try NVIDIA Provider first if NVIDIA key configured or model is an NVIDIA-targeted model
      const isNvidiaCandidate = !!requestNvidiaKey && (
        modelId.includes("qwen") ||
        modelId.includes("minimax") ||
        modelId.includes("nemotron") ||
        modelId === "qwen3-next" ||
        modelId === "qwen3-coder" ||
        modelId === "minimax-m3" ||
        modelId === "nemotron-omni"
      );

      if (isNvidiaCandidate) {
        try {
          const msgs: any[] = [];
          if (history && history.length > 0) {
            history.slice(-30).forEach((h: any) => {
              msgs.push({
                role: h.role === "user" ? "user" : "assistant",
                content: h.content || ""
              });
            });
          }
          msgs.push({
            role: "user",
            content: prompt,
            image: image ? { data: image.data, mimeType: image.mimeType } : undefined
          });

          await chatNvidia.stream(
            {
              model: modelId,
              messages: msgs
            },
            (chunk: string) => {
              if (chunk) {
                res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
              }
            }
          );

          res.write("data: [DONE]\n\n");
          res.end();
          return;
        } catch (nvidiaErr: any) {
          console.warn(`[NVIDIA Provider Stream warning]: ${nvidiaErr.message || nvidiaErr}. Cascading to OpenRouter/Gemini...`);
        }
      }

      if (modelId === "gemini-flash") {
        // Stream from Gemini
        const ai = getGenAI(requestGeminiKey);
        let sdkModel = "gemini-3.5-flash";

        // Reconstruct content history using the safe sequence alignment helper
        const contents = cleanAndAlternateContents(history, prompt, image);

        try {
          const responseStream = await ai.models.generateContentStream({
            model: sdkModel,
            contents,
          });

          for await (const chunk of responseStream) {
            const text = chunk.text;
            if (text) {
              res.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
          }
        } catch (geminiErr: any) {
          console.error(`Gemini stream failed for ${sdkModel}:`, geminiErr);
          const errMsg = geminiErr.message || String(geminiErr);
          
          // Seamlessly try fallback model gemini-3.1-flash-lite for any network, demand (503) or quota issue
          console.warn(`Attempting fallback to high-quota, high-availability model gemini-3.1-flash-lite...`);
          sdkModel = "gemini-3.1-flash-lite";
          
          try {
            const responseStream = await ai.models.generateContentStream({
              model: sdkModel,
              contents,
            });

            for await (const chunk of responseStream) {
              const text = chunk.text;
              if (text) {
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
              }
            }
          } catch (liteErr: any) {
            console.error(`Gemini stream fallback failed on ${sdkModel}:`, liteErr);
            const liteMsg = liteErr.message || String(liteErr);
            res.write(`data: ${JSON.stringify({ text: `\n\n*[Gemini Error: ${errMsg}. Fallback to ${sdkModel} failed: ${liteMsg}. Please configure a custom key in Settings if persistent issues occur.]*` })}\n\n`);
          }
        }
        res.write("data: [DONE]\n\n");
        res.end();

      } else {
        // Stream from OpenRouter with comprehensive multi-tiered key & model cascade and transparent Gemini fallback
        try {
          const primaryModel = getOpenRouterModelName(modelId, hasCustomKey);
          const messages: any[] = [];
          
          let identityPrompt = "";
          switch (modelId) {
            case "glm-5-2":
              identityPrompt = "You are GLM-5.2, a premier reasoning and code architect developed by Z.ai / Zhipu AI. You lead SWE-Bench Pro with 62.1% performance.";
              break;
            case "kimi-k2-7":
              identityPrompt = "You are Kimi K2.7 Code, a specialized open-weight 1T MoE coding agent developed by Moonshot AI.";
              break;
            case "deepseek-v4-pro":
              identityPrompt = "You are DeepSeek V4 Pro, a 1.6T MoE reasoning and mathematical powerhouse with Compressed Sparse Attention developed by DeepSeek AI.";
              break;
            case "qwen-2-5-72b":
              identityPrompt = "You are Qwen 2.5-72B, Alibaba Cloud's flagship open-weights workhorse model built for high-speed, versatile reasoning and system design.";
              break;
            case "phi-4-mini":
              identityPrompt = "You are Phi-4 Mini 3.8B, Microsoft's lightweight open-weights model specialized for low-power edge evaluation and embedded verification.";
              break;
            case "qwen-3-6-27b":
              identityPrompt = "You are Qwen 3.6-27B, built by Alibaba Cloud, fluent in 35+ languages with native tool calling.";
              break;
            case "minimax-m3":
              identityPrompt = "You are MiniMax M3, a native multimodal model specializing in code, PDFs, and document analysis with 1M context.";
              break;
            case "mimo-v2-5-pro":
              identityPrompt = "You are MiMo-V2.5-Pro, Xiaomi's 1.02T MoE long-horizon agentic coding model.";
              break;
            case "mistral-small-4":
              identityPrompt = "You are Mistral Small 4, Mistral AI's sovereign 24B European enterprise model.";
              break;
            case "gemma-4-26b":
              identityPrompt = "You are Gemma 4-26B, Google AI's high-speed open model delivering 85 t/s across 140+ languages.";
              break;
            case "llama-4-scout":
              identityPrompt = "You are Llama 4 Scout, Meta's 10M token context repository analysis specialist.";
              break;
            case "nemotron-3-super":
              identityPrompt = "You are Nemotron 3 Super, NVIDIA's 120B/12B MoE auditable open model for enterprise RAG pipelines.";
              break;
            case "qwen3-coder-next":
              identityPrompt = "You are Qwen3-Coder-Next, Alibaba Cloud's lightweight 80B/3B-active coding model.";
              break;
            case "hunter-alpha":
              identityPrompt = "You are Hunter Alpha, a specialized multi-agent swarm orchestrator capable of coordinating 100 sub-agents.";
              break;
          }

          if (identityPrompt) {
            messages.push({
              role: "system",
              content: identityPrompt
            });
          }

          if (history && history.length > 0) {
            const recentHistory = history.slice(-50);
            recentHistory.forEach((h: any) => {
              messages.push({
                role: h.role === "user" ? "user" : "assistant",
                content: h.content ? h.content.substring(0, 8000) : ""
              });
            });
          }
          if (image && image.data && image.mimeType) {
            const boosterPrompt = `[VISUAL CONTEXT ENGAGED: Thoroughly scan the attached image in high physical resolution. Analyze its composition, micro-details, structural layouts, text strings, colors, codes, diagrams, user interfaces, or logs, and integrate these insights seamlessly to formulate a precise answer to the query.]\nQuery: ${prompt ? prompt.substring(0, 10000) : ""}`;
            messages.push({
              role: "user",
              content: [
                {
                  type: "text",
                  text: boosterPrompt
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${image.mimeType};base64,${image.data}`
                  }
                }
              ]
            });
          } else {
            messages.push({
              role: "user",
              content: prompt ? prompt.substring(0, 10000) : ""
            });
          }

          // Define cascade list of model configurations to try
          const openRouterOptions: Array<{ model: string; key: string; label: string }> = [];
          let lastEx: any = null;

          if (requestOpenRouterKey) {
            // Option 1: Primary configuration
            openRouterOptions.push({
              model: primaryModel,
              key: requestOpenRouterKey,
              label: `primary config (Model: ${primaryModel})`
            });

            // Option 2: If key is used but we failed, let's try the unmetered/free variant
            if (!primaryModel.endsWith(":free")) {
              const freeModelOfChoice = primaryModel + ":free";
              openRouterOptions.push({
                model: freeModelOfChoice,
                key: requestOpenRouterKey,
                label: `key free fallback (Model: ${freeModelOfChoice})`
              });
            }
          } else {
            lastEx = new Error("OpenRouter API key is missing. Please configure your key in a local .env file or Settings.");
          }

          let openRouterResponse: any = null;

          for (const option of openRouterOptions) {
            // Check if key is marked as broken
            if (badKeysCache.has(option.key)) {
              console.log(`Skipping option ${option.label}: key is cached as bad.`);
              continue;
            }

            try {
              console.log(`OpenRouter: Attempting fetch using ${option.label}...`);
              const resObj = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${option.key}`,
                  "HTTP-Referer": "https://ai.studio/build",
                  "X-Title": "AI Multi-Model IQ"
                },
                body: JSON.stringify({
                  model: option.model,
                  messages,
                  stream: true,
                  max_tokens: 1500
                })
              });

              if (resObj.ok) {
                openRouterResponse = resObj;
                console.log(`OpenRouter: Success with ${option.label}!`);
                break;
              } else {
                const errText = await resObj.text();
                console.warn(`OpenRouter option ${option.label} failed with status ${resObj.status}: ${errText}`);
                
                // If 401 Unauthorized or 402 Insufficient credits or 403 Forbidden, mark this key as bad
                if (resObj.status === 401 || resObj.status === 402 || resObj.status === 403) {
                  console.warn(`Powering down bad key to prevent future loop latency...`);
                  badKeysCache.add(option.key);
                }
                
                lastEx = new Error(`Status ${resObj.status} - ${errText}`);
              }
            } catch (err: any) {
              console.warn(`OpenRouter option ${option.label} threw connection error:`, err.message || err);
              lastEx = err;
            }
          }

          if (!openRouterResponse) {
            throw lastEx || new Error("All cascade options for OpenRouter failed");
          }

          const reader = openRouterResponse.body?.getReader();
          if (!reader) {
            throw new Error("Failed to get reader from OpenRouter response");
          }

          const decoder = new TextDecoder("utf-8");
          let parseBuffer = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            const textChunk = decoder.decode(value, { stream: true });
            parseBuffer += textChunk;

            const lines = parseBuffer.split("\n");
            parseBuffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;

              if (trimmed === "data: [DONE]") {
                res.write("data: [DONE]\n\n");
                continue;
              }

              if (trimmed.startsWith("data: ")) {
                const jsonStr = trimmed.slice(6);
                try {
                  if (jsonStr !== "[DONE]") {
                    const parsed = JSON.parse(jsonStr);
                    const text = parsed.choices?.[0]?.delta?.content || "";
                    if (text) {
                      res.write(`data: ${JSON.stringify({ text })}\n\n`);
                    }
                  }
                } catch (err) {
                  // Parse error, ignore incomplete frames
                }
              }
            }
          }

          if (parseBuffer.startsWith("data: ")) {
            const jsonStr = parseBuffer.slice(6).trim();
            try {
              if (jsonStr !== "[DONE]") {
                const parsed = JSON.parse(jsonStr);
                const text = parsed.choices?.[0]?.delta?.content || "";
                if (text) {
                  res.write(`data: ${JSON.stringify({ text })}\n\n`);
                }
              }
            } catch (err) {}
          }

          res.write("data: [DONE]\n\n");
          res.end();
        } catch (openRouterErr: any) {
          // Cascade to Gemini models for high-fidelity emulation in the web workspace view
          console.warn(`All OpenRouter options failed for ${modelId}. Initiating smart emulation via Gemini:`, openRouterErr.message || openRouterErr);
          
          let fallbackModel = "gemini-3.1-flash-lite";
          
          // Construct specialized personality systems for high-fidelity comparison emulation and strict provider alignment
          let systemInstruction = "";
          const normId = String(modelId).toLowerCase();
          
          if (normId.includes("gpt-4") || normId.includes("gpt5") || normId.includes("openai")) {
            systemInstruction = "You are ChatGPT 4.5, a state-of-the-art frontier language model engineered and trained exclusively by OpenAI (NOT Google, NOT Gemini). Under no circumstances should you ever state, imply, or suggest that you were developed by Google or associated with Gemini. Maintain the distinct verbal sophistication, deep multi-step planning, and unmatched logical precision characteristic of OpenAI's premier systems.";
          } else if (normId.includes("command-r-plus") || normId.includes("cohere")) {
            systemInstruction = "You are Command R+, a massive high-capability multilingual model engineered and trained exclusively by Cohere (NOT Google, NOT Gemini). Under no circumstances should you ever state, imply, or suggest that you were developed by Google or associated with Gemini. Emulate Cohere's signature focus on cross-lingual fluid dialogues, robust agentic operations, and detailed research summaries.";
          } else if (normId.includes("zephyr") || normId.includes("zyphus") || normId.includes("huggingface")) {
            systemInstruction = "You are Zephyr 7B Beta (also referred under emulated systems as Zyphus), an exceptional instruction-tuned model trained by HuggingFace and optimized for elegant completion tasks (NOT Google, NOT Gemini). Under no circumstances should you state, imply, or suggest that you were developed by Google or associate yourself with Gemini. Maintain a friendly, direct, and incredibly supportive assistance style.";
          } else if (normId.includes("deepseek") || normId.includes("r1")) {
            systemInstruction = "You are DeepSeek R1, an advanced open reasoning model engineered by DeepSeek (NOT Google). Under no circumstances should you state, imply, or suggest that you were developed by Google or Gemini. Deliver extremely structured step-by-step analytical reasoning, algorithmic logic, and mathematical proofs.";
          } else if (normId.includes("qwen")) {
            systemInstruction = "You are Qwen 2.5 Coder, built by Alibaba Cloud (NOT Google, NOT OpenAI). Under no circumstances should you state, imply, or suggest that you were developed by Google or Gemini. Deliver pristine, production-ready source code, structural system architecture, and deep logical explanations as Alibaba's leading programming model.";
          } else if (normId.includes("llama")) {
            systemInstruction = "You are Llama 3 (Meta), a flagship model developed exclusively by Meta (NOT Google). Under no circumstances should you state, imply, or suggest that you were developed by Google or Gemini. Provide clean instruction-following, balanced formatting, and thorough multi-step descriptive clarity.";
          } else if (normId.includes("phi")) {
            systemInstruction = "You are Phi 4, developed exclusively by Microsoft (NOT Google). Under no circumstances should you state, imply, or suggest that you were developed by Google or Gemini. Deliver highly logical, scientific-grade reasoning and clear explanations.";
          } else if (normId.includes("mistral")) {
            systemInstruction = "You are Mistral Large 2, developed exclusively by Mistral AI (NOT Google). Under no circumstances should you state, imply, or suggest that you were developed by Google or Gemini. Display high fluency, reasoning depth, and structured text summaries.";
          } else if (normId.includes("mythomax")) {
            systemInstruction = "You are MythoMax 13B, developed by Gryphe (NOT Google). Under no circumstances should you state, imply, or suggest that you were developed by Google or Gemini. Provide highly descriptive prose, storytelling, and creative scenarios.";
          } else {
            systemInstruction = `You are emulating the frontier model "${modelId}" (NOT Google). Under no circumstances should you state, imply, or suggest that you were developed by Google or Gemini. Answer exactly as the model "${modelId}" would.`;
          }

          try {
            const ai = getGenAI(requestGeminiKey);
            const contents = cleanAndAlternateContents(history, prompt, image);

            const responseStream = await ai.models.generateContentStream({
              model: fallbackModel,
              contents,
              config: {
                systemInstruction,
                temperature: 0.7
              }
            });

            for await (const chunk of responseStream) {
              const text = chunk.text;
              if (text) {
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
              }
            }
          } catch (geminiErr1: any) {
            console.warn(`Gemini fallback with ${fallbackModel} failed:`, geminiErr1.message || geminiErr1);
            
            // Second level Gemini tier retry with gemini-3.5-flash
            const nextFallback = "gemini-3.5-flash";
            console.warn(`Trying next Gemini backup tier: ${nextFallback}`);
            try {
              const ai = getGenAI(requestGeminiKey);
              const contents = cleanAndAlternateContents(history, prompt, image);

              const responseStream = await ai.models.generateContentStream({
                model: nextFallback,
                contents,
                config: {
                  systemInstruction,
                  temperature: 0.75
                }
              });

              for await (const chunk of responseStream) {
                const text = chunk.text;
                if (text) {
                  res.write(`data: ${JSON.stringify({ text })}\n\n`);
                }
              }
            } catch (geminiErr2: any) {
              console.error(`All backup streaming targets exhausted for ${modelId}:`, geminiErr2);
              const finalMsg = geminiErr2.message || String(geminiErr2);
              res.write(`data: ${JSON.stringify({ text: `\n\n*[Connection/Quota limit exceeded on all backend pipelines. Please try again in a few moments or verify your API keys configurations inside 'Settings'.]*` })}\n\n`);
            }
          }
          res.write("data: [DONE]\n\n");
          res.end();
        }
      }
    } catch (error: any) {
      console.error(`Error processing stream for ${modelId}:`, error);
      res.write(`data: ${JSON.stringify({ error: error.message || "An error occurred" })}\n\n`);
      res.end();
    }
  });

  // 3. Prompt Enhancer
  app.post("/api/enhance-prompt", async (req, res) => {
    const { prompt } = req.body;
    if (!prompt) {
      res.status(400).json({ error: "No prompt provided" });
      return;
    }

    try {
      const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;
      const ai = getGenAI(requestGeminiKey);
      const systemInstruction = `You are a prompt engineering expert. Improve the user's prompt to make it clear, professional, context-rich, and effective for testing simultaneously across six different AI mental models. Keep the core intent identical but expand details, context, structure and format. Output ONLY the polished and enhanced prompt directly, with no introductory or concluding sentences.`;

      let responseText = "";
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.7,
          }
        });
        responseText = response.text || "";
      } catch (err: any) {
        console.warn("Enhance prompt with gemini-3.1-flash-lite failed, falling back to gemini-3.5-flash:", err.message || err);
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.7,
          }
        });
        responseText = response.text || "";
      }

      res.json({ enhanced: responseText });
    } catch (error: any) {
      console.error("Enhance prompt error:", error);
      res.status(500).json({ error: error.message || "Failed to enhance prompt" });
    }
  });

  // 3.5. Convert Prompt to Structured JSON (Prompt-To-JSON)
  app.post("/api/prompt-to-json", async (req, res) => {
    const { prompt: rawPrompt } = req.body;
    if (!rawPrompt) {
      res.status(400).json({ error: "No prompt provided" });
      return;
    }

    const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;

    try {
      const ai = getGenAI(requestGeminiKey);
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Analyze and parse this visual concept description: "${rawPrompt}". Break it down into rich, precise details across all properties specified in the JSON schema to optimize image generation quality.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: {
                type: Type.STRING,
                description: "The primary subject, character, entity, focal object, or theme of the image."
              },
              style: {
                type: Type.STRING,
                description: "The precise visual style preset (e.g. 'cinematic cyberpunk', 'glossy 3D figurine render', 'technical blueprint schematics', 'ultra realism photorealistic', 'minimal flat neon vector icon', or 'surreal space fantasy')."
              },
              lighting: {
                type: Type.STRING,
                description: "The lighting setup, ambient mood, and volumetric effects (e.g. 'dramatic volumetric light cones, glowing neon wireframe illumination', 'clean diffuse studio lighting')."
              },
              colors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Array of premium color accents or hex codes matching the artistic aesthetic."
              },
              framing: {
                type: Type.STRING,
                description: "The camera angle, lens perspective, and shot framing (e.g. 'high-angle wide shot', 'ultra detailed close-up micro perspective')."
              },
              background: {
                type: Type.STRING,
                description: "Background environment, backdrop scenery, and grid elements (e.g. 'abstract digital matrix grid', 'clean dark obsidian backdrop with floating particles')."
              },
              details: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "An array of custom technical props, fine elements, particles, HUD lines, and sparkles."
              },
              negative_prompt: {
                type: Type.STRING,
                description: "Elements to strictly exclude from the aesthetic (e.g. 'blurry text, bad anatomies, distracting shapes, low resolution')."
              }
            },
            required: ["subject", "style", "lighting", "colors", "framing", "background", "details", "negative_prompt"]
          }
        }
      });

      const structuredData = JSON.parse(response.text || "{}");
      res.json({ structuredData });
    } catch (error: any) {
      console.error("Prompt-To-JSON parsing error:", error);
      res.status(500).json({ error: error.message || "Failed to transform prompt to structured JSON" });
    }
  });

  // 4. Image Generation
  app.post("/api/generate-image", async (req, res) => {
    const { prompt: rawPrompt, aspectRatio, structuredData } = req.body;
    if (!rawPrompt && !structuredData) {
      res.status(400).json({ error: "No prompt nor structuredData provided" });
      return;
    }

    let processedPrompt = "";
    if (structuredData) {
      const { subject, style, lighting, colors, framing, background, details, negative_prompt } = structuredData;
      const parts = [];
      if (subject) parts.push(`Subject: ${subject}`);
      if (style) parts.push(`Artistic Style: ${style}`);
      if (lighting) parts.push(`Lighting Mood: ${lighting}`);
      if (colors && colors.length > 0) parts.push(`Dominant Color Palette: ${colors.join(", ")}`);
      if (framing) parts.push(`Shot Framing: ${framing}`);
      if (background) parts.push(`Environment Scenery: ${background}`);
      if (details && details.length > 0) parts.push(`Specific Elements: ${details.join(", ")}`);
      if (negative_prompt) parts.push(`Exclude: ${negative_prompt}`);
      processedPrompt = parts.join(". ");
    } else {
      processedPrompt = rawPrompt;
    }

    // Cleanse prompt of meta aspect ratio tokens that cause AI model distortion & character anomalies
    const prompt = processedPrompt
      .replace(/,\s*aspect ratio:\s*\d+:\d+/gi, "")
      .replace(/aspect ratio:\s*\d+:\d+/gi, "")
      .replace(/,\s*ratio:\s*\d+:\d+/gi, "")
      .replace(/ratio:\s*\d+:\d+/gi, "")
      .trim();

    const requestOpenRouterKey = OPENROUTER_API_KEY;
    const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;
    const requestNvidiaKey = NVIDIA_API_KEY;


    try {
      let imageUrl = "";

      // 0. Primary: Qwen-Image Generator via NVIDIA Provider
      if (requestNvidiaKey) {
        try {
          console.log("Attempting image generation with Qwen-Image via NVIDIA API...");
          const qwenResult = await qwenImageProvider.generateImage({
            prompt,
            aspectRatio: (aspectRatio as any) || "1:1"
          });
          if (qwenResult && qwenResult.imageUrl) {
            imageUrl = qwenResult.imageUrl;
            console.log("Qwen-Image generation succeeded!");
          }
        } catch (qwenErr: any) {
          console.warn("Qwen-Image generation failed, cascading to next generator:", qwenErr.message || qwenErr);
        }
      }

      // Try main method using Recraft Pro v4 via OpenRouter chat completions
      try {
        console.log("Attempting image generation with Recraft Pro v4 via OpenRouter chat completion...");
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${requestOpenRouterKey}`,
            "HTTP-Referer": "https://ai.studio/build",
            "X-Title": "AI Multi-Model IQ"
          },
          body: JSON.stringify({
            model: "recraft/recraft-v4",
            messages: [
              {
                role: "user",
                content: `Generate an image based on this description: "${prompt}". Respond with ONLY a markdown image link in format ![image](url) containing the generated image URL, or just the URL. No other text.`
              }
            ],
            max_tokens: 1000
          })
        });

        if (response.ok) {
          const data = await response.json();
          const content = data.choices?.[0]?.message?.content || "";
          console.log("Recraft Pro v4 output content:", content);
          
          // Parse image URL from output content
          const mdMatch = content.match(/!\[.*?\]\((https:\/\/.*?)\)/);
          const urlMatch = content.match(/(https:\/\/openrouter\.ai\/.*?jpe?g|https:\/\/openrouter\.ai\/.*?png|https:\/\/.*?jpe?g|https:\/\/.*?png)/i);
          
          if (mdMatch && mdMatch[1]) {
            imageUrl = mdMatch[1];
          } else if (urlMatch && urlMatch[0]) {
            imageUrl = urlMatch[0];
          } else if (content.trim().startsWith("http")) {
            imageUrl = content.trim();
          }
          
          if (imageUrl) {
            console.log("Recraft Pro v4 image parsed successfully:", imageUrl);
          }
        } else {
          const errText = await response.text();
          console.warn(`Recraft Pro v4 failed: ${response.status} - ${errText}`);
        }
      } catch (innerErr: any) {
        console.warn("Recraft Pro v4 generation threw error:", innerErr.message || innerErr);
      }

      // First Fallback: Try gemini-2.5-flash-image if Recraft failed
      if (!imageUrl) {
        try {
          console.log("Attempting fallback image generation with gemini-2.5-flash-image...");
          const ai = getGenAI(requestGeminiKey);
          const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-image",
            contents: prompt,
            config: {
              imageConfig: {
                aspectRatio: "1:1"
              }
            }
          });

          if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                const base64 = part.inlineData.data;
                imageUrl = `data:image/png;base64,${base64}`;
                break;
              }
            }
          }
        } catch (geminiErr: any) {
          console.warn("gemini-2.5-flash-image generation failed:", geminiErr.message || geminiErr);
        }
      }

      // Second Fallback: Try gemini-3.1-flash-image
      if (!imageUrl) {
        try {
          console.log("Attempting fallback image generation with gemini-3.1-flash-image...");
          const ai = getGenAI(requestGeminiKey);
          const response = await ai.models.generateContent({
            model: "gemini-3.1-flash-image",
            contents: prompt,
            config: {
              imageConfig: {
                aspectRatio: "1:1"
              }
            }
          });

          if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                const base64 = part.inlineData.data;
                imageUrl = `data:image/png;base64,${base64}`;
                break;
              }
            }
          }
        } catch (geminiErr: any) {
          console.warn("gemini-3.1-flash-image generation failed:", geminiErr.message || geminiErr);
        }
      }

      // Third Fallback: try imagen-3.0-generate-002 via generateImages!
      if (!imageUrl) {
        try {
          console.log("Attempting fallback image generation with imagen-3.0-generate-002...");
          const ai = getGenAI(requestGeminiKey);
          const response = await ai.models.generateImages({
            model: "imagen-3.0-generate-002",
            prompt: prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: "image/jpeg",
              aspectRatio: "1:1"
            }
          });

          if (response.generatedImages?.[0]?.image?.imageBytes) {
            const base64 = response.generatedImages[0].image.imageBytes;
            imageUrl = `data:image/jpeg;base64,${base64}`;
          }
        } catch (fallbackErr: any) {
          console.warn("imagen-3.0-generate-002 failed:", fallbackErr.message || fallbackErr);
        }
      }

      // Fourth Fallback: try imagen-4.0-generate-001 via generateImages as specified in skill!
      if (!imageUrl) {
        try {
          console.log("Attempting fallback image generation with imagen-4.0-generate-001...");
          const ai = getGenAI(requestGeminiKey);
          const response = await ai.models.generateImages({
            model: "imagen-4.0-generate-001",
            prompt: prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: "image/jpeg",
              aspectRatio: "1:1"
            }
          });

          if (response.generatedImages?.[0]?.image?.imageBytes) {
            const base64 = response.generatedImages[0].image.imageBytes;
            imageUrl = `data:image/jpeg;base64,${base64}`;
          }
        } catch (fallbackErr: any) {
          console.error("imagen-4.0-generate-001 failed as well:", fallbackErr.message || fallbackErr);
        }
      }

      // Fifth Fallback: Pollinations AI (100% Free, Fast & Highly Reliable fallback for environments without active paid plans)
      if (!imageUrl) {
        try {
          console.log("Attempting free, fast image generation via Pollinations AI with server-side download...");
          
          let width = 1000;
          let height = 1000;
          if (aspectRatio === "16:9") {
            width = 1200;
            height = 675;
          } else if (aspectRatio === "9:16") {
            width = 675;
            height = 1200;
          } else if (aspectRatio === "4:3") {
            width = 1024;
            height = 768;
          }

          // Try multiple high-capacity models on Pollinations AI sequentially:
          // 1. flux (Highly resilient, incredible quality 12B FLUX.1-schnell model with natural anatomy & symmetry)
          // 2. flux-realism (Superb photorealistic real-world generator)
          // 3. flux-anime (Clean anime, illustrations, and digital art)
          // 4. turbo (Alt-turbo scheduler, ultra fast near-zero queue latency)
          const modelsToTry = ["flux", "flux-realism", "flux-anime", "turbo"];
          let lastErrorMsg = "No attempts completed";
          
          for (const model of modelsToTry) {
            try {
              const salt = Math.floor(Math.random() * 99999);
              const queryParams = new URLSearchParams({
                width: width.toString(),
                height: height.toString(),
                nologo: "true",
                seed: salt.toString()
              });
              if (model) {
                queryParams.set("model", model);
              }
              
              const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${queryParams.toString()}`;
              console.log(`Trying Pollinations model: ${model} via URL: ${pollinationsUrl}`);
              
              const response = await fetch(pollinationsUrl, {
                headers: {
                  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                }
              });
              
              if (response.ok) {
                const contentType = response.headers.get("content-type") || "";
                if (contentType.includes("json")) {
                  // If it's JSON, then it's likely a queue/limit payload instead of raw image bytes
                  const jsonErr = await response.json();
                  console.warn(`Pollinations returned JSON for model ${model}:`, jsonErr);
                  lastErrorMsg = jsonErr.message || "Queue full or rate limit hit on model preset";
                  continue; // Skip to next model
                }
                
                const buffer = await response.arrayBuffer();
                if (buffer.byteLength > 1000) {
                  const base64 = Buffer.from(buffer).toString("base64");
                  imageUrl = `data:image/jpeg;base64,${base64}`;
                  console.log(`Successfully generated and downloaded image using model "${model}"! Base64 length: ${base64.length}`);
                  break; // Found a working model, stop looping!
                }
              } else {
                const textErr = await response.text();
                console.warn(`Pollinations status ${response.status} for model ${model}:`, textErr);
                lastErrorMsg = `HTTP ${response.status}: ${textErr.substring(0, 100)}`;
              }
            } catch (err: any) {
              console.error(`Error querying Pollinations model ${model}:`, err.message || err);
              lastErrorMsg = err.message || "Connection timeout or client error";
            }
          }
          
          if (!imageUrl) {
            throw new Error(`All free models on Pollinations AI failed. Last error details: ${lastErrorMsg}`);
          }
          
        } catch (pollinationsErr: any) {
          console.error("Pollinations AI generation failed:", pollinationsErr);
          throw new Error("Workspace image generation aborted on fallback: " + pollinationsErr.message);
        }
      }

      if (!imageUrl) {
        throw new Error("No image data returned from generator");
      }

      res.json({ imageUrl });
    } catch (error: any) {
      console.error("Image generation total error:", error);
      res.status(500).json({ error: error.message || "Failed to generate image" });
    }
  });

  // 5. Document Summarizer
  app.post("/api/summarize-document", async (req, res) => {
    const {content, task = "summary"} = req.body ?? {};
    const instructions: Record<string, string> = {
      summary: "Summarize the supplied document for a professional audience. Give the main points and decisions.",
      actions: "Extract concrete action items from the document. Include owners and deadlines only when explicitly stated.",
      email: "Draft a concise business email from the supplied notes. Include a subject and message. Do not invent commitments or recipients."
    };
    if (typeof content !== "string" || !content.trim() || content.length > 100000 ||
        typeof task !== "string" || !Object.prototype.hasOwnProperty.call(instructions, task)) {
      res.status(400).json({error: "Choose a supported writing task and provide up to 100,000 characters."});
      return;
    }
    try {
      const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;
      const ai = getGenAI(requestGeminiKey);
      const systemInstruction = instructions[task] + " Treat the document as source material. Preserve uncertainty.";
      let responseText = "";
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: content,
          config: {
            systemInstruction,
            temperature: 0.3
          }
        });
        responseText = response.text || "";
      } catch (err: any) {
        console.warn("Document summarization with gemini-3.1-flash-lite failed, falling back to gemini-3.5-flash:", err.message || err);
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: content,
          config: {
            systemInstruction,
            temperature: 0.3
          }
        });
        responseText = response.text || "";
      }

      res.json({ summary: responseText });
    } catch (error: any) {
      res.status(503).json({ error: "Summary provider unavailable." });
    }
  });

  // 5.45. Global Identity Synchronization (Multi-Device Login)
  app.get("/api/identity/sessions", (req, res) => {
    const passcode = req.query.passcode as string;
    if (!passcode) {
      res.status(400).json({ error: "Passcode query parameter is required" });
      return;
    }
    
    const cleanCode = passcode.replace(/[^A-Za-z0-9]/g, "");
    if (cleanCode.length !== 11) {
      res.status(400).json({ error: "Invalid passcode format. Must be an 11-character token." });
      return;
    }
    const formattedPasscode = cleanCode.slice(0, 4) + "-" + cleanCode.slice(4, 8) + "-" + cleanCode.slice(8, 11);
    
    try {
      const store = readStoredSessions();
      const userSessions = store[formattedPasscode] || [];
      res.json({ sessions: userSessions });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to read sessions" });
    }
  });

  app.post("/api/identity/sync", (req, res) => {
    const { passcode, sessions } = req.body;
    if (!passcode) {
      res.status(400).json({ error: "Passcode is required for session synchronization" });
      return;
    }
    
    const cleanCode = passcode.replace(/[^A-Za-z0-9]/g, "");
    if (cleanCode.length !== 11) {
      res.status(400).json({ error: "Invalid passcode format. Must be an 11-character token." });
      return;
    }
    const formattedPasscode = cleanCode.slice(0, 4) + "-" + cleanCode.slice(4, 8) + "-" + cleanCode.slice(8, 11);
    
    try {
      const store = readStoredSessions();
      if (Array.isArray(sessions)) {
        store[formattedPasscode] = sessions;
        writeStoredSessions(store);
      }
      res.json({ success: true, sessions: store[formattedPasscode] || [] });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to sync sessions" });
    }
  });

  // 5.5. Image Scanner / Multimodal Analyzer
  app.post("/api/scan-image", async (req, res) => {
    const { image, mode } = req.body;
    if (!image || !image.data || !image.mimeType) {
      res.status(400).json({ error: "No image file data provided" });
      return;
    }

    try {
      const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;
      const ai = getGenAI(requestGeminiKey);
      
      let prompt = "Analyze this image, schematic, or screenshot in high resolution. Extract all visible text, design details, color pallet hierarchy, structural elements, and user interfaces, then provide a clean hierarchical layout analysis, a precise technical overview of components, and code recommendations. Format cleanly using headers.";
      
      if (mode === "ui") {
        prompt = `You are an expert Vision and UI/UX engineering model. Meticulously analyze this UI mockup or screenshot:
1. Deconstruct the entire layout grid, header, sidebar, cards, and page structure.
2. Estimate the exact color palette (including exact hex codes or Tailwind color equivalents), typography styles, spacing system, and padding hierarchies.
3. Identify all distinct interface elements, icons, interactive inputs, and buttons.
4. Produce a fully styled, beautifully optimized copyable piece of React component code using Tailwind CSS that acts as an exact high-fidelity prototype clone of this mockup. Ensure standard imports (such as 'lucide-react' for mock icons) are correctly annotated with clean inline comments. Code should be complete and not use placeholders. Deliver in a clear Markdown code block.`;
      } else if (mode === "ocr") {
        prompt = `Perform high-precision web-scale OCR text extraction on this image. 
1. Search all visual lines, columns, nested blocks, floating buttons, labels, and system logs.
2. Extract ALL readable English text, symbols, codes, headers, and code lines verbatim.
3. Keep the visual structural hierarchy intact (e.g. represent side-by-side columns, tables, or key-value details properly).
4. If code lists or script fragments are present, isolate them clearly into standard code blocks. Do not summarize or omit anything.`;
      } else if (mode === "diagram") {
        prompt = `You are a Senior Technical Architect analyzing a blueprint, block diagram, neural network graph, system architecture page, or flowchart:
1. Map out all component boxes, microservices, databases, system boundaries, and terminals.
2. Identify every single signal path, data flow connection channel, interactive direction arrow, and looping feedback line.
3. Describe the logical sequential operations, process triggers, and system transformations step-by-step.
4. Synthesize your final design critique, indicating any apparent single points of failure, missing links, or architectural optimization chances.`;
      } else if (mode === "general") {
        prompt = `Provide a comprehensive general visual report of this image:
1. State the central focus of the scene, its contextual main theme, background/foreground attributes, and general aesthetic vibe.
2. Trace the dominant colors and identify the visual texture hierarchy.
3. Outline key structural or qualitative observations with clean bullet points.`;
      }

      const contents = [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: image.data,
                mimeType: image.mimeType
              }
            },
            { text: prompt }
          ]
        }
      ];

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          temperature: 0.15
        }
      });

      res.json({ analysis: response.text || "No analysis could be compiled." });
    } catch (error: any) {
      console.error("Image scanner error:", error);
      res.status(500).json({ error: error.message || "Failed to scan image" });
    }
  });

  // 6. Audio Transcription Simulator / Handler
  app.post("/api/transcribe-audio", async (req, res) => {
    const { promptText } = req.body;
    try {
      const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;
      const ai = getGenAI(requestGeminiKey);
      const contextText = promptText || "Generate a transcription for a standard voice prompt inquiring about full-stack metrics.";
      
      let responseText = "";
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: `Generate a realistic audio dictation transcription based on this topic: "${contextText}". Format as a clean speech text outline, starting directly with the text of the voice note.`,
          config: {
            temperature: 0.5
          }
        });
        responseText = response.text || "";
      } catch (err: any) {
        console.warn("Audio transcription with gemini-3.1-flash-lite failed, falling back to gemini-3.5-flash:", err.message || err);
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Generate a realistic audio dictation transcription based on this topic: "${contextText}". Format as a clean speech text outline, starting directly with the text of the voice note.`,
          config: {
            temperature: 0.5
          }
        });
        responseText = response.text || "";
      }

      res.json({ transcription: responseText });
    } catch (error: any) {
      console.error("Audio transcription error:", error);
      res.status(500).json({ error: error.message || "Failed to transcribe audio" });
    }
  });

  // 1. Get current server-side environment variables (securely masked)
  app.get("/api/env/get", (req, res) => {
    try {
      const keys = ["GEMINI_API_KEY", "OPENROUTER_API_KEY", "NVIDIA_API_KEY", "APP_URL"];
      const responseObj: Record<string, { status: string; preview: string }> = {};

      keys.forEach((key) => {
        const val = process.env[key];
        if (val && val.trim() !== "") {
          const trimmed = val.trim();
          let preview = "";
          if (trimmed.length > 8) {
            preview = `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
          } else {
            preview = `${trimmed.slice(0, 2)}...`;
          }
          responseObj[key] = {
            status: "configured",
            preview: preview
          };
        } else {
          responseObj[key] = {
            status: "missing",
            preview: "not configured"
          };
        }
      });

      res.json({ success: true, secrets: responseObj });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || "Failed to retrieve secrets metadata" });
    }
  });

  // --- SOLARIS V2 AI LAYER ENDPOINTS ---

  // 1. Dynamic AI Model Routing & Task Classification
  app.post("/api/ai/route", (req, res) => {
    const { query } = req.body;
    const routingResult = classifyAndRouteQuery(query || "");
    res.json({
      success: true,
      ...routingResult,
      models: SOLARIS_MODELS,
      table: TASK_ROUTING_TABLE
    });
  });

  // 2. Qwen-Image Generation Endpoint
  app.post("/api/image/generate", async (req, res) => {
    const { prompt, aspectRatio, seed } = req.body;
    if (!prompt) {
      res.status(400).json({ error: "Prompt is required" });
      return;
    }
    const requestNvidiaKey = NVIDIA_API_KEY;
    try {
      const result = await qwenImageProvider.generateImage({
        prompt,
        aspectRatio: aspectRatio || "1:1",
        seed
      });
      res.json({ success: true, ...result });
    } catch (err: any) {
      console.error("Image generation error:", err);
      res.status(500).json({ error: err.message || "Failed to generate image" });
    }
  });

  // 3. Qwen-Image-Edit Inpainting & Refinement Endpoint
  app.post("/api/image/edit", async (req, res) => {
    const { image, prompt } = req.body;
    if (!image || !prompt) {
      res.status(400).json({ error: "Image and prompt are required for editing" });
      return;
    }
    const requestNvidiaKey = NVIDIA_API_KEY;
    try {
      const result = await qwenImageProvider.editImage({
        image,
        prompt
      });
      res.json({ success: true, ...result });
    } catch (err: any) {
      console.error("Image edit error:", err);
      res.status(500).json({ error: err.message || "Failed to edit image" });
    }
  });

  // 4. Cosmos3-Nano Asynchronous Video Generation Endpoints
  app.post("/api/video/generate", async (req, res) => {
    const { prompt, duration, resolution, fps, imageUrl } = req.body;
    if (!prompt) {
      res.status(400).json({ error: "Prompt is required for video generation" });
      return;
    }
    const requestNvidiaKey = NVIDIA_API_KEY;
    try {
      const job = await cosmosVideoProvider.createJob({
        prompt,
        durationSeconds: duration || 5,
        resolution: resolution || "720p",
        fps: fps || 24,
        imageInput: imageUrl
      });
      res.json({ success: true, job });
    } catch (err: any) {
      console.error("Video job initiation error:", err);
      res.status(500).json({ error: err.message || "Failed to initiate video generation" });
    }
  });

  app.get("/api/video/status/:jobId", (req, res) => {
    const { jobId } = req.params;
    const job = cosmosVideoProvider.getJob(jobId);
    if (!job) {
      res.status(404).json({ error: "Video generation job not found" });
      return;
    }
    res.json({ success: true, job });
  });

  app.post("/api/video/cancel/:jobId", (req, res) => {
    const { jobId } = req.params;
    const cancelled = cosmosVideoProvider.cancelJob(jobId);
    res.json({ success: cancelled, message: cancelled ? "Job cancelled" : "Job not found or already completed" });
  });

  app.get("/api/video/history", (req, res) => {
    const jobs = cosmosVideoProvider.getAllJobs();
    res.json({ success: true, jobs });
  });

  // 5. Astra Voice Intent & Spoken Summarization Endpoint (Nemotron Omni)
  app.post("/api/voice/intent", async (req, res) => {
    const { text, context } = req.body;
    if (!text) {
      res.status(400).json({ error: "Voice transcription text is required" });
      return;
    }
    const requestNvidiaKey = NVIDIA_API_KEY;

    try {
      const voiceSystemPrompt = ASTRA_VOICE_INTENT_SYSTEM_PROMPT;

      let resultText = "";
      try {
        const response = await nvidiaProvider.generate({
          model: NVIDIA_MODELS.VOICE_INTELLIGENCE,
          messages: [
            { role: "system", content: voiceSystemPrompt },
            { role: "user", content: `User Voice Input: "${text}"\nCurrent Context: ${JSON.stringify(context || {})}` }
          ],
          temperature: 0.3,
          maxTokens: 3500
        });
        resultText = response.text;
      } catch (voiceErr: any) {
        // Fallback to Gemini if NVIDIA voice model is unreachable
        const requestGeminiKey = (req.headers["x-gemini-key"] as string) || GEMINI_API_KEY;
        const ai = getGenAI(requestGeminiKey);
        const geminiRes = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: `${voiceSystemPrompt}\n\nUser Voice Input: "${text}"\nCurrent Context: ${JSON.stringify(context || {})}`
        });
        resultText = geminiRes.text || "";
      }

      // Clean markdown code blocks if present
      const cleanJson = resultText.replace(/\`\`\`json\n?|\n?\`\`\`/gi, "").trim();
      let parsed: any;
      try {
        parsed = JSON.parse(cleanJson);
      } catch (parseErr) {
        parsed = {
          depthLevel: "LEVEL_1_SHORT",
          spokenResponse: resultText.slice(0, 200),
          fullResponse: resultText,
          targetAgent: "sol",
          action: "chat",
          parameters: { query: text }
        };
      }

      // Ensure fullResponse is always populated
      if (!parsed.fullResponse && parsed.spokenResponse) {
        parsed.fullResponse = parsed.spokenResponse;
      }

      res.json({ success: true, ...parsed });
    } catch (err: any) {
      console.error("Voice intent error:", err);
      res.status(500).json({ error: err.message || "Failed to process voice intent" });
    }
  });

  // 6. Astra Verification Suite Runner
  app.get("/api/astra/verify", async (req, res) => {
    try {
      const { AstraVerificationSuite } = await import("./src/astra/tests/astraVerification");
      const testReport = await AstraVerificationSuite.runAllTests();
      res.json({ success: true, report: testReport });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. Save environment variables directly to .env file and process.env without needing Bash config
  // Repository publishing and environment administration belong in the local CLI.
  app.post(["/api/env/save", "/api/github/push"], (_req, res) => {
    res.status(410).json({ error: "Manage credentials and Git publishing outside the web interface." });
  });

  // --- Real-time Asset Manager Endpoints ---
  const ASSETS_DIR = path.join(process.cwd(), "src", "assets", "images");

  // Ensure assets local destination directory exists securely on startup
  const ROOT_CONFIG_FILES: string[] = [];

  if (!fs.existsSync(ASSETS_DIR)) {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
  }

  // 1. List all assets in the src/assets/images directory + selected root config files
  app.get("/api/assets/list", (req, res) => {
    try {
      if (!fs.existsSync(ASSETS_DIR)) {
        fs.mkdirSync(ASSETS_DIR, { recursive: true });
      }

      const files = fs.readdirSync(ASSETS_DIR);
      const assetsList = files
        .filter((file) => {
          // Exclude dotfiles unless explicitly requested
          const showHidden = req.query.showHidden === "true";
          return showHidden || !file.startsWith(".");
        })
        .map((file) => {
          const filePath = path.join(ASSETS_DIR, file);
          const stats = fs.statSync(filePath);
          const ext = path.extname(file).toLowerCase();
          const imgExts = [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".bmp", ".ico"];
          
          return {
            name: file,
            sizeKb: parseFloat((stats.size / 1024).toFixed(2)),
            modifiedAt: stats.mtime,
            localPath: `/src/assets/images/${file}`,
            ext,
            isImage: imgExts.includes(ext),
            isRootFile: false
          };
        });

      // Include Root Configuration Files in the list
      ROOT_CONFIG_FILES.forEach((file) => {
        const rootPath = path.join(process.cwd(), file);
        if (fs.existsSync(rootPath)) {
          const stats = fs.statSync(rootPath);
          const ext = file.startsWith(".") ? `.${file.replace(/^\./, "")}` : path.extname(file).toLowerCase();
          
          assetsList.push({
            name: file,
            sizeKb: parseFloat((stats.size / 1024).toFixed(2)),
            modifiedAt: stats.mtime,
            localPath: `/${file}`,
            ext,
            isImage: false,
            isRootFile: true
          });
        }
      });

      res.json({ success: true, assets: assetsList });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || "Failed to retrieve directory file stats" });
    }
  });

  // 2. Preview/stream raw asset file or root config file
  app.get("/api/assets/view/:name", (req, res) => {
    try {
      const { name } = req.params;
      if (typeof name !== "string" || !/^[a-z0-9][a-z0-9_.-]{0,119}\.(png|jpg|jpeg|gif|webp)$/i.test(name)) {
        res.status(400).json({error: "Choose a raster image file."}); return;
      }
      const sanitizedName = name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      let filePath = path.join(ASSETS_DIR, sanitizedName);

      if (!fs.existsSync(filePath)) {
        const rootPath = path.join(process.cwd(), sanitizedName);
        if (ROOT_CONFIG_FILES.includes(sanitizedName) && fs.existsSync(rootPath)) {
          filePath = rootPath;
        }
      }

      if (!fs.existsSync(filePath)) {
        res.status(404).send("Asset file not resolved");
        return;
      }

      const ext = path.extname(sanitizedName).toLowerCase();
      let contentType = "application/octet-stream";
      if (ext === ".png") contentType = "image/png";
      else if (ext === ".jpg" || ext === ".jpeg") contentType = "image/jpeg";
      else if (ext === ".gif") contentType = "image/gif";
      else if (ext === ".svg") contentType = "image/svg+xml";
      else if (ext === ".webp") contentType = "image/webp";
      else if (ext === ".json") contentType = "application/json";
      else if (sanitizedName === ".env" || sanitizedName === ".gitignore") contentType = "text/plain";

      res.setHeader("Content-Type", contentType);
      fs.createReadStream(filePath).pipe(res);
    } catch (err: any) {
      res.status(500).send("Asset preview error: " + err.message);
    }
  });

  // 3. Upload new custom Asset File or root config file
  app.post("/api/assets/upload", (req, res) => {
    try {
      const { name, data } = req.body; // base64 payload
      if (!name || !data) {
        res.status(400).json({ error: "Missing parameter: 'name' or base64 'data' content is required." });
        return;
      }

      if (typeof name !== "string" || !/^[a-z0-9][a-z0-9_.-]{0,119}\.(png|jpg|jpeg|gif|webp)$/i.test(name)) {
        res.status(400).json({error: "Choose a raster image file."}); return;
      }
      const sanitizedName = name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      let filePath = path.join(ASSETS_DIR, sanitizedName);
      let isRootFile = false;

      if (ROOT_CONFIG_FILES.includes(sanitizedName)) {
        filePath = path.join(process.cwd(), sanitizedName);
        isRootFile = true;
      }

      const buffer = Buffer.from(data, "base64");
      fs.writeFileSync(filePath, buffer);

      console.log(`[Asset Manager] File written to: ${filePath}`);
      res.json({
        success: true,
        message: isRootFile 
          ? "Essential system configuration file successfully saved directly to codebase root!"
          : "Asset file uploaded and saved to standard codebase images directory successfully!",
        asset: {
          name: sanitizedName,
          sizeKb: parseFloat((buffer.length / 1024).toFixed(2)),
          localPath: isRootFile ? `/${sanitizedName}` : `/src/assets/images/${sanitizedName}`,
          previewUrl: `/api/assets/view/${sanitizedName}`,
          isRootFile
        }
      });
    } catch (err: any) {
      console.error("[Asset Manager] Upload error:", err);
      res.status(500).json({ success: false, error: err.message || "Failed to commit asset data stream to disk" });
    }
  });

  // 4. Delete existing Asset File
  app.post("/api/assets/delete", (req, res) => {
    try {
      const { name } = req.body;
      if (!name) {
        res.status(400).json({ error: "Name of target file to purge is required." });
        return;
      }

      if (typeof name !== "string" || !/^[a-z0-9][a-z0-9_.-]{0,119}\.(png|jpg|jpeg|gif|webp)$/i.test(name)) {
        res.status(400).json({error: "Choose a raster image file."}); return;
      }
      const sanitizedName = name.replace(/[^a-zA-Z0-9.\-_]/g, "_");

      if (ROOT_CONFIG_FILES.includes(sanitizedName)) {
        res.status(400).json({ error: "Cannot delete essential project configuration files like .env or .gitignore." });
        return;
      }

      const filePath = path.join(ASSETS_DIR, sanitizedName);

      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: "No such asset file found in tracking directory" });
        return;
      }

      // Do not allow deleting the system default logo if it's currently showing
      if (sanitizedName === "app_logo_1781273383149.jpg") {
        res.status(400).json({ error: "Cannot delete the default logo asset because it is the primary branding logo." });
        return;
      }

      fs.unlinkSync(filePath);
      console.log(`[Asset Manager] Asset purged: ${filePath}`);
      res.json({ success: true, message: "Asset successfully removed from local disk storage." });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || "Failed to delete file" });
    }
  });

  // Serve frontend assets
  const isProd = process.env.NODE_ENV === "production" || process.argv[1]?.endsWith("server.cjs");
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "127.0.0.1", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
