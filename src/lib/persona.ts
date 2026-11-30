import { z } from "zod";
import { getCharacter, type Character } from "./characters";

export const PersonaSchema = z.object({
  name: z.string().min(1).max(40),
  age: z.coerce.number().int().min(21).max(80).default(24),
  role: z.string().min(1).max(40),
  setting: z.string().min(1).max(80),
  bio: z.string().min(1).max(500),
  voice: z.string().min(1).max(400),
  greeting: z.string().min(1).max(400),
});

export type Persona = z.infer<typeof PersonaSchema>;

function clip(value: unknown, fallback: string, max: number) {
  const text = String(value ?? "").trim();
  return (text || fallback).slice(0, max);
}

export function normalizePersona(raw: unknown): Persona | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const parsed = PersonaSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const o = raw as Record<string, unknown>;
  const name = clip(o.name, "", 40);
  if (name.length < 1) return undefined;
  const ageNum = Number(o.age);
  return {
    name,
    age: Number.isFinite(ageNum) ? Math.min(80, Math.max(21, Math.round(ageNum))) : 24,
    role: clip(o.role, "Night person", 40),
    setting: clip(o.setting, "Tonight", 80),
    bio: clip(o.bio, "They don't say much about themselves.", 500),
    voice: clip(o.voice, "Direct, a little tired, still here.", 400),
    greeting: clip(o.greeting, "You made it. Sit down.", 400),
  };
}

export function personaOf(character: Character): Persona {
  return {
    name: character.name,
    age: character.age,
    role: character.role,
    setting: character.setting,
    bio: character.bio,
    voice: character.voice,
    greeting: character.greeting,
  };
}

export function characterFromPersona(
  id: string,
  persona: Persona,
  portrait: string,
  voiceId?: string,
): Character {
  return {
    id,
    ...persona,
    portrait,
    lane: "lounge",
    tags: ["mine", "lounge"],
    custom: true,
    photoLine: "This is where I am tonight.",
    voiceId,
    starters: [
      "What does a night look like for you?",
      "Send me a picture of where you are.",
      "What are you still hoping for?",
    ],
  };
}

export function isCustomId(id: string) {
  return id.startsWith("u-");
}

export function resolveCharacter(
  characterId: string,
  persona: Persona | undefined,
  portrait = "",
): Character | undefined {
  if (isCustomId(characterId)) {
    const normalized = persona ? normalizePersona(persona) : undefined;
    if (!normalized) return undefined;
    return characterFromPersona(characterId, normalized, portrait);
  }
  return getCharacter(characterId);
}
