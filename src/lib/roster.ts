import { CHARACTERS, type Character } from "./characters";

export function fullRoster(custom: Character[] = []): Character[] {
  return [...custom, ...CHARACTERS];
}

export function neighborsOf(id: string, custom: Character[] = []) {
  const list = fullRoster(custom);
  const index = list.findIndex((character) => character.id === id);
  if (index < 0) return { prev: undefined, next: undefined };
  return {
    prev: list[index - 1],
    next: list[index + 1],
  };
}
