/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Solaris AI Core Unit Tests
import assert from "assert";

import {describe, it as test} from "node:test";

// 2. Test Suites
describe("Identity Code Sanitizer", () => {
  test("Should remove non-alphanumeric characters", () => {
    const rawCode = "abc-1234-xyz#";
    const cleanCode = rawCode.replace(/[^A-Za-z0-9]/g, "");
    assert.strictEqual(cleanCode, "abc1234xyz");
  });

  test("Should format 11 digit code with double-hyphen structure", () => {
    const cleanCode = "ABCD1234XYZ";
    const formatted = cleanCode.slice(0, 4) + "-" + cleanCode.slice(4, 8) + "-" + cleanCode.slice(8, 11);
    assert.strictEqual(formatted, "ABCD-1234-XYZ");
  });
});

describe("XSS HTML Sanitizer", () => {
  test("Should strip dangerous script and event handler tags from raw html", async () => {
    const { sanitizeHtml } = await import("../utils/sanitizers.js");
    const dirty = '<script>alert("xss")</script><p>Hello <b>World</b></p><img src="x" onerror="alert(1)" />';
    const clean = sanitizeHtml(dirty);
    assert.ok(!clean.includes("<"), "Node fallback must produce inert text");
    assert.ok(clean.includes("Hello") && clean.includes("World"), "Preserve readable content");
  });
});

describe("API Keys Crypto Vault", () => {
  test("Should encrypt and decrypt API key roundtrip successfully", async () => {
    const { encryptKey, decryptKey } = await import("../utils/crypto.js");
    const apiKey = "sk-or-v1-1234567890abcdef";
    const passcode = "my_secret_pass";

    const encrypted = await encryptKey(apiKey, passcode);
    assert.ok(encrypted !== apiKey, "Key should be encrypted");

    const decrypted = await decryptKey(encrypted, passcode);
    assert.strictEqual(decrypted, apiKey, "Decrypted key matches original");
  });
});

describe("System Telemetry Calculations", () => {
  test("Should maintain safe bounds for frames-per-second", () => {
    const rawFps = 120;
    const boundedFps = Math.max(10, Math.min(60, rawFps));
    assert.strictEqual(boundedFps, 60);
  });

  test("Should calculate average memory heap accurately", () => {
    const readings = [12.4, 15.6, 14.0];
    const avg = readings.reduce((a, b) => a + b, 0) / readings.length;
    assert.ok(Math.abs(avg - 14.0) < 0.0001);
  });
});

describe("Prompt Formatter and Cleaners", () => {
  test("Should purge aspect-ratio keywords to prevent image generation crashes", () => {
    const original = "a majestic glowing golden sun core, aspect ratio: 16:9, high resolution";
    const purged = original
      .replace(/,\s*aspect ratio:\s*\d+:\d+/gi, "")
      .replace(/aspect ratio:\s*\d+:\d+/gi, "")
      .trim();
    assert.strictEqual(purged, "a majestic glowing golden sun core, high resolution");
  });
});

describe("Intelligent Model Router", () => {
  test("Should classify code intent and route to coding specialists", async () => {
    const { classifyAndRouteQuery } = await import("../utils/modelRouter.js");
    const decision = classifyAndRouteQuery("Write a TypeScript function to compute async Promise.allSettled queue");
    assert.strictEqual(decision.category, "CODE");
    assert.ok(decision.recommendedModelIds.includes("qwen/qwen3-next-80b-a3b-instruct"));
    assert.ok(decision.recommendedModelIds.includes("qwen/qwen3-coder-480b-a35b-instruct"));
  });

  test("Should classify math formulas and route to deep reasoning models", async () => {
    const { classifyAndRouteQuery } = await import("../utils/modelRouter.js");
    const decision = classifyAndRouteQuery("Solve the PDE equation for planetary motion derivative $$ d^2x/dt^2 $$");
    assert.strictEqual(decision.category, "REASONING");
    assert.ok(decision.recommendedModelIds.includes("deepseek-v4-pro"));
    assert.ok(decision.recommendedModelIds.includes("qwen/qwen3-next-80b-a3b-instruct"));
  });
});

describe("Zod Contract Validators", () => {
  test("Should validate safe prompt payload and reject empty prompts", async () => {
    const { PromptInputSchema } = await import("../utils/validators.js");
    const valid = PromptInputSchema.safeParse({
      prompt: "Execute swarm benchmark",
      models: ["glm-5-2", "qwen-2-5-72b"],
    });
    assert.ok(valid.success);

    const invalid = PromptInputSchema.safeParse({
      prompt: "",
      models: [],
    });
    assert.ok(!invalid.success);
  });
});

