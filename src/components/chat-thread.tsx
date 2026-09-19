import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowUp, ImageIcon, Phone, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MusicToggle } from "@/components/night-audio";
import { VoiceCall } from "@/components/voice-call";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { bondProgress, xpForMessage } from "@/lib/bond";
import { useBondStore } from "@/lib/bond-store";
import type { Character } from "@/lib/characters";
import { useChatStore, type ChatMessage } from "@/lib/chat-store";
import { useCustomStore } from "@/lib/custom-store";
import { moodFromText } from "@/lib/mood";
import { personaOf } from "@/lib/persona";
import { cn } from "@/lib/utils";

const MAX_INPUT = 1200;
const MAX_PICTURES = 3;

function newId() {
  return crypto.randomUUID();
}

function wantsPicture(text: string) {
  return /\b(pics?|pictures?|photos?|selfies?|images?)\b/i.test(text);
}

export function ChatThread({ character }: { character: Character }) {
  const navigate = useNavigate();
  const hydrated = useChatStore((s) => s.hydrated);
  const thread = useChatStore((s) => s.threads[character.id]);
  const ensureThread = useChatStore((s) => s.ensureThread);
  const append = useChatStore((s) => s.append);
  const setAssistantContent = useChatStore((s) => s.setAssistantContent);
  const setAssistantImage = useChatStore((s) => s.setAssistantImage);
  const clearThread = useChatStore((s) => s.clearThread);
  const removeCustom = useCustomStore((s) => s.remove);
  const xp = useBondStore((s) => s.xp[character.id] ?? 0);
  const addXp = useBondStore((s) => s.addXp);
  const bond = bondProgress(xp);

  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [focused, setFocused] = useState(false);
  const [calling, setCalling] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const messages = thread ?? [];
  const pictureCount = messages.filter((m) => m.imageUrl).length;
  const firstName = character.name.split(" ")[0] ?? character.name;
  const extra = character.custom
    ? { persona: personaOf(character), portrait: character.portrait }
    : {};
  const mood = useMemo(
    () => moodFromText(draft, { focused, speaking }),
    [draft, focused, speaking],
  );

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
    if (wantsPicture(content)) {
      await requestPicture(content);
      return;
    }

    setDraft("");
    if (areaRef.current) areaRef.current.style.height = "auto";

    const userMsg: ChatMessage = { id: newId(), role: "user", content };
    append(character.id, userMsg);
    addXp(character.id, xpForMessage(content, "chat"));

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
          bondLevel: bond.level,
          ...extra,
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

  async function requestPicture(userText?: string) {
    if (pending) return;
    if (pictureCount >= MAX_PICTURES) {
      toast.error("That's all the pictures for this thread.");
      return;
    }

    const content = userText?.trim() || "Send me a picture of where you are.";
    setDraft("");
    if (areaRef.current) areaRef.current.style.height = "auto";

    const userMsg: ChatMessage = { id: newId(), role: "user", content };
    append(character.id, userMsg);
    addXp(character.id, xpForMessage(content, "picture"));
    const assistantId = newId();
    append(character.id, { id: assistantId, role: "assistant", content: "" });
    setPending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/picture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ characterId: character.id, ...extra }),
      });
      if (!res.ok) {
        let message = "Couldn't take that picture. Try again in a moment.";
        try {
          const body = (await res.json()) as { error?: string };
          if (body.error) message = body.error;
        } catch {
          /* ignore */
        }
        throw new Error(message);
      }
      const body = (await res.json()) as { url?: string; caption?: string };
      if (!body.url) throw new Error("Couldn't take that picture. Try again in a moment.");
      setAssistantImage(
        character.id,
        assistantId,
        body.url,
        body.caption ?? "This is where I am tonight.",
      );
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error ? err.message : "Couldn't take that picture. Try again in a moment.";
      toast.error(message);
      const current = useChatStore.getState().threads[character.id] ?? [];
      useChatStore.setState({
        threads: {
          ...useChatStore.getState().threads,
          [character.id]: current.filter((m) => m.id !== assistantId && m.id !== userMsg.id),
        },
      });
    } finally {
      setPending(false);
      abortRef.current = null;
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
    <div className="relative flex min-h-dvh flex-col text-foreground">
      <img
        src={character.portrait}
        alt=""
        className={cn(
          "chat-portrait pointer-events-none fixed inset-0 size-full object-cover object-top",
          mood === "idle" ? "portrait-drift" : `mood-${mood}`,
        )}
      />
      <div className={cn("chat-veil pointer-events-none fixed inset-0", `veil-${mood}`)} aria-hidden="true" />

      <header className="relative z-20 mx-3 mt-3 flex items-center gap-1 rounded-xl bg-background/55 px-1 py-1 shadow-[var(--shadow-border)] backdrop-blur-md">
        <Button variant="ghost" size="icon" asChild className="shrink-0 rounded-full">
          <Link to="/" aria-label="Back to roster">
            <ArrowLeft />
          </Link>
        </Button>
        <img
          src={character.portrait}
          alt=""
          className="size-9 shrink-0 rounded-full object-cover object-top"
        />
        <div className="min-w-0 flex-1 py-1 pr-1">
          <p className="truncate text-sm font-medium leading-tight">{character.name}</p>
          <p className="truncate text-xs text-muted">
            Lv. {bond.level} {bond.title}
          </p>
          <div className="bond-track mt-1" aria-hidden="true">
            <span style={{ width: `${Math.round(bond.ratio * 100)}%` }} />
          </div>
        </div>
        <MusicToggle />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-full"
              aria-label="Voice call"
              disabled={pending}
              onClick={() => setCalling(true)}
            >
              <Phone />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Call</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-full"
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
        {character.custom ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 rounded-full"
                aria-label="Delete character"
                onClick={() => {
                  abortRef.current?.abort();
                  removeCustom(character.id);
                  clearThread(character.id, character.greeting);
                  void navigate({ to: "/" });
                }}
              >
                <Trash2 />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete</TooltipContent>
          </Tooltip>
        ) : null}
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col px-3 pb-3 pt-3">
        <div className="chat-frame flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl">
          <div className="flex flex-1 flex-col justify-end overflow-y-auto px-3 pt-4">
            <div className="flex flex-col justify-end gap-3 pb-3">
              {!hydrated ? (
                <div className="space-y-3" aria-hidden="true">
                  <div className="h-12 w-3/4 rounded-2xl bg-secondary/80" />
                </div>
              ) : (
                messages.map((m) => (
                  <MessageBubble
                    key={m.id}
                    message={m}
                    pending={pending && m.role === "assistant" && !m.content && !m.imageUrl}
                  />
                ))
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          {showStarters ? (
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-3 pb-3">
              {character.starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="shrink-0 rounded-full bg-secondary/90 px-3 py-2 text-left text-sm text-foreground shadow-[var(--shadow-border)]"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="composer-pad px-2 pb-2 pt-1">
            <div className="flex items-end gap-1.5 rounded-full bg-card py-1 pr-1 pl-1 shadow-[var(--shadow-border)]">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0 rounded-full"
                    disabled={pending || pictureCount >= MAX_PICTURES}
                    onClick={() => void requestPicture()}
                    aria-label="Ask for a picture"
                  >
                    <ImageIcon />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Ask for a picture</TooltipContent>
              </Tooltip>
              <Textarea
                ref={areaRef}
                value={draft}
                maxLength={MAX_INPUT}
                rows={1}
                placeholder={`Message ${firstName}`}
                onChange={(e) => {
                  setDraft(e.target.value);
                  resize(e.currentTarget);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onKeyDown={onKeyDown}
                disabled={pending}
                className="max-h-40 min-h-11 rounded-none border-0 bg-transparent px-1 py-2.5 shadow-none focus-visible:ring-0"
                aria-label="Message"
              />
              <Button
                type="submit"
                size="icon"
                className="shrink-0 rounded-full"
                disabled={pending || draft.trim().length === 0}
                aria-label="Send"
              >
                <ArrowUp />
              </Button>
            </div>
          </form>
        </div>
      </div>

      {calling ? (
        <VoiceCall
          character={character}
          bondLevel={bond.level}
          onClose={() => {
            setCalling(false);
            setSpeaking(false);
          }}
          onSpeaking={setSpeaking}
        />
      ) : null}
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
  const imageUrl = !pending ? message.imageUrl : undefined;

  if (imageUrl) {
    return (
      <figure className="w-52 overflow-hidden rounded-lg bg-card shadow-[var(--shadow-border)] sm:w-64">
        <img
          src={imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="aspect-portrait w-full object-cover object-top"
        />
        {message.content ? (
          <figcaption className="px-3 py-2 text-sm leading-relaxed text-pretty">
            {message.content}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-xs text-pretty text-sm leading-relaxed sm:max-w-sm sm:text-base",
          isUser
            ? "rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-primary-foreground"
            : "rounded-2xl rounded-bl-md bg-card/80 px-3.5 py-2 text-foreground shadow-[var(--shadow-border)] backdrop-blur-sm",
        )}
      >
        {pending ? (
          <span className="typing-dots text-muted" aria-label="Writing">
            <span />
            <span />
            <span />
          </span>
        ) : message.content ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : null}
      </div>
    </div>
  );
}
