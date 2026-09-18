import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUp, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Character } from "@/lib/characters";
import { useChatStore, type ChatMessage } from "@/lib/chat-store";
import { cn } from "@/lib/utils";

const MAX_INPUT = 1200;

function newId() {
  return crypto.randomUUID();
}

export function ChatThread({ character }: { character: Character }) {
  const hydrated = useChatStore((s) => s.hydrated);
  const thread = useChatStore((s) => s.threads[character.id]);
  const ensureThread = useChatStore((s) => s.ensureThread);
  const append = useChatStore((s) => s.append);
  const setAssistantContent = useChatStore((s) => s.setAssistantContent);
  const clearThread = useChatStore((s) => s.clearThread);

  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const messages = thread ?? [];

  useEffect(() => {
    if (!hydrated) return;
    ensureThread(character.id, character.greeting);
  }, [hydrated, character.id, character.greeting, ensureThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, [character.id]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    if (content.length > MAX_INPUT) {
      toast.error("That's a little long. Shorten it and try again.");
      return;
    }

    setDraft("");
    if (areaRef.current) {
      areaRef.current.style.height = "auto";
    }

    const userMsg: ChatMessage = { id: newId(), role: "user", content };
    append(character.id, userMsg);

    const history = [...(useChatStore.getState().threads[character.id] ?? [])]
      .filter((m) => m.content.trim().length > 0)
      .slice(-16)
      .map((m) => ({ role: m.role, content: m.content }));

    const assistantId = newId();
    append(character.id, { id: assistantId, role: "assistant", content: "" });
    setPending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          characterId: character.id,
          messages: history,
        }),
      });

      if (!res.ok) {
        let message = "The line went quiet. Try again in a moment.";
        try {
          const body = (await res.json()) as { error?: string };
          if (body.error) message = body.error;
        } catch {
          /* ignore */
        }
        throw new Error(message);
      }

      if (!res.body) throw new Error("The line went quiet. Try again in a moment.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setAssistantContent(character.id, assistantId, acc);
      }
      acc += decoder.decode();
      if (!acc.trim()) {
        throw new Error("They didn't catch that. Try once more.");
      }
      setAssistantContent(character.id, assistantId, acc.trim());
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error ? err.message : "The line went quiet. Try again in a moment.";
      toast.error(message);
      const current = useChatStore.getState().threads[character.id] ?? [];
      useChatStore.setState({
        threads: {
          ...useChatStore.getState().threads,
          [character.id]: current.filter((m) => m.id !== assistantId && m.id !== userMsg.id),
        },
      });
      setDraft(content);
    } finally {
      setPending(false);
      abortRef.current = null;
      areaRef.current?.focus();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(draft);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(draft);
    }
  }

  function resize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  const showStarters =
    hydrated &&
    messages.length <= 1 &&
    !pending &&
    messages.every((m) => m.role === "assistant");

  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden opacity-40"
        aria-hidden="true"
      >
        <img
          src={character.portrait}
          alt=""
          className="size-full scale-110 object-cover object-top blur-2xl"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
      </div>

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/80 px-3 py-3 backdrop-blur-md sm:px-5">
        <Button variant="ghost" size="icon" asChild className="shrink-0">
          <Link to="/" aria-label="Back to roster">
            <ArrowLeft />
          </Link>
        </Button>
        <img
          src={character.portrait}
          alt=""
          className="size-10 shrink-0 rounded-md object-cover object-top"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium leading-tight">{character.name}</p>
          <p className="truncate text-xs text-muted">
            {character.role} · {character.age}
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Start over"
              disabled={pending}
              onClick={() => {
                abortRef.current?.abort();
                clearThread(character.id, character.greeting);
                setDraft("");
                setPending(false);
              }}
            >
              <RotateCcw />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Start over</TooltipContent>
        </Tooltip>
      </header>

      <div className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 sm:px-6">
        <div className="flex flex-1 flex-col gap-5 py-6">
          {!hydrated ? (
            <div className="space-y-4 pt-8" aria-hidden="true">
              <div className="h-16 w-4/5 rounded-lg bg-secondary" />
              <div className="ml-auto h-10 w-2/5 rounded-lg bg-secondary" />
            </div>
          ) : (
            messages.map((m) => (
              <MessageBubble key={m.id} message={m} pending={pending && !m.content} />
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {showStarters ? (
          <div className="flex flex-wrap gap-2 pb-3">
            {character.starters.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void send(s)}
                className="rounded-full bg-secondary px-3.5 py-2 text-left text-sm text-foreground shadow-[var(--shadow-border)] transition-[box-shadow,transform] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:shadow-[var(--shadow-border-hover)] active:scale-[0.96]"
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}

        <form
          onSubmit={onSubmit}
          className="composer-pad sticky bottom-0 z-10 -mx-4 bg-background px-4 pt-2 sm:-mx-6 sm:px-6"
        >
          <div className="flex items-end gap-2 rounded-xl bg-card p-2 shadow-[var(--shadow-border)]">
            <Textarea
              ref={areaRef}
              value={draft}
              maxLength={MAX_INPUT}
              rows={1}
              placeholder={`Message ${character.name.split(" ")[0]}`}
              onChange={(e) => {
                setDraft(e.target.value);
                resize(e.currentTarget);
              }}
              onKeyDown={onKeyDown}
              disabled={pending}
              className="max-h-40 min-h-11 rounded-lg border-0 bg-transparent px-3 py-2.5 shadow-none focus-visible:ring-0"
              aria-label="Message"
            />
            <Button
              type="submit"
              size="icon"
              className="shrink-0 rounded-lg"
              disabled={pending || draft.trim().length === 0}
              aria-label="Send"
            >
              <ArrowUp />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  pending,
}: {
  message: ChatMessage;
  pending: boolean;
}) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-xl text-pretty text-base leading-relaxed",
          isUser
            ? "rounded-lg bg-secondary px-3.5 py-2.5 text-foreground"
            : "text-foreground",
        )}
      >
        {pending && !message.content ? (
          <span className="typing-dots text-muted" aria-label="Writing">
            <span />
            <span />
            <span />
          </span>
        ) : (
          <p className="whitespace-pre-wrap">{message.content}</p>
        )}
      </div>
    </div>
  );
}
