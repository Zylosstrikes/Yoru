import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Character } from "./characters";
import { noteFromMessage } from "./memory-store";

export type SoulCard = {
  id: string;
  characterId: string;
  title: string;
  body: string;
  kind: "lore" | "memory" | "pin";
};

type SoulState = {
  cards: SoulCard[];
  seed: (character: Character) => void;
  pin: (characterId: string, title: string, body: string) => void;
  fromMessage: (characterId: string, line: string) => void;
  forget: (id: string) => void;
};

function loreFor(character: Character): SoulCard[] {
  const first = character.name.split(" ")[0] ?? character.name;
  return [
    {
      id: `${character.id}-name`,
      characterId: character.id,
      title: first,
      body: `${character.role} · ${character.age}. ${character.setting}.`,
      kind: "lore",
    },
    {
      id: `${character.id}-bio`,
      characterId: character.id,
      title: "What they keep",
      body: character.bio.slice(0, 180),
      kind: "lore",
    },
    {
      id: `${character.id}-voice`,
      characterId: character.id,
      title: "How they talk",
      body: character.voice.slice(0, 180),
      kind: "lore",
    },
  ];
}

export const useSoulStore = create<SoulState>()(
  persist(
    (set, get) => ({
      cards: [],
      seed: (character) => {
        const have = get().cards.some((c) => c.characterId === character.id && c.kind === "lore");
        if (have) return;
        set({ cards: [...loreFor(character), ...get().cards] });
      },
      pin: (characterId, title, body) => {
        const text = body.trim().slice(0, 180);
        if (!text) return;
        const card: SoulCard = {
          id: crypto.randomUUID(),
          characterId,
          title: title.trim().slice(0, 28) || "Pinned",
          body: text,
          kind: "pin",
        };
        set({ cards: [card, ...get().cards.filter((c) => c.body !== text)].slice(0, 80) });
      },
      fromMessage: (characterId, line) => {
        const note = noteFromMessage(line);
        if (!note) return;
        if (get().cards.some((c) => c.characterId === characterId && c.body === note)) return;
        const card: SoulCard = {
          id: crypto.randomUUID(),
          characterId,
          title: "They remember",
          body: note,
          kind: "memory",
        };
        set({ cards: [card, ...get().cards].slice(0, 80) });
      },
      forget: (id) => set({ cards: get().cards.filter((c) => c.id !== id) }),
    }),
    {
      name: "yoru-soul-v1",
      skipHydration: true,
      partialize: (state) => ({ cards: state.cards }),
    },
  ),
);
