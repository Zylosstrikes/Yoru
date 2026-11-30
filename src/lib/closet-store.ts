import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Outfit = {
  id: string;
  label: string;
  hint: string;
  url?: string;
};

export const CLOSET: Outfit[] = [
  { id: "night", label: "Night coat", hint: "dark coat, lantern light, Talkie-style close portrait" },
  { id: "rain", label: "Rain", hint: "rain-soaked hair and shoulders, night street, close portrait" },
  { id: "soft", label: "Indoor", hint: "indoor lamplight, no jacket, quiet close portrait" },
  { id: "street", label: "Street", hint: "city night, leather and chrome, close portrait" },
  { id: "formal", label: "Evening", hint: "black formalwear, gold light, close portrait" },
  { id: "home", label: "Home", hint: "soft shirt, apartment lamp, close portrait" },
  { id: "work", label: "On shift", hint: "work clothes rumpled after hours, close portrait" },
  { id: "bare", label: "No armor", hint: "collar open, no costume, close portrait" },
];

type ClosetState = {
  equipped: Record<string, string>;
  custom: Record<string, Outfit[]>;
  equip: (characterId: string, outfitId: string, url?: string) => void;
  unequip: (characterId: string) => void;
  addLook: (characterId: string, outfit: Outfit) => void;
};

export const useClosetStore = create<ClosetState>()(
  persist(
    (set, get) => ({
      equipped: {},
      custom: {},
      equip: (characterId, outfitId, url) => {
        set({
          equipped: { ...get().equipped, [characterId]: outfitId },
          custom: url
            ? {
                ...get().custom,
                [characterId]: (get().custom[characterId] ?? []).map((o) =>
                  o.id === outfitId ? { ...o, url } : o,
                ),
              }
            : get().custom,
        });
      },
      unequip: (characterId) => {
        const next = { ...get().equipped };
        delete next[characterId];
        set({ equipped: next });
      },
      addLook: (characterId, outfit) => {
        const current = get().custom[characterId] ?? [];
        set({
          custom: {
            ...get().custom,
            [characterId]: [outfit, ...current.filter((o) => o.id !== outfit.id)].slice(0, 12),
          },
          equipped: { ...get().equipped, [characterId]: outfit.id },
        });
      },
    }),
    {
      name: "yoru-closet-v1",
      skipHydration: true,
      partialize: (state) => ({ equipped: state.equipped, custom: state.custom }),
    },
  ),
);

export function looksFor(characterId: string, extras: Outfit[] = []): Outfit[] {
  const custom = useClosetStore.getState().custom[characterId] ?? [];
  const seen = new Set<string>();
  const list: Outfit[] = [];
  for (const item of [...custom, ...extras, ...CLOSET]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    list.push(item);
  }
  return list;
}
