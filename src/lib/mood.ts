export type Mood = "idle" | "listen" | "curious" | "warm" | "tense" | "down" | "sharp";

export function moodFromText(
  text: string,
  opts: { focused?: boolean; speaking?: boolean } = {},
): Mood {
  if (opts.speaking) return "sharp";
  const raw = text.trim();
  if (!raw) return opts.focused ? "listen" : "idle";

  if (/(sorry|lonely|tired|hurt|miss you|sad|empty)/i.test(raw)) return "down";
  if (/(hate|fight|angry|shut up|stupid|leave me)/i.test(raw)) return "tense";
  if (/(love|like you|beautiful|stay|proud|missed you|warm)/i.test(raw)) return "warm";
  if (/\?/.test(raw)) return "curious";
  if (/!{2,}/.test(raw) || /\b[A-Z]{4,}\b/.test(raw)) return "sharp";
  return "listen";
}
