import { create } from "zustand";
import { persist } from "zustand/middleware";

type MemoryState = {
  notes: Record<string, string[]>;
  remember: (characterId: string, line: string) => void;
};

export function noteFromMessage(text: string): string | null {
  const line = text.trim().replace(/\s+/g, " ");
  if (line.length < 8) return null;
  if (
    /\b(my name is|i'm|i am|i live|i work|i like|call me|i hate|i miss)\b/i.test(line)
  ) {
    return line.slice(0, 140);
  }
  return null;
}

export const useMemoryStore = create<MemoryState>()(
  persist(
    (set, get) => ({
      notes: {},
      remember: (characterId, line) => {
        const note = noteFromMessage(line);
        if (!note) return;
        const current = get().notes[characterId] ?? [];
        if (current.includes(note)) return;
        set({
          notes: {
            ...get().notes,
            [characterId]: [note, ...current].slice(0, 8),
          },
        });
      },
    }),
    {
      name: "yoru-memory-v1",
      skipHydration: true,
      partialize: (state) => ({ notes: state.notes }),
    },
  ),
);
