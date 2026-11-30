export function liveDelayMs(id: string): number {
  let hash = 0;
  for (const ch of id) {
    hash = (hash * 33 + ch.charCodeAt(0)) >>> 0;
  }
  return hash % 11000;
}
