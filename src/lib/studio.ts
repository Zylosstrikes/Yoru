import type { Character } from "./characters";

function firstName(character: Character) {
  return character.name.split(" ")[0] ?? character.name;
}

function placeOf(character: Character) {
  return character.setting.split(",")[0]?.trim() || character.setting;
}

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export type ClipScript = {
  title: string;
  lines: string[];
};

export type MovieScene = {
  caption: string;
};

export type MovieScript = {
  title: string;
  scenes: MovieScene[];
};

export type SongScript = {
  title: string;
  mood: "night" | "pulse" | "rain" | "warm";
};

export function makeClip(character: Character, prompt = ""): ClipScript {
  const name = firstName(character);
  const place = placeOf(character);
  const asked = prompt.trim().slice(0, 80);
  const titles = [`${name}, 0:08`, `Live from ${place}`, `${name} · unsent`];
  const title = titles[hash(character.id + asked) % titles.length] ?? titles[0]!;
  const lines = asked
    ? [
        asked.replace(/\?$/, "") + ".",
        character.photoLine ?? `${place} doesn't wait.`,
        `${name} looks at you like the clip is already over.`,
      ]
    : [
        character.photoLine ?? `The light in ${place} is doing the work.`,
        `${name} doesn't pose. The camera just happens to be there.`,
        "Hold still. This is the whole movie.",
      ];
  return { title, lines };
}

export function makeMovie(character: Character): MovieScript {
  const name = firstName(character);
  const place = placeOf(character);
  const fight = character.lane === "fight";
  return {
    title: fight ? `${name}: After the bell` : `${name}: Last light`,
    scenes: [
      { caption: `${place}. Nobody important is supposed to be here.` },
      { caption: `${name} doesn't explain the night. They just start walking.` },
      {
        caption: fight
          ? "Hands still taped. The city is louder than the ring."
          : character.photoLine ?? "The camera stays too close.",
      },
      { caption: "You can leave. The film doesn't. Neither do they." },
    ],
  };
}

export function makeSong(character: Character): SongScript {
  const name = firstName(character);
  const moods: SongScript["mood"][] = ["night", "pulse", "rain", "warm"];
  const mood = moods[hash(character.id) % moods.length] ?? "night";
  const titles: Record<SongScript["mood"], string> = {
    night: `${name} after midnight`,
    pulse: `${name} on the stairs`,
    rain: `${name} in the wet`,
    warm: `${name}, indoor`,
  };
  return { title: titles[mood], mood };
}

export function wantsClip(text: string) {
  return /\b(video|clip|reel|film me|send a video)\b/i.test(text);
}

export function wantsMovie(text: string) {
  return /\b(movie|film|short film|cinema)\b/i.test(text);
}

export function wantsSong(text: string) {
  return /\b(song|music|play something|sing)\b/i.test(text);
}
