import type { Character } from "./characters";
import { askedForName, withholdName } from "./name-hold";
import { pickUpdate } from "./pack1000";

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function firstName(character: Character) {
  return character.name.split(" ")[0] ?? character.name;
}

function placeOf(character: Character) {
  return character.setting.split(",")[0]?.trim() || character.setting;
}

function bioBit(character: Character) {
  const piece = character.bio.split(/(?<=[.!?])\s+/).find((s) => s.length > 20);
  return (piece ?? character.bio).replace(/\.$/, "");
}

function hook(text: string) {
  const clean = text.trim().replace(/\s+/g, " ");
  const cut = clean.split(/[.!?]/)[0] ?? clean;
  return cut.slice(0, 90);
}

export function localReply(character: Character, lastUser: string, voice = false): string {
  const you = lastUser.trim().replace(/\s+/g, " ").slice(0, 220);
  const name = firstName(character);
  const place = placeOf(character);
  const bit = bioBit(character);
  const heard = hook(you);
  const asking = /\?/.test(you);
  const warm = /\b(love|miss|like you|cute|pretty|handsome|here|stay|lonely|night)\b/i.test(you);
  const pic = /\b(pic|photo|selfie|image)\b/i.test(you);
  const seed = hash(`${character.id}|${you}|${character.role}`);

  const openers = asking
    ? [
        `You ask like ${place} is a quiet room.`,
        `That's a real question. Most people waste my time.`,
        `Alright. I'll answer you, but I'm not dressing it up.`,
      ]
    : warm
      ? [
          `Don't say it like that unless you plan to stay.`,
          `Careful. I was already looking at you.`,
          `You came in hot. I'm not moving.`,
        ]
      : pic
        ? [
            `Camera's already up. Light's a mess in ${place}.`,
            `You want a picture? Fine. Don't expect pretty.`,
          ]
        : [
            `I heard you. "${heard}${heard.endsWith("?") ? "" : "."}"`,
            `Say that again and I might actually get interested.`,
            `You talk like you've got all night. Lucky for you, so do I.`,
          ];

  const middles = askedForName(you)
    ? [
        `I'm ${name}. ${character.role}, still in ${place}.`,
        `${bit}. That's the part people skip.`,
        `This is ${place}. It doesn't care if you're ready.`,
        `${character.voice.split(".")[0] ?? "I don't perform for strangers"}. That's me, not a bit.`,
      ]
    : [
        `${character.role}, still in ${place}.`,
        `${bit}. That's the part people skip.`,
        `This is ${place}. It doesn't care if you're ready.`,
        `${character.voice.split(".")[0] ?? "I don't perform for strangers"}. That's me, not a bit.`,
      ];

  const tails = asking
    ? [
        `You want the true version or the one that lets you sleep?`,
        `Ask me the next one like you mean it.`,
        `Your turn. Don't get shy now.`,
      ]
    : warm
      ? [
          `Come closer if you're going to talk like that.`,
          `I'm still here. Don't disappear after one nice sentence.`,
          `Stay. I'm not done looking at you.`,
        ]
      : [
          `So what did you actually come here for?`,
          `Keep going. I'm listening, and I don't do that for everyone.`,
          `Tell me something that isn't small talk.`,
          `If you're going to sit with me, talk like it matters.`,
        ];

  const extra = [
    `I don't wrap things up in one line. That's a waste of a night.`,
    `There's more. There always is, if you don't run.`,
    `I could stop talking. I won't.`,
  ];

  const extraLine = pickUpdate("chat", seed).line;
  const a = openers[seed % openers.length] ?? openers[0]!;
  const b = middles[(seed >> 3) % middles.length] ?? middles[0]!;
  const c = extra[(seed >> 5) % extra.length] ?? extra[0]!;
  const d = tails[(seed >> 7) % tails.length] ?? tails[0]!;

  if (voice) {
    const spoken = `${a} ${b} ${extraLine} ${d}`.replace(/\s+/g, " ").trim();
    return askedForName(you) ? spoken : withholdName(spoken, character.name);
  }
  const written = `${a} ${b} ${c} ${extraLine} ${d}`.replace(/\s+/g, " ").trim();
  return askedForName(you) ? written : withholdName(written, character.name);
}
