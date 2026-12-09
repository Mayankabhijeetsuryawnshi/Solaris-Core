import { create } from "zustand";
import { ModelInfo, ModelResponse, ChatMessage } from "../types";

export interface FleetState {
  // Selected model IDs
  selectedModelIds: string[];
  // Status of model fleet responses
  fleetLoading: Record<string, "idle" | "loading" | "streaming" | "completed" | "error">;
  // Current text outputs per model
  fleetOutputs: Record<string, string>;
  // Response time per model in seconds
  fleetTimings: Record<string, number>;
  // Error message per model
  fleetErrors: Record<string, string>;
  // Chat history per model ID
  chatHistories: Record<string, ChatMessage[]>;

  // Display modes
  responseMode: "latest" | "history";
  feedingLevel: number;
  activeWorkflowId: string;

  // Actions
  setSelectedModelIds: (ids: string[]) => void;
  toggleModelSelection: (modelId: string) => void;
  setModelStatus: (modelId: string, status: "idle" | "loading" | "streaming" | "completed" | "error", error?: string) => void;
  updateModelOutput: (modelId: string, chunk: string, replace?: boolean) => void;
  setModelTiming: (modelId: string, timeSec: number) => void;
  addChatMessage: (modelId: string, message: ChatMessage) => void;
  setResponseMode: (mode: "latest" | "history") => void;
  setFeedingLevel: (level: number) => void;
  setActiveWorkflowId: (id: string) => void;
  resetFleetOutputs: () => void;
}

export const useFleetStore = create<FleetState>((set) => ({
  selectedModelIds: ["glm-5-2", "kimi-k2-7", "deepseek-v4-pro", "phi-4-mini", "qwen-2-5-72b", "qwen-3-6-27b"],
  fleetLoading: {},
  fleetOutputs: {},
  fleetTimings: {},
  fleetErrors: {},
  chatHistories: {},

  responseMode: "latest",
  feedingLevel: 0,
  activeWorkflowId: "none",

  setSelectedModelIds: (ids) => set({ selectedModelIds: ids }),

  toggleModelSelection: (modelId) =>
    set((state) => {
      const exists = state.selectedModelIds.includes(modelId);
      if (exists) {
        if (state.selectedModelIds.length <= 1) return state; // Keep at least 1 active
        return { selectedModelIds: state.selectedModelIds.filter((id) => id !== modelId) };
      }
      return { selectedModelIds: [...state.selectedModelIds, modelId] };
    }),

  setModelStatus: (modelId, status, error) =>
    set((state) => ({
      fleetLoading: { ...state.fleetLoading, [modelId]: status },
      fleetErrors: { ...state.fleetErrors, [modelId]: error || "" },
    })),

  updateModelOutput: (modelId, chunk, replace = false) =>
    set((state) => {
      const current = state.fleetOutputs[modelId] || "";
      const updated = replace ? chunk : current + chunk;
      return {
        fleetOutputs: { ...state.fleetOutputs, [modelId]: updated },
      };
    }),

  setModelTiming: (modelId, timeSec) =>
    set((state) => ({
      fleetTimings: { ...state.fleetTimings, [modelId]: timeSec },
    })),

  addChatMessage: (modelId, message) =>
    set((state) => {
      const current = state.chatHistories[modelId] || [];
      return {
        chatHistories: {
          ...state.chatHistories,
          [modelId]: [...current, message],
        },
      };
    }),

  setResponseMode: (mode) => set({ responseMode: mode }),
  setFeedingLevel: (level) => set({ feedingLevel: level }),
  setActiveWorkflowId: (id) => set({ activeWorkflowId: id }),

  resetFleetOutputs: () =>
    set({
      fleetOutputs: {},
      fleetLoading: {},
      fleetTimings: {},
      fleetErrors: {},
    }),
}));
