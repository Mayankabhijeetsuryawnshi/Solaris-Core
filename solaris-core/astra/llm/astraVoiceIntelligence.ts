/**
 * Astra - Voice Intelligence & Spoken Summarizer
 * 
 * Uses `nemotron-3-nano-omni-30b-a3b-reasoning` / `qwen3-next`
 * to transform rich technical responses into concise, calm spoken verbal briefings.
 */

import { ASTRA_SYSTEM_PROMPT } from "../charter";

export class AstraVoiceIntelligence {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string, baseUrl: string = "https://integrate.api.nvidia.com/v1") {
    this.apiKey = apiKey || process.env.NVIDIA_API_KEY || "";
    this.baseUrl = baseUrl;
  }

  setApiKey(key: string) {
    this.apiKey = key;
  }

  /**
   * Generates a concise (1-2 sentence) verbal summary suitable for speech synthesis.
   * If API is unreachable, falls back to intelligent natural truncation.
   */
  async generateSpokenSummary(fullText: string, userQuery: string): Promise<string> {
    if (!fullText || fullText.trim().length === 0) {
      return "I have processed your request.";
    }

    // If short enough, speak directly after basic sanitization
    if (fullText.length < 180 && !fullText.includes("```")) {
      return fullText.replace(/[*#_`]/g, "").trim();
    }

    // Try server / Nemotron Omni voice summarization
    if (this.apiKey && this.apiKey.trim() !== "") {
      try {
        const response = await fetch(`${this.baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${this.apiKey}`,
            "User-Agent": "Solaris-v2/AstraVoice"
          },
          body: JSON.stringify({
            model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
            messages: [
              {
                role: "system",
                content: `${ASTRA_SYSTEM_PROMPT}\n\nTask: Provide a calm, intelligent, concise 1-2 sentence spoken summary of the following AI response for speech synthesis. Avoid reading code or bullets directly; communicate only the core outcome and note that details are in the workspace.`
              },
              {
                role: "user",
                content: `User query: "${userQuery}"\nFull AI response: "${fullText.substring(0, 1500)}"`
              }
            ],
            temperature: 0.4,
            max_tokens: 120
          })
        });

        if (response.ok) {
          const data = await response.json();
          const summary = data.choices?.[0]?.message?.content?.trim();
          if (summary) return summary;
        }
      } catch (err) {
        console.warn("[AstraVoiceIntelligence] Summarization API skipped:", err);
      }
    }

    // Heuristic summary extractor
    const cleanParagraphs = fullText
      .split("\n\n")
      .map(p => p.replace(/```[\s\S]*?```/g, "").replace(/[*#_`]/g, "").trim())
      .filter(p => p.length > 20 && !p.startsWith("-") && !p.startsWith("1."));

    const firstThought = cleanParagraphs[0] || fullText.substring(0, 200);
    const sentences = firstThought.match(/[^.!?]+[.!?]+/g);

    if (sentences && sentences.length > 0) {
      return sentences.slice(0, 2).join(" ").trim();
    }

    return firstThought.substring(0, 160) + "... I have displayed the complete result in your workspace.";
  }
}
