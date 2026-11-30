import { create } from "zustand";
import { persist } from "zustand/middleware";

export const TIPS = [
  { id: "coin", label: "Coin", amount: 10 },
  { id: "lantern", label: "Lantern", amount: 30 },
  { id: "night", label: "Night", amount: 80 },
] as const;

type WalletState = {
  gems: number;
  earned: Record<string, number>;
  tipped: Record<string, number>;
  earn: (amount: number) => void;
  tip: (characterId: string, amount: number, creator?: boolean) => string | null;
};

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      gems: 240,
      earned: {},
      tipped: {},
      earn: (amount) => set({ gems: get().gems + Math.max(0, amount) }),
      tip: (characterId, amount, creator = false) => {
        if (amount > get().gems) return "Not enough gems.";
        const cut = creator ? amount : Math.round(amount * 0.35);
        set({
          gems: get().gems - amount,
          tipped: {
            ...get().tipped,
            [characterId]: (get().tipped[characterId] ?? 0) + amount,
          },
          earned: {
            ...get().earned,
            [characterId]: (get().earned[characterId] ?? 0) + cut,
          },
        });
        return null;
      },
    }),
    {
      name: "yoru-wallet-v1",
      skipHydration: true,
      partialize: (state) => ({ gems: state.gems, earned: state.earned, tipped: state.tipped }),
    },
  ),
);
