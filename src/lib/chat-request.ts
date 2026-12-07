import type { Character } from "./characters";
import type { ChatMessage } from "./chat-store";
import { personaOf } from "./persona";

const MAX_MESSAGE = 1200;

export function chatPayload(
  character: Character,
  thread: ChatMessage[] | undefined,
  extra: {
    bondLevel?: number;
    model?: string;
    voice?: boolean;
    memory?: string[];
    scene?: string;
    tone?: string;
    reroll?: string;
    cont?: boolean;
  } = {},
) {
  let messages = (thread ?? [])
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, MAX_MESSAGE),
    }))
    .filter((m) => m.content.length > 0)
    .slice(-12);
  if (extra.reroll && messages.at(-1)?.role === "assistant") {
    messages = messages.slice(0, -1);
  }

  return {
    characterId: character.id,
    messages,
    bondLevel: Math.min(10, Math.max(1, Math.round(extra.bondLevel ?? 1))),
    model: extra.model,
    voice: extra.voice,
    memory: (extra.memory ?? []).slice(0, 8),
    scene: extra.scene?.slice(0, 800),
    tone: extra.tone,
    reroll: extra.reroll?.slice(0, 500),
    continue: extra.cont,
    ...(character.custom ? { persona: personaOf(character) } : {}),
  };
}
