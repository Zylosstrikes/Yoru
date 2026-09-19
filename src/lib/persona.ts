import { z } from "zod";
import { getCharacter, type Character } from "./characters";

export const PersonaSchema = z.object({
  name: z.string().min(2).max(40),
  age: z.number().int().min(21).max(80),
  role: z.string().min(2).max(40),
  setting: z.string().min(2).max(80),
  bio: z.string().min(10).max(500),
  voice: z.string().min(10).max(400),
  greeting: z.string().min(10).max(400),
});

export type Persona = z.infer<typeof PersonaSchema>;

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
): Character {
  return {
    id,
    ...persona,
    portrait,
    lane: "lounge",
    tags: ["mine", "lounge"],
    custom: true,
    photoLine: "This is where I am tonight.",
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
    if (!persona) return undefined;
    return characterFromPersona(characterId, persona, portrait);
  }
  return getCharacter(characterId);
}

