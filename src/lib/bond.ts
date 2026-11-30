export const BOND_TITLES = [
  "Stranger",
  "Acquaintance",
  "Familiar",
  "Regular",
  "Close",
  "Trusted",
  "Confidant",
  "Bonded",
  "Inseparable",
  "Night-bound",
] as const;

const THRESHOLDS = [0, 16, 36, 64, 100, 148, 208, 280, 368, 480];

export function bondLevel(xp: number): number {
  const n = Math.max(0, xp);
  let level = 1;
  for (let i = 0; i < THRESHOLDS.length; i += 1) {
    if (n >= (THRESHOLDS[i] ?? 0)) level = i + 1;
  }
  return Math.min(10, level);
}

export function bondTitle(xp: number): string {
  return BOND_TITLES[bondLevel(xp) - 1] ?? "Stranger";
}

export function bondProgress(xp: number): { level: number; title: string; ratio: number } {
  const level = bondLevel(xp);
  const start = THRESHOLDS[level - 1] ?? 0;
  const next = THRESHOLDS[level] ?? start + 80;
  const span = Math.max(1, next - start);
  const ratio = level >= 10 ? 1 : Math.min(1, Math.max(0, (xp - start) / span));
  return { level, title: BOND_TITLES[level - 1] ?? "Stranger", ratio };
}

export function xpForMessage(text: string, kind: "chat" | "voice" | "picture" | "gift" = "chat"): number {
  const len = text.trim().length;
  const base = kind === "voice" ? 8 : kind === "picture" ? 10 : kind === "gift" ? 12 : 6;
  return base + Math.min(8, Math.floor(len / 40));
}

export function bondPromptLine(level: number): string {
  if (level <= 2) {
    return `Bond ${level}: they just met the visitor. Stay a little guarded. Curiosity, not history.`;
  }
  if (level <= 4) {
    return `Bond ${level}: they recognize this visitor. Use their name if they gave one. Tease like a regular.`;
  }
  if (level <= 7) {
    return `Bond ${level}: this visitor has been coming back. Warmer, more specific, more willing to argue and to care.`;
  }
  return `Bond ${level}: they trust this visitor. Speak like someone who stayed. Still yourself — never syrupy, never a summary of the relationship.`;
}
