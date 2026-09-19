import { create } from "zustand";
import { persist } from "zustand/middleware";

type BondState = {
  hydrated: boolean;
  xp: Record<string, number>;
  setHydrated: (value: boolean) => void;
  addXp: (characterId: string, amount: number) => void;
};

export const useBondStore = create<BondState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      xp: {},
      setHydrated: (value) => set({ hydrated: value }),
      addXp: (characterId, amount) => {
        if (amount <= 0) return;
        const current = get().xp[characterId] ?? 0;
        set({
          xp: {
            ...get().xp,
            [characterId]: Math.min(800, current + amount),
          },
        });
      },
    }),
    {
      name: "yoru-bond-v1",
      skipHydration: true,
      partialize: (state) => ({ xp: state.xp }),
    },
  ),
);
