import { create } from "zustand";
import { persist } from "zustand/middleware";

type FavState = {
  hydrated: boolean;
  ids: string[];
  setHydrated: (value: boolean) => void;
  toggle: (id: string) => void;
  has: (id: string) => boolean;
};

export const useFavStore = create<FavState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      ids: [],
      setHydrated: (value) => set({ hydrated: value }),
      toggle: (id) => {
        const ids = get().ids;
        set({ ids: ids.includes(id) ? ids.filter((item) => item !== id) : [id, ...ids] });
      },
      has: (id) => get().ids.includes(id),
    }),
    {
      name: "yoru-fav-v1",
      skipHydration: true,
      partialize: (state) => ({ ids: state.ids }),
    },
  ),
);
