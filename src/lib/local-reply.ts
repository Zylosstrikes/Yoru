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

export function localReply(character: Character, lastUser: string, voice = false): string {
  const you = lastUser.trim().replace(/\s+/g, " ").slice(0, 220);
  const seed = hash(`${character.id}|${you}`);
  const nameLine = askedForName(you) ? `I'm ${character.name.split(" ")[0]}. ` : "";

  let written: string;
  if (!you || isGreeting(you)) {
    written = `${nameLine}${helloFrom(character, seed)}`;
  } else {
    const place = placeOf(character);
    const asking = you.includes("?");
    const lead = asking ? "Alright. I'll answer that." : "I heard you.";
    const stay = voice
      ? `I'm still at the ${place}.`
      : `${character.bio.split(/(?<=[.!?])\s+/)[0]?.replace(/\.$/, "") ?? `I'm at the ${place}`}.`;
    const tail = asking ? "What else do you want to know?" : "Go on. I'm listening.";
    written = `${nameLine}${lead} ${stay} ${tail}`;
  }

  const line = written.replace(/\s+/g, " ").trim();
  return askedForName(you) ? line : withholdName(line, character.name);
}
