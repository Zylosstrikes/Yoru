import type { Character } from "./characters";

function escapeRe(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function askedForName(text: string) {
  return /\b(?:what(?:'s|s| is) your name|who are you|who(?:'re| are) you|your name|call you|who is this|who am i (?:talking|speaking) (?:to|with)|introduce yourself|what should i call you|do you have a name)\b/i.test(
    text,
  );
}

export function threadAllowsName(messages: { role: string; content: string }[]) {
  return messages.some((m) => m.role === "user" && askedForName(m.content));
}

export function withholdName(text: string, name: string, streaming = false) {
  const full = name.trim();
  const first = (full.split(/\s+/)[0] ?? full).trim();
  if (!first || first.length < 2) return text;
  const names = [...new Set([full, first])].sort((a, b) => b.length - a.length);
  let out = text;
  for (const n of names) {
    const e = escapeRe(n);
    out = out
      .replace(
        new RegExp(
          `\\b(?:I['’]m|I am|This is|Name['’]?s|They call me|Call me)\\s+${e}\\b[.,!?]*`,
          "gi",
        ),
        "",
      )
      .replace(new RegExp(`\\b${e}\\s+here\\b[.,!?]*`, "gi"), "")
      .replace(new RegExp(`(?:^|(?<=[.!?]\\s))${e}[.,!?]+\\s*`, "g"), "");
  }
  out = out.replace(/[ \t]{2,}/g, " ").replace(/ +([.,!?])/g, "$1").replace(/\n{3,}/g, "\n\n").trim();
  if (streaming) {
    out = out.replace(/\b(?:I['’]m|I am|This is|Name['’]?s|Call me)\s+[A-Z][\p{L}'’-]{0,24}$/u, "").trim();
  }
  return out;
}

export function spokenLine(text: string, name: string, allowName: boolean, streaming = false) {
  return allowName ? text : withholdName(text, name, streaming);
}

export function openingLine(character: Character) {
  return withholdName(character.greeting, character.name);
}
