import { create } from "zustand";
import { persist } from "zustand/middleware";

type MemoryState = {
  notes: Record<string, string[]>;
  summaries: Record<string, string>;
  remember: (characterId: string, line: string) => void;
};

export function noteFromMessage(text: string): string | null {
  const line = text.trim().replace(/\s+/g, " ");
  if (line.length < 8) return null;
  if (
    /\b(my name is|i'm|i am|i live|i work|i like|i hate|i miss|i have|i'm from|call me|remember that)\b/i.test(line)
  ) {
    return line.slice(0, 140);
  }
  return null;
}

export const useMemoryStore = create<MemoryState>()(
  persist(
    (set, get) => ({
      notes: {},
      summaries: {},
      remember: (characterId, line) => {
        const note = noteFromMessage(line);
        if (!note) return;
        const current = get().notes[characterId] ?? [];
        const notes = current.includes(note) ? current : [note, ...current].slice(0, 8);
        set({
          notes: {
            ...get().notes,
            [characterId]: notes,
          },
          summaries: {
            ...(get().summaries ?? {}),
            [characterId]: notes.slice(0, 4).join(" · ").slice(0, 280),
          },
        });
      },
    }),
    {
      name: "yoru-memory-v1",
      skipHydration: true,
      partialize: (state) => ({ notes: state.notes, summaries: state.summaries }),
    },
  ),
);
