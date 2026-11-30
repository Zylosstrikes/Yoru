import { CHARACTERS, getCharacter, type Character } from "./characters";
import { localReply } from "./local-reply";
import { askedForName, withholdName } from "./name-hold";

export function parseGroupIds(raw: string): string[] {
  return raw
    .split(/[.~,_-]+/)
    .map((id) => id.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 4);
}

export function charactersFromIds(ids: string[], extra: Character[] = []): Character[] {
  const roster = [...extra, ...CHARACTERS];
  const seen = new Set<string>();
  const list: Character[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    const found = extra.find((c) => c.id === id) ?? getCharacter(id) ?? roster.find((c) => c.id === id);
    if (!found) continue;
    seen.add(id);
    list.push(found);
  }
  return list;
}

export function groupKey(ids: string[]) {
  return [...new Set(ids)].sort().join(".");
}

export function groupScene(members: Character[], speaker: Character) {
  const names = members.map((m) => m.name.split(" ")[0]).join(", ");
  return `GROUP CHAT. People present: ${names}. Reply ONLY as ${speaker.name.split(" ")[0]}, in first person. Do not speak for anyone else. React to the last line. Keep 3–6 sentences. Do not say your own name unless they ask who you are.`;
}

export function localGroupReply(speaker: Character, last: string, members: Character[]) {
  const others = members
    .filter((m) => m.id !== speaker.id)
    .map((m) => m.name.split(" ")[0])
    .join(" and ");
  const base = localReply(speaker, last, false);
  const withRoom = others ? `${base} ${others} can hear this. I'm not lowering my voice.` : base;
  return askedForName(last) ? withRoom : withholdName(withRoom, speaker.name);
}
