import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_MODEL, isChatModel, type ChatModelId } from "./models";

type PrefsState = {
  hydrated: boolean;
  modelId: ChatModelId;
  setHydrated: (value: boolean) => void;
  setModelId: (id: ChatModelId) => void;
};

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      hydrated: false,
      modelId: DEFAULT_MODEL,
      setHydrated: (value) => set({ hydrated: value }),
      setModelId: (modelId) => set({ modelId }),
    }),
    {
      name: "yoru-prefs-v1",
      skipHydration: true,
      partialize: (state) => ({ modelId: state.modelId }),
      merge: (persisted, current) => {
        const saved = persisted as { modelId?: string } | undefined;
        return {
          ...current,
          ...(saved ?? {}),
          modelId: saved && isChatModel(saved.modelId) ? saved.modelId : current.modelId,
        };
      },
    },
  ),
);
