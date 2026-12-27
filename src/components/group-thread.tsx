import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUp, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LivePortrait } from "@/components/live-portrait";
import { AppTabs } from "@/components/app-tabs";
import { StoryExportSheet } from "@/components/story-export";
import type { Character } from "@/lib/characters";
import { chatPayload } from "@/lib/chat-request";
import { useChatStore, type ChatMessage } from "@/lib/chat-store";
import { groupKey, groupScene, localGroupReply } from "@/lib/group";
import { storyMemoryFor, storyNotesFor } from "@/lib/story-memory";
import { spokenLine, threadAllowsName } from "@/lib/name-hold";
import { usePrefsStore } from "@/lib/prefs-store";
import { cn } from "@/lib/utils";

const EMPTY: ChatMessage[] = [];

function newId() {
  return crypto.randomUUID();
}

function pickSpeakers(members: Character[], text: string, turn: number) {
  const mentioned = members.filter((m) =>
    text.toLowerCase().includes((m.name.split(" ")[0] ?? "").toLowerCase()),
  );
  if (mentioned.length > 0) return mentioned.slice(0, 2);
  const first = members[turn % members.length];
  const second = members[(turn + 1) % members.length];
  return [first, second].filter((m, i, all): m is Character => Boolean(m) && all.findIndex((x) => x?.id === m.id) === i);
}

export function GroupThread({ members }: { members: Character[] }) {
  const key = `g:${groupKey(members.map((m) => m.id))}`;
  const hydrated = useChatStore((s) => s.hydrated);
  const thread = useChatStore((s) => s.threads[key]);
  const ensureThread = useChatStore((s) => s.ensureThread);
  const append = useChatStore((s) => s.append);
  const setAssistantContent = useChatStore((s) => s.setAssistantContent);
  const modelId = usePrefsStore((s) => s.modelId);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const sendingRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const turnRef = useRef(0);
  const messages = thread ?? EMPTY;
  const names = members.map((m) => m.name.split(" ")[0]).join(", ");

  useEffect(() => {
    if (!hydrated || members.length < 2) return;
    const lead = members[0]!;
    ensureThread(key, `${names} are already in the room. Nobody is performing. Talk.`);
    void lead;
  }, [hydrated, key, members, names, ensureThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  async function speakAs(speaker: Character, last: string) {
    const assistantId = newId();
    append(key, { id: assistantId, role: "assistant", content: "", speakerId: speaker.id });
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          chatPayload(speaker, useChatStore.getState().threads[key], {
            bondLevel: 4,
            model: modelId,
            memory: storyMemoryFor(speaker.id),
            scene: groupScene(members, speaker),
          }),
        ),
      });
      if (!res.ok || !res.body) throw new Error("quiet");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setAssistantContent(key, assistantId, spokenLine(acc, speaker.name, threadAllowsName(useChatStore.getState().threads[key] ?? []), true));
      }
      acc = (acc + decoder.decode()).trim();
      if (!acc) throw new Error("empty");
      setAssistantContent(key, assistantId, spokenLine(acc, speaker.name, threadAllowsName(useChatStore.getState().threads[key] ?? []), false));
    } catch {
      setAssistantContent(key, assistantId, localGroupReply(speaker, last, members));
    }
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || sendingRef.current) return;
    sendingRef.current = true;
    setDraft("");
    setPending(true);
    append(key, { id: newId(), role: "user", content });
    const speakers = pickSpeakers(members, content, turnRef.current);
    turnRef.current += 1;
    try {
      for (const speaker of speakers) {
        await speakAs(speaker, content);
      }
    } finally {
      sendingRef.current = false;
      setPending(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(draft);
  }

  if (!hydrated) return <div className="min-h-dvh bg-background" />;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background pb-28 text-foreground">
      <div className="pointer-events-none absolute inset-0 grid grid-cols-2 opacity-40">
        {members.slice(0, 4).map((m) => (
          <LivePortrait key={m.id} src={m.portrait} id={`g-${m.id}`} className="size-full object-cover" />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-background/55" />
      <header className="relative z-10 flex items-center gap-2 px-3 pt-3">
        <Button variant="ghost" size="icon" asChild className="rounded-full bg-background/20">
          <Link to="/chats" aria-label="Back to chats">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0">
          <p className="truncate font-medium">{names}</p>
          <p className="text-xs text-muted">Group · {members.length}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="ml-auto rounded-full bg-background/20"
          aria-label="Save story"
          onClick={() => setExportOpen(true)}
        >
          <Download />
        </Button>
      </header>
      <div className="relative z-10 flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {messages.map((message, i) => {
          const speaker = members.find((m) => m.id === message.speakerId);
          const pendingRow = pending && i === messages.length - 1 && !message.content;
          return (
            <div key={message.id} className={cn("flex flex-col gap-1", message.role === "user" ? "items-end" : "items-start")}>
              {speaker ? <p className="px-1 text-[11px] text-muted">{speaker.name.split(" ")[0]}</p> : null}
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-background/55 backdrop-blur-sm",
                )}
              >
                {pendingRow ? (
                  <span className="typing-dots" aria-hidden="true">
                    <span /><span /><span />
                  </span>
                ) : speaker && message.role === "assistant" ? (
                  spokenLine(message.content, speaker.name, threadAllowsName(messages))
                ) : (
                  message.content
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={onSubmit} className="relative z-10 mx-3 mb-16 rounded-2xl bg-background/70 p-2 backdrop-blur-md">
        <div className="flex items-end gap-2">
          <Textarea
            value={draft}
            rows={1}
            maxLength={800}
            placeholder={`Message ${names}`}
            onChange={(e) => setDraft(e.target.value)}
            className="min-h-11 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0"
            aria-label="Group message"
          />
          <Button type="submit" size="icon" className="rounded-full" disabled={pending || !draft.trim()} aria-label="Send">
            <ArrowUp />
          </Button>
        </div>
      </form>
      {exportOpen ? (
        <StoryExportSheet
          title={`Group story: ${names}`}
          subtitle={`Group chat · ${members.length} characters`}
          messages={messages}
          speakerName={(m) => members.find((c) => c.id === m.speakerId)?.name ?? members[0]?.name ?? "Character"}
          notes={members.flatMap((c) => storyNotesFor(c.id).map((n) => `${c.name.split(" ")[0]}: ${n}`))}
          onClose={() => setExportOpen(false)}
        />
      ) : null}
      <AppTabs />
    </div>
  );
}
