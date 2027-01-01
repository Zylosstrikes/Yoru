import type { Character } from "./characters";
import { getCharacter } from "./characters";
import { characterFromPersona, normalizePersona } from "./persona";
import { fetchSharedCharacter } from "./share-client";
import { getStarterCharacter } from "./starter-pack";

export type ImportResult =
  | { ok: true; character: Character; builtIn: boolean }
  | { ok: false; error: string };

const SHARED_ID = /^u-[a-z0-9]{4,32}$/;
const ANY_ID = /^[a-z0-9-]{1,40}$/i;

function portraitOk(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ||
      /^\/characters\/[a-z0-9_-]{1,60}\.(jpg|jpeg|png|webp)$/.test(value))
  );
}

function safeId(value: unknown) {
  const id = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (SHARED_ID.test(id)) return id;
  return `u-imp${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;
}

/** Pull a shared character id out of a link, a path, a query string, or a bare id. */
export function sharedIdFromText(text: string): string | null {
  const value = text.trim();
  if (!value) return null;
  if (ANY_ID.test(value)) return value.toLowerCase();
  const pathMatch = value.match(/\/c\/([a-z0-9-]{1,40})/i);
  if (pathMatch?.[1]) return pathMatch[1].toLowerCase();
  const queryMatch = value.match(/[?&]character=([a-z0-9-]{1,40})/i);
  if (queryMatch?.[1]) return queryMatch[1].toLowerCase();
  return null;
}

function fromPayload(raw: unknown): Character | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  // Accept { persona: {...} } (share format) or a flat character object.
  const personaSource = o.persona && typeof o.persona === "object" ? o.persona : o;
  const persona = normalizePersona(personaSource);
  if (!persona) return null;
  const portrait = portraitOk(o.portrait) ? o.portrait : "/characters/lark.webp";
  const voiceId = typeof o.voiceId === "string" ? o.voiceId.slice(0, 24) : undefined;
  return characterFromPersona(safeId(o.id), persona, portrait, voiceId);
}

function tryJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

/** Resolve pasted text (shared link or raw share payload) into a character. */
export async function resolveImport(text: string): Promise<ImportResult> {
  const value = text.trim();
  if (!value) return { ok: false, error: "Paste a shared character link or share code first." };

  const json = tryJson(value);
  if (json !== undefined) {
    const character = fromPayload(json);
    if (character) return { ok: true, character, builtIn: false };
    return { ok: false, error: "That share code doesn't look like a Lantern Yoru character." };
  }

  const id = sharedIdFromText(value);
  if (!id) {
    return {
      ok: false,
      error: "That doesn't look like a character link. Paste a link like lantern-yoru.onrender.com/c/u-… or a share code.",
    };
  }
  const builtIn = getCharacter(id);
  if (builtIn) return { ok: true, character: builtIn, builtIn: true };
  const starter = getStarterCharacter(id);
  if (starter) return { ok: true, character: starter, builtIn: false };
  if (!SHARED_ID.test(id)) return { ok: false, error: "No character was found for that link." };
  const shared = await fetchSharedCharacter(id);
  if (!shared) {
    return { ok: false, error: "That shared character couldn't be found. Ask your friend to share it again." };
  }
  return { ok: true, character: shared, builtIn: false };
}
