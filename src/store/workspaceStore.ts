import { create } from "zustand";

export interface WorkspaceState {
  // Modes & Toggles
  isCodeModeActive: boolean;
  physicsModeActive: boolean;
  isMasterCodeModeActive: boolean;
  layoutMode: "grid" | "vertical" | "tabs";

  // Prompt & Input
  promptInput: string;
  enhancing: boolean;

  // Custom Keys
  customGeminiKey: string;

  // Actions
  setIsCodeModeActive: (active: boolean) => void;
  setPhysicsModeActive: (active: boolean) => void;
  setIsMasterCodeModeActive: (active: boolean) => void;
  setLayoutMode: (mode: "grid" | "vertical" | "tabs") => void;
  setPromptInput: (input: string) => void;
  setEnhancing: (enhancing: boolean) => void;
  setCustomGeminiKey: (key: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  isCodeModeActive: false,
  physicsModeActive: false,
  isMasterCodeModeActive: false,
  layoutMode: "grid",

  promptInput: "",
  enhancing: false,

  customGeminiKey: "",

  setIsCodeModeActive: (active) => set({ isCodeModeActive: active }),
  setPhysicsModeActive: (active) => set({ physicsModeActive: active }),
  setIsMasterCodeModeActive: (active) => set({ isMasterCodeModeActive: active }),
  setLayoutMode: (mode) => set({ layoutMode: mode }),
  setPromptInput: (input) => set({ promptInput: input }),
  setEnhancing: (enhancing) => set({ enhancing }),
  setCustomGeminiKey: (key) => set({ customGeminiKey: key }),
}));
