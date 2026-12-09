import { z } from "zod";

/**
 * Zod Input Validation Schemas for Solaris AI Core endpoints & components
 */

export const PromptInputSchema = z.object({
  prompt: z.string().min(1, "Prompt cannot be empty").max(10000, "Prompt exceeds maximum length of 10,000 characters"),
  models: z.array(z.string()).min(1, "At least one model must be selected"),
  workflowId: z.string().optional(),
  feedingLevel: z.number().min(0).max(3).optional(),
});

export type PromptInput = z.infer<typeof PromptInputSchema>;

export const ApiKeyInputSchema = z.object({
  key: z.string().min(8, "API Key must be at least 8 characters"),
  provider: z.literal("gemini"),
});

export type ApiKeyInput = z.infer<typeof ApiKeyInputSchema>;

export const SessionCreateSchema = z.object({
  title: z.string().min(1).max(100),
  passcode: z.string().optional(),
});

export type SessionCreate = z.infer<typeof SessionCreateSchema>;
