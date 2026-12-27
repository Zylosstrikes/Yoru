import { useMemoryStore } from "./memory-store";
import { useSoulStore, type SoulCard } from "./soul-store";

const MAX_NOTES = 8;
const MAX_LEN = 160;

function clip(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_LEN);
}

/**
 * Build the memory list sent with a chat turn.
 * Order: cards the user pinned by hand, then things the character picked up
 * from the conversation, then the automatic memory notes. Pinned story notes
 * always come first so the character never drops them.
 */
export function buildStoryMemory(
  characterId: string,
  cards: SoulCard[],
  notes: string[],
  summary: string,
): string[] {
  const mine = cards.filter((c) => c.characterId === characterId);
  const pinned = mine
    .filter((c) => c.kind === "pin")
    .map((c) => clip(c.title && c.title !== "Pinned" ? `${c.title}: ${c.body}` : c.body));
  const kept = mine.filter((c) => c.kind === "memory").map((c) => clip(c.body));
  const auto = [summary, ...notes].map(clip);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of [...pinned, ...kept, ...auto]) {
    if (!line) continue;
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line);
    if (out.length >= MAX_NOTES) break;
  }
  return out;
}

/** Read the current saved memory for a character from the local stores. */
export function storyMemoryFor(characterId: string): string[] {
  const mem = useMemoryStore.getState();
  return buildStoryMemory(
    characterId,
    useSoulStore.getState().cards,
    mem.notes[characterId] ?? [],
    mem.summaries?.[characterId] ?? "",
  );
}

/** Pinned and remembered notes for a character, for story exports. */
export function storyNotesFor(characterId: string): string[] {
  return useSoulStore
    .getState()
    .cards.filter((c) => c.characterId === characterId && c.kind !== "lore")
    .map((c) => (c.kind === "pin" && c.title && c.title !== "Pinned" ? `${c.title}: ${c.body}` : c.body));
}
