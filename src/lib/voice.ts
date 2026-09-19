import type { Character } from "./characters";

const VOICES = [
  "ara",
  "eve",
  "luna",
  "iris",
  "carina",
  "leo",
  "rex",
  "orion",
  "lux",
  "atlas",
] as const;

export function ttsVoiceFor(character: Character): string {
  if (character.voiceId) return character.voiceId;
  let hash = 0;
  for (const ch of character.id) {
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return VOICES[hash % VOICES.length] ?? "eve";
}

export function speakable(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_#>`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 480);
}
