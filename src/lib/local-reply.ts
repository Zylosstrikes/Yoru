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

function topic(text: string) {
  const clean = text.trim().replace(/\s+/g, " ");
  const cut = (clean.split(/[.!?]/)[0] ?? clean).replace(/^["']+|["']+$/g, "");
  return cut.slice(0, 72);
}

export function localReply(character: Character, lastUser: string, voice = false): string {
  const you = lastUser.trim().replace(/\s+/g, " ").slice(0, 220);
  const place = placeOf(character);
  const style = voiceBit(character);
  const heard = topic(you) || "that";
  const asking = /\?/.test(you);
  const seed = hash(`${character.id}|${you}|${character.role}`);
  const nameLine = askedForName(you)
    ? `I'm ${character.name.split(" ")[0]}. `
    : "";

  const leads = [
    `${heard}. I don't let that sit.`,
    `You came in with "${heard}." I'm answering it.`,
    asking ? `You asked, so I'll stop circling it.` : `I'm not going to pretend I missed that.`,
    `${place} is loud tonight, and I still heard you.`,
  ];
  const middles = [
    `${style}. That's how I talk when it matters.`,
    `I'm a ${character.role}. ${place} doesn't change that.`,
    `${character.bio.split(/(?<=[.!?])\s+/)[0]?.replace(/\.$/, "") ?? character.role}.`,
    `Out here in ${place}, people waste the first sentence. You didn't.`,
  ];
  const tails = asking
    ? [
        `That's the honest version. Ask the next one if you can take it.`,
        `Your move. Don't water it down.`,
      ]
    : [
        `Tell me why you said it. I want the part you skipped.`,
        `Stay on that. I'm not switching the subject.`,
        `What do you want me to do with it?`,
      ];

  const a = leads[seed % leads.length] ?? leads[0]!;
  const b = middles[(seed >> 3) % middles.length] ?? middles[0]!;
  const c = tails[(seed >> 6) % tails.length] ?? tails[0]!;
  const written = voice ? `${nameLine}${a} ${c}` : `${nameLine}${a} ${b} ${c}`;
  const line = written.replace(/\s+/g, " ").trim();
  return askedForName(you) ? line : withholdName(line, character.name);
}
