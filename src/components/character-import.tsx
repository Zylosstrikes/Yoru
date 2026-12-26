import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { Check, Download, MessageCircle, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LivePortrait } from "@/components/live-portrait";
import { useCustomStore } from "@/lib/custom-store";
import { resolveImport } from "@/lib/import-character";
import { STARTER_PACK, type StarterPackEntry } from "@/lib/starter-pack";
import type { Character } from "@/lib/characters";
import { cn } from "@/lib/utils";

/** Render dialogs on <body> so transformed/animated ancestors can't trap them under the tab bar. */
function DialogPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

function useDialogEscape(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);
}

export function ImportCharacterDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const adopt = useCustomStore((s) => s.adopt);
  const characters = useCustomStore((s) => s.characters);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ character: Character; builtIn: boolean } | null>(null);
  const [error, setError] = useState("");
  useDialogEscape(open, onClose);

  useEffect(() => {
    if (!open) {
      setText("");
      setPreview(null);
      setError("");
      setBusy(false);
    }
  }, [open]);

  if (!open) return null;

  async function find() {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await resolveImport(text);
    setBusy(false);
    if (!result.ok) {
      setPreview(null);
      setError(result.error);
      return;
    }
    setPreview({ character: result.character, builtIn: result.builtIn });
  }

  async function pasteFromClipboard() {
    try {
      const value = await navigator.clipboard.readText();
      if (value) {
        setText(value);
        setError("");
      }
    } catch {
      toast.message("Paste the link into the box instead.");
    }
  }

  function addAndMaybeChat(chat: boolean) {
    if (!preview) return;
    const { character, builtIn } = preview;
    const already = characters.some((c) => c.id === character.id);
    if (!builtIn) adopt(character);
    if (builtIn) toast.success(`${character.name.split(" ")[0]} is already on the roster`);
    else if (already) toast.success(`${character.name.split(" ")[0]} is already in your characters`);
    else toast.success(`Imported ${character.name.split(" ")[0]}`, { description: "Added to your characters." });
    onClose();
    if (chat || builtIn) void navigate({ to: "/c/$id", params: { id: character.id } });
  }

  return (
    <DialogPortal>
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-background/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-character-title"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[var(--shadow-border)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 id="import-character-title" className="font-display text-2xl">
              Import character
            </h2>
            <p className="mt-1 text-sm text-muted text-pretty">
              Paste a shared character link from a friend, or a raw share code.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close import"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary"
          >
            <X className="size-4" />
          </button>
        </div>

        <label htmlFor="import-character-input" className="mt-4 mb-1.5 block text-sm text-muted">
          Character link or share code
        </label>
        <Textarea
          id="import-character-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPreview(null);
            setError("");
          }}
          rows={3}
          placeholder="https://yoru.lumenaiassistant.com/c/u-…"
          className="min-h-20 resize-none"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => void pasteFromClipboard()}>
            Paste
          </Button>
          <Button type="button" disabled={busy || !text.trim()} onClick={() => void find()} className="flex-1">
            <Download className="size-4" />
            {busy ? "Looking…" : "Find character"}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-blush text-pretty">
            {error}
          </p>
        ) : null}

        {preview ? (
          <div className="mt-4 flex gap-3 rounded-xl bg-secondary p-3">
            <div className="aspect-portrait w-20 shrink-0 overflow-hidden rounded-lg bg-background">
              <LivePortrait
                src={preview.character.portrait}
                id={`import-${preview.character.id}`}
                className="size-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-xl">{preview.character.name}</p>
              <p className="truncate text-xs font-medium text-blush">
                {preview.character.role} · {preview.character.age}
              </p>
              <p className="mt-1 line-clamp-3 text-sm text-muted">{preview.character.bio}</p>
            </div>
          </div>
        ) : null}
        {preview ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" onClick={() => addAndMaybeChat(false)}>
              <Plus className="size-4" />
              Add to mine
            </Button>
            <Button type="button" onClick={() => addAndMaybeChat(true)}>
              <MessageCircle className="size-4" />
              Start chatting
            </Button>
          </div>
        ) : null}
      </div>
    </div>
    </DialogPortal>
  );
}

export function ImportCharacterButton({
  className,
  label = "Import character",
}: {
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-lilac/20 px-3.5 text-sm font-medium text-lilac transition-opacity hover:opacity-90 active:scale-95",
          className,
        )}
      >
        <Download className="size-4" aria-hidden="true" />
        {label}
      </button>
      <ImportCharacterDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function StarterPreview({
  entry,
  onClose,
}: {
  entry: StarterPackEntry;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const adopt = useCustomStore((s) => s.adopt);
  const owned = useCustomStore((s) => s.characters.some((c) => c.id === entry.character.id));
  useDialogEscape(true, onClose);
  const first = entry.character.name.split(" ")[0];

  function add(chat: boolean) {
    adopt(entry.character);
    toast.success(owned ? `${first} is already in your characters` : `Added ${first} to your characters`, {
      description: entry.packLabel,
    });
    onClose();
    if (chat) void navigate({ to: "/c/$id", params: { id: entry.character.id } });
  }

  return (
    <DialogPortal>
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-background/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="starter-preview-title"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-card shadow-[var(--shadow-border)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10]">
          <LivePortrait
            src={entry.character.portrait}
            id={`starter-preview-${entry.character.id}`}
            className="size-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent" aria-hidden="true" />
          <button
            type="button"
            aria-label="Close preview"
            onClick={onClose}
            className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-background/70"
          >
            <X className="size-4" />
          </button>
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="text-xs font-medium tracking-wide text-honey">{entry.packLabel}</p>
            <h2 id="starter-preview-title" className="font-display text-3xl">
              {entry.character.name}
            </h2>
            <p className="text-sm text-foreground/85">
              {entry.character.role} · {entry.character.age}
            </p>
          </div>
        </div>
        <div className="space-y-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <p className="text-sm leading-relaxed text-muted text-pretty">{entry.character.bio}</p>
          <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-pretty">“{entry.character.greeting}”</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" onClick={() => add(false)}>
              {owned ? <Check className="size-4" /> : <Plus className="size-4" />}
              {owned ? "In your characters" : "Add to mine"}
            </Button>
            <Button type="button" onClick={() => add(true)}>
              <MessageCircle className="size-4" />
              Start chatting
            </Button>
          </div>
        </div>
      </div>
    </div>
    </DialogPortal>
  );
}

export function StarterPackSection({ className }: { className?: string }) {
  const custom = useCustomStore((s) => s.characters);
  const adopt = useCustomStore((s) => s.adopt);
  const navigate = useNavigate();
  const [preview, setPreview] = useState<StarterPackEntry | null>(null);
  const ownedCount = STARTER_PACK.filter((e) => custom.some((c) => c.id === e.character.id)).length;

  function addAll() {
    let added = 0;
    for (const entry of STARTER_PACK) {
      if (!useCustomStore.getState().characters.some((c) => c.id === entry.character.id)) {
        adopt(entry.character);
        added += 1;
      }
    }
    toast.success(added === 0 ? "The whole starter pack is already yours" : `Added ${added} starter characters`, {
      description: "Find them under Yours.",
    });
  }

  return (
    <section aria-label="Community starter pack" className={cn("min-w-0", className)}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-medium text-honey">
            <Sparkles className="size-4" aria-hidden="true" />
            Community starter pack
          </p>
          <p className="mt-0.5 text-xs text-muted">Ready-to-chat characters from around the world.</p>
        </div>
        <button
          type="button"
          onClick={addAll}
          className="h-9 shrink-0 rounded-full bg-honey/20 px-3 text-xs font-medium text-honey"
        >
          {ownedCount === STARTER_PACK.length ? "All added" : "Add all"}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {STARTER_PACK.map((entry) => {
          const owned = custom.some((c) => c.id === entry.character.id);
          const first = entry.character.name.split(" ")[0];
          return (
            <article
              key={entry.character.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl bg-secondary"
            >
              <button
                type="button"
                onClick={() => setPreview(entry)}
                aria-label={`Preview ${entry.character.name}`}
                className="relative block aspect-portrait w-full overflow-hidden text-left"
              >
                <LivePortrait
                  src={entry.character.portrait}
                  id={`pack-${entry.character.id}`}
                  className="absolute inset-0 size-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/10 to-transparent" aria-hidden="true" />
                <span className="absolute top-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-background/70 px-2 py-0.5 text-[11px] font-medium text-honey">
                  {entry.packLabel}
                </span>
                <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-2.5">
                  <span className="truncate font-display text-2xl leading-none">{first}</span>
                  <span className="line-clamp-2 text-xs text-foreground/85">{entry.blurb}</span>
                </span>
              </button>
              <div className="grid grid-cols-2 gap-1 p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    adopt(entry.character);
                    toast.success(owned ? `${first} is already in your characters` : `Added ${first} to your characters`);
                  }}
                  className="inline-flex h-9 min-w-0 items-center justify-center gap-1 rounded-lg bg-background/60 px-1 text-xs font-medium"
                >
                  {owned ? <Check className="size-3.5 shrink-0" /> : <Plus className="size-3.5 shrink-0" />}
                  <span className="truncate">{owned ? "Added" : "Add"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    adopt(entry.character);
                    void navigate({ to: "/c/$id", params: { id: entry.character.id } });
                  }}
                  className="inline-flex h-9 min-w-0 items-center justify-center gap-1 rounded-lg bg-blush px-1 text-xs font-medium text-blush-foreground"
                >
                  <MessageCircle className="size-3.5 shrink-0" />
                  <span className="truncate">Chat</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {preview ? <StarterPreview entry={preview} onClose={() => setPreview(null)} /> : null}
    </section>
  );
}
