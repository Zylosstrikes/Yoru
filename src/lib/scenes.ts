import type { Character } from "./characters";
import { pickUpdate, windowUpdates } from "./pack1000";

export type TheaterScene = {
  id: string;
  title: string;
  hook: string;
  beats: string[][];
};

export function theaterScenes(character: Character): TheaterScene[] {
  const first = character.name.split(" ")[0] ?? character.name;
  const place = character.setting.split(",")[0] ?? character.setting;
  const fight = character.lane === "fight";
  return [
    {
      id: "tonight",
      title: "Tonight",
      hook: `You're at ${place}. ${first} is already there.`,
      beats: [
        ["I sit down without asking.", "I wait in the doorway.", "I brought you something."],
        ["Tell me the part you skip.", "Let's get out of here.", "Stay like this a while."],
        ["I don't want this night to end.", "Walk me out.", "One more hour."],
      ],
    },
    {
      id: fight ? "spar" : "after",
      title: fight ? "Spar" : "After hours",
      hook: fight
        ? `The ring is empty. ${first} is waiting with their hands loose.`
        : `The place is emptying. ${first} hasn't left.`,
      beats: [
        fight
          ? ["Show me how you start.", "I didn't come to fight.", "I came to watch you."]
          : ["I stayed.", "Take me somewhere quieter.", "Don't look at me like that."],
        ["What happens if I don't leave?", "You're holding back.", "Say my name."],
        ["Then I'm not going.", "Tomorrow, same place.", "Don't vanish after this."],
      ],
    },
    {
      id: "late",
      title: "Late",
      hook: pickUpdate("scene", character.id.length + character.role.length).line,
      beats: [
        ["I stayed past closing.", "Walk me through the quiet part.", "Don't turn the light up."],
        ["What are you still holding?", "Sit with me.", "Tell me the thing you almost said."],
        ["Then we don't end it here.", "Same place, later.", "I'm not ready to go."],
      ],
    },
  ];
}

export const LOOKS = [
  { id: "night", label: "Night", hint: "wearing a dark coat, lantern light, Talkie-style close portrait" },
  { id: "rain", label: "Rain", hint: "rain-soaked hair and shoulders, night street, close portrait" },
  { id: "soft", label: "Soft", hint: "indoor lamplight, no jacket, quiet close portrait" },
] as const;

export const GIFTS = [
  { id: "coffee", label: "Coffee", line: "I got you a coffee. Still hot." },
  { id: "letter", label: "Letter", line: "I wrote you something. Don't laugh." },
  { id: "light", label: "Lantern", line: "I brought a light. The street's too dark." },
] as const;

export function packGifts(seed = 1) {
  return windowUpdates("gift", seed, 24).map((row) => ({
    id: `gift-${row.id}`,
    label: row.label ?? row.title,
    line: row.line,
  }));
}

export function packLooks(seed = 1) {
  return windowUpdates("look", seed, 24).map((row) => ({
    id: `look-${row.id}`,
    label: row.label ?? row.title,
    hint: row.line,
  }));
}

export function scenePrompt(character: Character, scene: TheaterScene, choice: string, beat: number) {
  return [
    `Mini-Theater scene "${scene.title}" at ${character.setting}.`,
    scene.hook,
    `Beat ${beat + 1}. The visitor just said: "${choice}".`,
    "Stay in this scene. Answer in character. Do not mention a game, a menu, or choices.",
  ].join(" ");
}
