import type { ChatMessage } from "./chat-store";

export type StoryFormat = "md" | "txt";

export type StoryExportInput = {
  /** Story title, usually the character name or the group names. */
  title: string;
  /** Optional line under the title, e.g. the character's role and setting. */
  subtitle?: string;
  messages: ChatMessage[];
  /** Display name for the person chatting. */
  userName?: string;
  /** Display name for an assistant message (group chats have several speakers). */
  speakerName: (message: ChatMessage) => string;
  /** Pinned story notes the character keeps, included as a lore section. */
  notes?: string[];
  exportedAt?: Date;
};

function clean(text: string) {
  return text.replace(/\r\n?/g, "\n").trim();
}

function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

function mediaLines(message: ChatMessage, md: boolean): string[] {
  const media = message.media;
  if (!media) return [];
  const label = media.kind === "clip" ? "Clip" : media.kind === "movie" ? "Movie" : "Song";
  const head = md ? `*[${label}] ${media.title}*` : `[${label}] ${media.title}`;
  const body = [
    ...(media.lines ?? []),
    ...(media.scenes ?? []).map((s, i) => `${i + 1}. ${s.caption}`),
  ]
    .map(clean)
    .filter(Boolean);
  return [head, ...body];
}

/** Turn a saved chat into a clean story document in Markdown or plain text. */
export function formatStory(input: StoryExportInput, format: StoryFormat): string {
  const md = format === "md";
  const when = input.exportedAt ?? new Date();
  const you = input.userName?.trim() || "You";
  const out: string[] = [];

  out.push(md ? `# ${input.title}` : input.title);
  if (input.subtitle?.trim()) out.push(md ? `*${input.subtitle.trim()}*` : input.subtitle.trim());
  out.push(
    md
      ? `_Lantern Yoru story · saved ${isoDay(when)}_`
      : `Lantern Yoru story · saved ${isoDay(when)}`,
  );
  out.push("");

  const notes = (input.notes ?? []).map(clean).filter(Boolean);
  if (notes.length > 0) {
    out.push(md ? "## Story notes" : "STORY NOTES");
    for (const note of notes) out.push(`- ${note}`);
    out.push("");
    if (!md) out.push("---", "");
  }

  for (const message of input.messages) {
    const media = mediaLines(message, md);
    const text = clean(message.content ?? "");
    if (media.length === 0 && !text && !message.imageUrl) continue;
    const name = message.role === "user" ? you : input.speakerName(message);
    out.push(md ? `**${name}:**` : `${name}:`);
    if (media.length > 0) out.push(...media);
    else {
      if (message.imageUrl) out.push(md ? "_[picture]_" : "[picture]");
      if (text) out.push(text);
    }
    out.push("");
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function storyFileName(title: string, format: StoryFormat, date = new Date()) {
  const slug =
    title
      .normalize("NFKD")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48)
      .toLowerCase() || "story";
  return `lantern-yoru-${slug}-${isoDay(date)}.${format}`;
}

/** Save text as a file on the device. Returns false if the browser blocks it. */
export function downloadText(filename: string, text: string, mime: string): boolean {
  try {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
