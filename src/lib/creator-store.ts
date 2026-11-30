import { create } from "zustand";
import { persist } from "zustand/middleware";

type CreatorState = {
  adminId: string | null;
  setAdminId: (adminId: string | null) => void;
};

export const useCreatorStore = create<CreatorState>()(
  persist(
    (set) => ({
      adminId: null,
      setAdminId: (adminId) => set({ adminId }),
    }),
    {
      name: "yoru-creator-v1",
      skipHydration: true,
      partialize: (state) => ({ adminId: state.adminId }),
    },
  ),
);
