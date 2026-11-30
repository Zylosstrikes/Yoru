import type { Character } from "./characters";
import type { ChatMessage } from "./chat-store";
import { personaOf } from "./persona";

const MAX_MESSAGE = 1200;

export function chatPayload(
  character: Character,
  thread: ChatMessage[] | undefined,
  extra: { bondLevel?: number; model?: string; voice?: boolean; memory?: string[]; scene?: string } = {},
) {
  const messages = (thread ?? [])
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, MAX_MESSAGE),
    }))
    .filter((m) => m.content.length > 0)
    .slice(-16);

  return {
    characterId: character.id,
    messages,
    bondLevel: Math.min(10, Math.max(1, Math.round(extra.bondLevel ?? 1))),
    model: extra.model,
    voice: extra.voice,
    memory: (extra.memory ?? []).slice(0, 8),
    scene: extra.scene?.slice(0, 800),
    ...(character.custom ? { persona: personaOf(character) } : {}),
  };
}
