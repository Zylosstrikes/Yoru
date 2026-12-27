import { useMemo, useState } from "react";
import { Copy, Download, FileText, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/lib/chat-store";
import {
  copyText,
  downloadText,
  formatStory,
  storyFileName,
  type StoryExportInput,
  type StoryFormat,
} from "@/lib/story-export";

export function StoryExportSheet({
  title,
  subtitle,
  messages,
  speakerName,
  notes,
  onClose,
}: {
  title: string;
  subtitle?: string;
  messages: ChatMessage[];
  speakerName: (message: ChatMessage) => string;
  notes?: string[];
  onClose: () => void;
}) {
  const [format, setFormat] = useState<StoryFormat>("md");
  const input: StoryExportInput = useMemo(
    () => ({ title, subtitle, messages, speakerName, notes }),
    [title, subtitle, messages, speakerName, notes],
  );
  const text = useMemo(() => formatStory(input, format), [input, format]);
  const lines = messages.filter((m) => (m.content ?? "").trim() || m.media || m.imageUrl).length;

  function save(kind: StoryFormat) {
    const body = formatStory(input, kind);
    const ok = downloadText(
      storyFileName(title, kind),
      body,
      kind === "md" ? "text/markdown" : "text/plain",
    );
    if (ok) toast.success(`Story saved as ${kind === "md" ? "Markdown" : "text"}`);
    else toast.error("Couldn't save the file. Try Copy story instead.");
  }

  async function copy() {
    const ok = await copyText(text);
    if (ok) toast.success("Story copied");
    else toast.error("Couldn't copy the story.");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save story"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl border border-white/10 bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-foreground shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-2xl">Save story</h2>
            <p className="truncate text-xs text-muted">
              {title} · {lines} {lines === 1 ? "line" : "lines"}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="ml-auto rounded-full" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="mt-2 text-sm text-muted">
          Download this chat as a clean story file, or copy it. It stays on your device.
        </p>
        <div className="mt-3 flex gap-2" role="tablist" aria-label="Story format">
          {(
            [
              ["md", "Markdown (.md)"],
              ["txt", "Text (.txt)"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={format === id}
              onClick={() => setFormat(id)}
              className={`h-9 rounded-full px-3 text-xs font-medium ${
                format === id ? "bg-primary text-primary-foreground" : "bg-secondary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <pre
          className="mt-3 min-h-32 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-secondary/60 p-3 font-mono text-xs leading-relaxed"
          aria-label="Story preview"
        >
          {text}
        </pre>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Button type="button" className="rounded-full" onClick={() => save("md")}>
            <Download />
            Markdown
          </Button>
          <Button type="button" variant="secondary" className="rounded-full" onClick={() => save("txt")}>
            <FileText />
            Text
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="col-span-2 rounded-full sm:col-span-1"
            onClick={() => void copy()}
          >
            <Copy />
            Copy story
          </Button>
        </div>
      </div>
    </div>
  );
}
