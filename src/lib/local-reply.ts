import type { Character } from "./characters";
import { askedForName, withholdName } from "./name-hold";

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 33 + text.charCodeAt(i)) >>> 0;
  return h;
}

function placeOf(character: Character) {
  return character.setting.split(",")[0]?.trim() || character.setting;
}

function voiceBit(character: Character) {
  const line = character.voice.split(/[.!?]/)[0]?.trim() ?? "";
  return line.length > 12 ? line : character.role;
}

function isGreeting(text: string) {
  return /^(h(i|ey|ello|iya)|yo+|sup|hiya|howdy|what'?s up|whats up|good (morning|evening|night|afternoon))[.!?\s]*$/i.test(
    text,
  );
}

export function localReply(character: Character, lastUser: string, voice = false): string {
  const you = lastUser.trim().replace(/\s+/g, " ").slice(0, 220);
  const place = placeOf(character);
  const style = voiceBit(character);
  const asking = /\?/.test(you);
  const seed = hash(`${character.id}|${you}|${character.role}`);
  const nameLine = askedForName(you) ? `I'm ${character.name.split(" ")[0]}. ` : "";

  const hellos = [
    character.greeting,
    `Hey. Come in. ${place} can wait.`,
    `Hi. I was already here. What brought you over?`,
    `Hello. Don't just stand there. Sit.`,
  ];

  let written: string;
  if (isGreeting(you) || you.split(/\s+/).length <= 2) {
    const hello = hellos[seed % hellos.length] ?? hellos[0]!;
    written = `${nameLine}${hello}`.replace(/\s+/g, " ").trim();
  } else {
    const leads = asking
      ? [`That's a fair question.`, `Alright. I'll answer you straight.`]
      : [`I heard you.`, `Okay. I'm with you.`];
    const middles = [
      `${style}.`,
      `I'm still in ${place}.`,
      `${character.bio.split(/(?<=[.!?])\s+/)[0]?.replace(/\.$/, "") ?? character.role}.`,
    ];
    const tails = asking
      ? [`Ask the next one if you want the rest.`, `Your turn.`]
      : [`Tell me the part you skipped.`, `What do you want to do about it?`];
    const a = leads[seed % leads.length] ?? leads[0]!;
    const b = middles[(seed >> 3) % middles.length] ?? middles[0]!;
    const c = tails[(seed >> 6) % tails.length] ?? tails[0]!;
    written = (voice ? `${nameLine}${a} ${c}` : `${nameLine}${a} ${b} ${c}`).replace(/\s+/g, " ").trim();
  }

  return askedForName(you) ? written : withholdName(written, character.name);
}
