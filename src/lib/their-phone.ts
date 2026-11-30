import type { Character } from "./characters";
import { withholdName } from "./name-hold";

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export function theirPhone(character: Character) {
  const first = character.name.split(" ")[0] ?? character.name;
  const place = character.setting.split(",")[0] ?? character.setting;
  const seed = hash(character.id);
  const hour = 1 + (seed % 4);
  const minute = String((seed * 7) % 60).padStart(2, "0");
  const battery = 18 + (seed % 62);

  return {
    time: `${hour}:${minute}`,
    battery,
    lock: `${place}`,
    status: seed % 2 === 0 ? "silent" : "vibrate",
    notes: [
      character.bio.split(/(?<=[.!?])\s+/)[0] ?? character.bio,
      character.photoLine ?? "Don't leave the light on.",
    ],
    messages: [
      {
        from: "You",
        text: seed % 2 === 0 ? "You still up?" : "Where are you.",
      },
      {
        from: first,
        text:
          seed % 3 === 0
            ? `Still in ${place}. Don't come if you're going to be polite.`
            : `I'm here. ${character.role.toLowerCase()} hours. Come if you mean it.`,
      },
      {
        from: "Drafts",
        text: withholdName(
          character.greeting.split(/(?<=[.!?])\s+/)[0] ?? character.greeting,
          character.name,
        ),
      },
    ],
  };
}

export function suggestReplies(character: Character, last: string): string[] {
  const place = character.setting.split(",")[0] ?? "tonight";
  const asking = /\?/.test(last);
  if (asking) {
    return ["Yes. Tell me more.", "Not yet. Why?", `I'm still thinking about ${place}.`];
  }
  return [
    "What are you doing right now?",
    "Send me a picture of where you are.",
    "Don't stop there.",
  ];
}
