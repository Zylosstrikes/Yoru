import type { Character } from "./characters";
import { askedForName, withholdName } from "./name-hold";

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 33 + text.charCodeAt(i)) >>> 0;
  return h;
}

function placeOf(character: Character) {
  return character.setting.split(",")[0]?.trim() || "here";
}

function isGreeting(text: string) {
  const t = text
    .toLowerCase()
    .replace(/[^a-z'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return /^(?:h+i+|hey+|hello+|yo+|sup|hiya|howdy|what'?s up|good morning|good evening|good night|good afternoon)(?: there| you| again)?$/.test(
    t,
  );
}

function helloFrom(character: Character, seed: number) {
  const first = character.greeting.split(/(?<=[.!?])\s+/)[0]?.trim() || "Hey.";
  const place = placeOf(character);
  const lines = [
    first,
    `Hey. I'm on the ${place}. You can stay.`,
    `Hi. I didn't think anyone else was coming by.`,
  ];
  return lines[seed % lines.length] ?? first;
}

function sceneBeat(character: Character, seed: number) {
  const place = placeOf(character);
  const beats = [
    `*glances over from the ${place}*`,
    `*shifts, the ${place} quiet around them*`,
    `*looks at you a second longer than they meant to*`,
  ];
  return beats[seed % beats.length] ?? beats[0]!;
}

export function localReply(character: Character, lastUser: string, voice = false): string {
  const you = lastUser.trim().replace(/\s+/g, " ").slice(0, 220);
  const seed = hash(`${character.id}|${you}`);
  const nameLine = askedForName(you) ? `I'm ${character.name.split(" ")[0]}. ` : "";
  const spoken = !you || isGreeting(you) ? helloFrom(character, seed) : you.includes("?") ? "Alright. I'll answer that. What else do you want to know?" : "I heard you. Go on. I'm listening.";
  const line = voice
    ? `${nameLine}${spoken}`.replace(/\s+/g, " ").trim()
    : `${sceneBeat(character, seed)}\n\n${nameLine}${spoken}`.trim();
  return askedForName(you) ? line : withholdName(line, character.name);
}
