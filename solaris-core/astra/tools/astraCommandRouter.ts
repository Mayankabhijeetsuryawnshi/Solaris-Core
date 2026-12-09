/**
 * Astra - Command Router & Solaris Tool Dispatcher
 * 
 * Maps spoken natural language requests directly into existing Solaris agent actions,
 * capabilities, and tools without duplicating functionality.
 */

export type AstraActionType = 
  | "OPEN_PROJECT"
  | "EXPLAIN_REASONING"
  | "GENERATE_IMAGE"
  | "GENERATE_VIDEO"
  | "DEBUG_CODE"
  | "READ_RESULT"
  | "GENERAL_SOLARIS_QUERY";

export interface AstraCommandResolution {
  actionType: AstraActionType;
  targetAgent: "Sol" | "Astra" | "Orion" | "Lyra" | "Sage" | "Echo";
  extractedPrompt: string;
  toolParameters?: Record<string, any>;
  spokenAck: string;
}

export class AstraCommandRouter {
  routeVoiceCommand(spokenText: string): AstraCommandResolution {
    const lower = spokenText.toLowerCase().trim();

    // 1. Image Generation Tool Command
    if (
      lower.includes("generate an image") ||
      lower.includes("generate image") ||
      lower.includes("create an image") ||
      lower.includes("draw a") ||
      lower.includes("render an image")
    ) {
      const prompt = spokenText
        .replace(/^(astra|hey astra|please|can you|solaris)\s+/i, "")
        .replace(/^(generate an image of|generate image of|create an image of|draw a|render an image of)\s+/i, "");

      return {
        actionType: "GENERATE_IMAGE",
        targetAgent: "Lyra",
        extractedPrompt: prompt,
        spokenAck: `Synthesizing image with Qwen Image: "${prompt}".`
      };
    }

    // 2. Video Generation Tool Command
    if (
      lower.includes("turn this into an animation") ||
      lower.includes("generate a video") ||
      lower.includes("generate video") ||
      lower.includes("animate this") ||
      lower.includes("create a video")
    ) {
      const prompt = spokenText
        .replace(/^(astra|hey astra|please|can you|solaris)\s+/i, "")
        .replace(/^(generate a video of|generate video of|animate this|turn this into an animation of|create a video of)\s+/i, "");

      return {
        actionType: "GENERATE_VIDEO",
        targetAgent: "Lyra",
        extractedPrompt: prompt,
        spokenAck: `Initiating Cosmos Video generation job for: "${prompt}".`
      };
    }

    // 3. Coding & Debugging Tool Command
    if (
      lower.includes("debug") ||
      lower.includes("fix this code") ||
      lower.includes("write a function") ||
      lower.includes("refactor") ||
      lower.includes("compile") ||
      lower.includes("python file") ||
      lower.includes("verilog")
    ) {
      return {
        actionType: "DEBUG_CODE",
        targetAgent: "Orion",
        extractedPrompt: spokenText,
        spokenAck: `Routing code directive to Orion using Qwen3 Coder.`
      };
    }

    // 4. Engineering / Reasoning Command
    if (
      lower.includes("explain this circuit") ||
      lower.includes("analyze this architecture") ||
      lower.includes("step by step logic") ||
      lower.includes("why does")
    ) {
      return {
        actionType: "EXPLAIN_REASONING",
        targetAgent: "Sage",
        extractedPrompt: spokenText,
        spokenAck: `Engaging deep analytical reasoning via Qwen3 Next.`
      };
    }

    // 5. Open Project / Workspace Command
    if (
      lower.includes("open my project") ||
      lower.includes("load project") ||
      lower.includes("switch session") ||
      lower.includes("open workspace")
    ) {
      return {
        actionType: "OPEN_PROJECT",
        targetAgent: "Sol",
        extractedPrompt: spokenText,
        spokenAck: `Accessing session management and workspace records.`
      };
    }

    // 6. Read Result / Speech Command
    if (
      lower.includes("read this") ||
      lower.includes("read back") ||
      lower.includes("speak this result") ||
      lower.includes("read to me")
    ) {
      return {
        actionType: "READ_RESULT",
        targetAgent: "Astra",
        extractedPrompt: spokenText,
        spokenAck: `Reading out latest synthesis.`
      };
    }

    // 7. General Solaris Swarm Query
    return {
      actionType: "GENERAL_SOLARIS_QUERY",
      targetAgent: "Sol",
      extractedPrompt: spokenText,
      spokenAck: `Processing your inquiry across the Solaris neural swarm.`
    };
  }
}
