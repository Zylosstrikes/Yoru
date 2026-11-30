import type { Character } from "./characters";

export const VOICE_OPTIONS = [
  { id: "ara", label: "Ara" },
  { id: "eve", label: "Eve" },
  { id: "luna", label: "Luna" },
  { id: "iris", label: "Iris" },
  { id: "carina", label: "Carina" },
  { id: "leo", label: "Leo" },
  { id: "rex", label: "Rex" },
  { id: "orion", label: "Orion" },
  { id: "lux", label: "Lux" },
  { id: "atlas", label: "Atlas" },
] as const;

export function ttsVoiceFor(character: Character): string {
  if (character.voiceId) return character.voiceId;
  let hash = 0;
  for (const ch of character.id) {
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return VOICE_OPTIONS[hash % VOICE_OPTIONS.length]?.id ?? "eve";
}

export function speakable(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_#>`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 900);
}
