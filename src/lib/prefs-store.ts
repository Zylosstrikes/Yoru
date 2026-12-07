import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_MODEL, isChatModel, type ChatModelId } from "./models";

export const TONES = ["casual", "dramatic", "playful", "deep"] as const;
export type ToneId = (typeof TONES)[number];

export function isTone(value: unknown): value is ToneId {
  return TONES.includes(value as ToneId);
}

type PrefsState = {
  hydrated: boolean;
  modelId: ChatModelId;
  tone: ToneId;
  setHydrated: (value: boolean) => void;
  setModelId: (id: ChatModelId) => void;
  setTone: (tone: ToneId) => void;
};

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      hydrated: false,
      modelId: DEFAULT_MODEL,
      tone: "casual",
      setHydrated: (value) => set({ hydrated: value }),
      setModelId: (modelId) => set({ modelId }),
      setTone: (tone) => set({ tone }),
    }),
    {
      name: "yoru-prefs-v1",
      skipHydration: true,
      partialize: (state) => ({ modelId: state.modelId, tone: state.tone }),
      merge: (persisted, current) => {
        const saved = persisted as { modelId?: string; tone?: string } | undefined;
        return {
          ...current,
          ...(saved ?? {}),
          modelId: saved && isChatModel(saved.modelId) ? saved.modelId : current.modelId,
          tone: saved && isTone(saved.tone) ? saved.tone : current.tone,
        };
      },
    },
  ),
);
