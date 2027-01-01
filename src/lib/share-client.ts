import type { Character } from "./characters";
import { characterFromPersona, normalizePersona } from "./persona";

export const SHARE_ORIGIN = "https://lantern-yoru.onrender.com";

export function shareLinkFor(id: string) {
  return `${SHARE_ORIGIN}/c/${encodeURIComponent(id)}`;
}

export async function publishSharedCharacter(character: Character): Promise<string> {
  const res = await fetch("/api/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: character.id,
      persona: {
        name: character.name,
        age: character.age,
        role: character.role,
        setting: character.setting,
        bio: character.bio,
        voice: character.voice,
        greeting: character.greeting,
      },
      portrait: character.portrait,
      voiceId: character.voiceId,
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
  if (!res.ok || !body.id) throw new Error(body.error ?? "Couldn't make a share link.");
  return body.id;
}

export async function fetchSharedCharacter(id: string): Promise<Character | null> {
  try {
    const res = await fetch(`/api/share?id=${encodeURIComponent(id)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      id?: string;
      persona?: unknown;
      portrait?: string;
      voiceId?: string;
    };
    const persona = normalizePersona(body.persona);
    if (!persona || typeof body.id !== "string" || typeof body.portrait !== "string") return null;
    return characterFromPersona(body.id, persona, body.portrait, body.voiceId);
  } catch {
    return null;
  }
}
