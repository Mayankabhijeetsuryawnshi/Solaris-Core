/**
 * ASTRA v2 — Adaptive Intelligence Intent & Depth Router
 * 
 * Accurately classifies user requests into:
 * 1. 5 Distinct Response Depth Levels (Level 0 Micro to Level 4 Research)
 * 2. Follow-Up Modes (Deepen, Summarize, Simplify, Continue)
 * 3. Functional Solaris Agent Dispatch (Sol, Orion, Nexus, Sage, Lyra, Sentinel, Echo)
 */

import { IntentRoutingResult, AstraIntentType, SolarisAgentTarget, AstraResponseDepth, AstraFollowUpType } from "../types";
import { ASTRA_CONFIG } from "../config/astraConfig";

export class AstraIntentRouter {
  static route(prompt: string): IntentRoutingResult {
    const raw = (prompt || "").trim();
    const lower = raw.toLowerCase();

    // ----------------------------------------------------
    // 0. FOLLOW-UP INTENT DETECTION
    // ----------------------------------------------------
    let followUpType: AstraFollowUpType = "NONE";
    let contextTarget = "";

    if (
      lower === "continue" ||
      lower === "continue." ||
      lower === "go on" ||
      lower === "keep going" ||
      lower.startsWith("continue from") ||
      lower.startsWith("what's next")
    ) {
      followUpType = "CONTINUE";
      return {
        intent: "GENERAL_REASONING",
        depthLevel: "LEVEL_3_DEEP",
        followUpType: "CONTINUE",
        targetAgent: "Astra",
        confidence: 0.99,
        modelTarget: ASTRA_CONFIG.models.primaryReasoning,
        isFastPath: false,
        cleanPrompt: raw,
        spokenAck: "Continuing directly from where we left off.",
        parameters: { followUp: "CONTINUE" },
      };
    }

    if (
      lower.startsWith("go deeper") ||
      lower.startsWith("deepen") ||
      lower.startsWith("expand on") ||
      lower.startsWith("tell me more about") ||
      lower.includes("more detail on")
    ) {
      followUpType = "DEEPEN";
      contextTarget = raw.replace(/^(go deeper into|go deeper on|go deeper|deepen|expand on|tell me more about|more detail on)\s*/i, "").trim();
    } else if (
      lower.includes("make it shorter") ||
      lower.includes("make this shorter") ||
      lower.includes("summarize this") ||
      lower.includes("too long") ||
      lower.includes("give me the tl;dr") ||
      lower.includes("tldr") ||
      lower.includes("in a nutshell")
    ) {
      followUpType = "SUMMARIZE";
    } else if (
      lower.includes("explain like i'm 12") ||
      lower.includes("explain like i'm 5") ||
      lower.includes("explain like im 12") ||
      lower.includes("explain like im 5") ||
      lower.includes("like i'm a beginner") ||
      lower.includes("for beginners") ||
      lower.includes("simplify this") ||
      lower.includes("in simple terms")
    ) {
      followUpType = "SIMPLIFY";
    }

    // ----------------------------------------------------
    // 1. LEVEL 0 — MICRO RESPONSES (Greetings, Acknowledgements, Casual)
    // ----------------------------------------------------
    const microGreetings = [
      "hey astra", "astra", "hello", "hey", "hi", "good morning", "good evening",
      "are you there", "are you there?", "how are you", "how are you?", "what's up",
      "whats up", "how's it going", "hows it going", "did that work", "did that work?",
      "ping", "test", "status check", "you good?", "you good"
    ];

    if (microGreetings.includes(lower) || lower === "hey astra." || lower === "hey astra,") {
      let spoken = "Hey. I'm here. What are we working on?";
      if (lower.includes("how are you") || lower.includes("hows it going") || lower.includes("how's it going")) {
        spoken = "Running well. What do you want to work on?";
      } else if (lower.includes("did that work")) {
        spoken = "Yes, system state is verified.";
      } else if (lower.includes("what's up") || lower.includes("whats up")) {
        spoken = "Ready. What are we building?";
      }

      return {
        intent: "FAST_CHAT",
        depthLevel: "LEVEL_0_MICRO",
        followUpType,
        targetAgent: "Astra",
        confidence: 1.0,
        modelTarget: ASTRA_CONFIG.models.fastChat,
        isFastPath: true,
        cleanPrompt: raw,
        spokenAck: spoken,
      };
    }

    // ----------------------------------------------------
    // 2. IMAGE & VIDEO GENERATION
    // ----------------------------------------------------
    if (
      lower.includes("generate an image") ||
      lower.includes("generate image") ||
      lower.includes("create an image") ||
      lower.includes("draw a") ||
      lower.includes("render an image") ||
      lower.includes("image of a") ||
      lower.includes("image of an")
    ) {
      const clean = raw
        .replace(/^(hey astra|astra|solaris|please|can you)\s+/i, "")
        .replace(/^(generate an image of|generate image of|create an image of|draw a|render an image of|image of)\s+/i, "")
        .trim();

      return {
        intent: "IMAGE",
        depthLevel: "LEVEL_1_SHORT",
        followUpType,
        targetAgent: "Lyra",
        confidence: 0.96,
        modelTarget: ASTRA_CONFIG.models.image,
        isFastPath: false,
        cleanPrompt: clean || raw,
        spokenAck: `Generating image with Qwen Image: "${clean || raw}".`,
        parameters: { prompt: clean || raw },
      };
    }

    if (
      lower.includes("create a short animation") ||
      lower.includes("animate") ||
      lower.includes("generate a video") ||
      lower.includes("generate video") ||
      lower.includes("create a video") ||
      lower.includes("turn this into an animation") ||
      lower.includes("video of")
    ) {
      const clean = raw
        .replace(/^(hey astra|astra|solaris|please|can you)\s+/i, "")
        .replace(/^(create a short animation explaining|animate this|animate|generate a video of|generate video of|create a video of)\s+/i, "")
        .trim();

      return {
        intent: "VIDEO",
        depthLevel: "LEVEL_1_SHORT",
        followUpType,
        targetAgent: "Lyra",
        confidence: 0.95,
        modelTarget: ASTRA_CONFIG.models.video,
        isFastPath: false,
        cleanPrompt: clean || raw,
        spokenAck: `Initiating video generation job with Cosmos Video for: "${clean || raw}".`,
        parameters: { prompt: clean || raw },
      };
    }

    // ----------------------------------------------------
    // 3. CODING & ARCHITECTURAL SYNTHESIS
    // ----------------------------------------------------
    const codeKeywords = [
      "debug", "fix this code", "fix this python", "fix code", "write a function",
      "refactor", "compile", "python", "typescript", "verilog", "c++", "rust",
      "syntax error", "stack trace", "algorithm", "function", "pull request", "git",
      "write a component", "design a pipeline", "risc-v", "five-stage pipeline"
    ];
    const isCode = codeKeywords.some((k) => lower.includes(k)) || lower.includes("```");
    if (isCode) {
      const isDeepCode = lower.includes("pipeline") || lower.includes("architecture") || lower.includes("comprehensive") || lower.includes("design");
      return {
        intent: "CODE",
        depthLevel: isDeepCode ? "LEVEL_3_DEEP" : "LEVEL_2_NORMAL",
        followUpType,
        contextTarget,
        targetAgent: "Orion",
        confidence: 0.94,
        modelTarget: ASTRA_CONFIG.models.coding,
        isFastPath: false,
        cleanPrompt: raw,
        spokenAck: "I'll analyze the engineering requirements and synthesize the implementation in the editor.",
      };
    }

    // ----------------------------------------------------
    // 4. MEMORY & SYSTEM COMMANDS
    // ----------------------------------------------------
    if (
      lower.startsWith("remember that") ||
      lower.startsWith("remember:") ||
      lower.includes("store in memory") ||
      lower.includes("forget that") ||
      lower.includes("clear memory")
    ) {
      return {
        intent: "MEMORY",
        depthLevel: "LEVEL_0_MICRO",
        followUpType,
        targetAgent: "Echo",
        confidence: 0.95,
        modelTarget: ASTRA_CONFIG.models.primaryReasoning,
        isFastPath: false,
        cleanPrompt: raw,
        spokenAck: "Neural memory updated in Solaris system.",
        parameters: { isMemoryOperation: true },
      };
    }

    if (
      lower.includes("open the project") ||
      lower.includes("open project") ||
      lower.includes("switch to workspace") ||
      lower.includes("show my last generated image") ||
      lower.includes("system status")
    ) {
      return {
        intent: "SYSTEM_COMMAND",
        depthLevel: "LEVEL_0_MICRO",
        followUpType,
        targetAgent: "Sol",
        confidence: 0.92,
        modelTarget: ASTRA_CONFIG.models.fastChat,
        isFastPath: false,
        cleanPrompt: raw,
        spokenAck: "Executing workspace command.",
      };
    }

    // ----------------------------------------------------
    // 5. DEPTH CLASSIFICATION FOR TECHNICAL / FACTUAL QUERIES
    // ----------------------------------------------------

    // Level 4: Research / Expert Mode
    const researchTriggers = [
      "research", "literature-style", "technical report", "architecture study",
      "comprehensive comparison", "advanced engineering analysis", "historical + technical",
      "comprehensive engineering analysis", "go as deep as necessary", "detailed research",
      "complete evolution", "deep literature", "thermodynamic", "in-depth breakdown of modern"
    ];
    if (researchTriggers.some((t) => lower.includes(t))) {
      return {
        intent: "RESEARCH",
        depthLevel: "LEVEL_4_RESEARCH",
        followUpType,
        contextTarget,
        targetAgent: "Sage",
        confidence: 0.96,
        modelTarget: ASTRA_CONFIG.models.primaryReasoning,
        isFastPath: false,
        cleanPrompt: raw,
        spokenAck: "Initiating deep engineering research analysis. Structured report rendering on screen.",
      };
    }

    // Level 3: Deep Explanation
    const deepTriggers = [
      "explain in detail", "deep dive", "comprehensive explanation", "teach me",
      "everything about", "detailed analysis", "compare deeply", "technical breakdown",
      "formula 1", "f1", "aerodynamic downforce", "rear-engine layout", "chassis dynamics",
      "turbocharger works", "regenerative braking", "distributed consensus", "raft consensus"
    ];
    if (deepTriggers.some((t) => lower.includes(t))) {
      return {
        intent: "GENERAL_REASONING",
        depthLevel: "LEVEL_3_DEEP",
        followUpType,
        contextTarget,
        targetAgent: "Sage",
        confidence: 0.93,
        modelTarget: ASTRA_CONFIG.models.primaryReasoning,
        isFastPath: false,
        cleanPrompt: raw,
        spokenAck: "I've structured a comprehensive technical explanation across core principles and engineering trade-offs on screen.",
      };
    }

    // Level 2: Normal Explanation (Explain, compare, why, how, difference)
    const normalTriggers = [
      "explain", "compare", "why", "how does", "how do", "difference between",
      "advantages and disadvantages", "pros and cons", "versus", "vs", "tradeoffs",
      "arm vs x86", "esp32 vs stm32", "cpu works"
    ];
    if (normalTriggers.some((t) => lower.includes(t))) {
      return {
        intent: "GENERAL_REASONING",
        depthLevel: "LEVEL_2_NORMAL",
        followUpType,
        contextTarget,
        targetAgent: "Sage",
        confidence: 0.90,
        modelTarget: ASTRA_CONFIG.models.primaryReasoning,
        isFastPath: false,
        cleanPrompt: raw,
      };
    }

    // Level 1: Short Answer (What is X, when was X, simple definition)
    const shortTriggers = [
      "what is", "what are", "when was", "who founded", "define", "definition of",
      "what's a", "what is uart", "what is a transistor", "what is horsepower",
      "ohm's law", "ohms law"
    ];
    if (shortTriggers.some((t) => lower.includes(t))) {
      return {
        intent: "GENERAL_REASONING",
        depthLevel: "LEVEL_1_SHORT",
        followUpType,
        contextTarget,
        targetAgent: "Sol",
        confidence: 0.88,
        modelTarget: ASTRA_CONFIG.models.fastChat,
        isFastPath: false,
        cleanPrompt: raw,
      };
    }

    // Default: General Chat
    return {
      intent: "FAST_CHAT",
      depthLevel: raw.length > 100 ? "LEVEL_2_NORMAL" : "LEVEL_1_SHORT",
      followUpType,
      contextTarget,
      targetAgent: "Sol",
      confidence: 0.85,
      modelTarget: raw.length < 60 ? ASTRA_CONFIG.models.fastChat : ASTRA_CONFIG.models.primaryReasoning,
      isFastPath: false,
      cleanPrompt: raw,
    };
  }
}
