import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Character } from "./characters";
import { useCreatorStore } from "./creator-store";

const MAX_CUSTOM = 12;

type CustomState = {
  hydrated: boolean;
  characters: Character[];
  setHydrated: (value: boolean) => void;
  add: (character: Character) => string | null;
  remove: (id: string) => void;
  get: (id: string) => Character | undefined;
};

export const useCustomStore = create<CustomState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      characters: [],
      setHydrated: (value) => set({ hydrated: value }),
      add: (character) => {
        const current = get().characters;
        const cap = useCreatorStore.getState().adminId ? 48 : MAX_CUSTOM;
        if (current.length >= cap) return "That's as many as this account can hold. Delete one first.";
        if (current.some((c) => c.id === character.id)) return "That seat is taken.";
        set({ characters: [character, ...current] });
        return null;
      },
      remove: (id) => {
        set({ characters: get().characters.filter((c) => c.id !== id) });
      },
      get: (id) => get().characters.find((c) => c.id === id),
    }),
    {
      name: "yoru-custom-v1",
      skipHydration: true,
      partialize: (state) => ({ characters: state.characters }),
    },
  ),
);
