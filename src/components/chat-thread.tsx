import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowUp, ChevronLeft, ChevronRight, Clapperboard, Copy, Download, Film, Heart, ImageIcon, Info, Mic, MoreHorizontal, Music, PenLine, Phone, RefreshCw, RotateCcw, Shirt, Share2, Smartphone, Sparkles, Trash2, Undo2, Video, Volume2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LivePortrait } from "@/components/live-portrait";
import { MusicToggle } from "@/components/night-audio";
import { ModelScreen } from "@/components/model-picker";
import { CharacterProfile } from "@/components/character-profile";
import { ClipPlayer } from "@/components/clip-player";
import { ClosetPanel } from "@/components/closet-panel";
import { MiniTheater } from "@/components/mini-theater";
import { MoviePlayer } from "@/components/movie-player";
import { SongStage } from "@/components/song-stage";
import { SoulCards } from "@/components/soul-cards";
import { StoryExportSheet } from "@/components/story-export";
import { TheirPhone } from "@/components/their-phone";
import { TipSheet } from "@/components/tip-sheet";
import { VideoCall } from "@/components/video-call";
import { VoiceCall } from "@/components/voice-call";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { bondProgress, xpForMessage } from "@/lib/bond";
import { useBondStore } from "@/lib/bond-store";
import type { Character } from "@/lib/characters";
import { useChatStore, type ChatMedia, type ChatMessage } from "@/lib/chat-store";
import { playTts } from "@/lib/call-audio";
import { useClosetStore } from "@/lib/closet-store";
import { useCustomStore } from "@/lib/custom-store";
import { useFavStore } from "@/lib/fav-store";
import { useMemoryStore } from "@/lib/memory-store";
import { moodFromText } from "@/lib/mood";
import { personaOf } from "@/lib/persona";
import { publishSharedCharacter, shareLinkFor } from "@/lib/share-client";
import { chatPayload } from "@/lib/chat-request";
import { getChatModel } from "@/lib/models";
import { openingLine, spokenLine, threadAllowsName } from "@/lib/name-hold";
import { usePrefsStore } from "@/lib/prefs-store";
import { listenOnce } from "@/lib/listen";
import { neighborsOf } from "@/lib/roster";
import { GIFTS, LOOKS } from "@/lib/scenes";
import { useSoulStore } from "@/lib/soul-store";
import { storyMemoryFor, storyNotesFor } from "@/lib/story-memory";
import { makeClip, makeMovie, makeSong, wantsClip, wantsMovie, wantsSong, type ClipScript, type MovieScript, type SongScript } from "@/lib/studio";
import { suggestReplies } from "@/lib/their-phone";
import { ttsVoiceFor } from "@/lib/voice";
import { useWalletStore } from "@/lib/wallet-store";
import { cn } from "@/lib/utils";

const MAX_INPUT = 1200;
const MAX_PICTURES = 6;
const EMPTY_NOTES: string[] = [];
const EMPTY_THREAD: ChatMessage[] = [];

function newId() {
  return crypto.randomUUID();
}

function wantsPicture(text: string) {
  return /\b(pics?|pictures?|photos?|selfies?|images?)\b/i.test(text);
}

async function requestCamera() {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false,
    });
  } catch {
    return null;
  }
}

export function ChatThread({
  character,
  startTheater = false,
}: {
  character: Character;
  startTheater?: boolean;
}) {
  const navigate = useNavigate();
  const hydrated = useChatStore((s) => s.hydrated);
  const thread = useChatStore((s) => s.threads[character.id]);
  const ensureThread = useChatStore((s) => s.ensureThread);
  const append = useChatStore((s) => s.append);
  const setAssistantContent = useChatStore((s) => s.setAssistantContent);
  const setAssistantImage = useChatStore((s) => s.setAssistantImage);
  const clearThread = useChatStore((s) => s.clearThread);
  const cutAt = useChatStore((s) => s.cutAt);
  const removeCustom = useCustomStore((s) => s.remove);
  const custom = useCustomStore((s) => s.characters);
  const { prev, next } = neighborsOf(character.id, custom);
  const xp = useBondStore((s) => s.xp[character.id] ?? 0);
  const addXp = useBondStore((s) => s.addXp);
  const bond = bondProgress(xp);
  const modelId = usePrefsStore((s) => s.modelId);
  const setModelId = usePrefsStore((s) => s.setModelId);
  const tone = usePrefsStore((s) => s.tone);
  const setTone = usePrefsStore((s) => s.setTone);
  const saved = useFavStore((s) => s.ids.includes(character.id));
  const toggleFav = useFavStore((s) => s.toggle);
  const remember = useMemoryStore((s) => s.remember);
  const memory = useMemoryStore((s) => s.notes[character.id] ?? EMPTY_NOTES);
  const summary = useMemoryStore((s) => s.summaries?.[character.id] ?? "");
  const fromMessage = useSoulStore((s) => s.fromMessage);
  const earn = useWalletStore((s) => s.earn);
  const equippedId = useClosetStore((s) => s.equipped[character.id]);
  const closetLooks = useClosetStore((s) => s.custom[character.id]);
  const portrait =
    closetLooks?.find((look) => look.id === equippedId)?.url || character.portrait;

  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [focused, setFocused] = useState(false);
  const [callMode, setCallMode] = useState<"voice" | "video" | null>(null);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [theaterOpen, setTheaterOpen] = useState(startTheater);
  const [soulOpen, setSoulOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [closetOpen, setClosetOpen] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const [clip, setClip] = useState<ClipScript | null>(null);
  const [movie, setMovie] = useState<MovieScript | null>(null);
  const [song, setSong] = useState<SongScript | null>(null);
  const [modelsOpen, setModelsOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [holdingMic, setHoldingMic] = useState(false);
  const listenRef = useRef<{ stop: () => void; done: Promise<string> } | null>(null);
  const holdingMicRef = useRef(false);
  const sendingRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  videoStreamRef.current = videoStream;

  const messages = thread ?? EMPTY_THREAD;
  const pictureCount = messages.filter((m) => m.imageUrl).length;
  const firstName = character.name.split(" ")[0] ?? character.name;
  const extra = character.custom
    ? { persona: personaOf(character), portrait: character.portrait }
    : {};
  const mood = useMemo(
    () => moodFromText(draft, { focused, speaking }),
    [draft, focused, speaking],
  );
  const theirMood = ({
    listen: "with you",
    curious: "curious",
    warm: "warm",
    tense: "sharp",
    down: "quiet",
    sharp: "fired up",
    idle: "",
  } as const)[moodFromText([...messages].reverse().find((m) => m.role === "assistant" && m.content)?.content ?? "")];
  const visible = messages.slice(-8);
  const hasTalked = messages.some((m) => m.role === "user");
  const [openChat, setOpenChat] = useState(hasTalked || startTheater);

  useEffect(() => {
    if (!hydrated) return;
    ensureThread(character.id, openingLine(character));
  }, [hydrated, character.id, character.greeting, ensureThread]);

  useEffect(() => {
    if (hasTalked || startTheater) setOpenChat(true);
  }, [hasTalked, startTheater]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: pending ? "auto" : "smooth", block: "end" });
  }, [messages, pending]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      videoStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [character.id]);

  function dropMedia(userText: string, media: ChatMedia) {
    const userMsg: ChatMessage = { id: newId(), role: "user", content: userText };
    append(character.id, userMsg);
    addXp(character.id, xpForMessage(userText, "picture"));
    remember(character.id, userText);
    fromMessage(character.id, userText);
    earn(2);
    append(character.id, {
      id: newId(),
      role: "assistant",
      content: media.title,
      media,
    });
    setOpenChat(true);
    if (media.kind === "clip") setClip({ title: media.title, lines: media.lines ?? [] });
    if (media.kind === "movie") setMovie({ title: media.title, scenes: media.scenes ?? [] });
    if (media.kind === "song") setSong({ title: media.title, mood: media.mood ?? "night" });
  }

  async function send(text: string, opts?: { scene?: string; voiceNote?: boolean; gift?: boolean }) {
    const content = text.trim();
    if (!content || sendingRef.current) return false;
    if (content.length > MAX_INPUT) {
      toast.error("That's a little long. Shorten it and try again.");
      return false;
    }
    if (wantsPicture(content) && !opts?.scene) {
      await requestPicture(content);
      return true;
    }
    if (wantsClip(content) && !opts?.scene) {
      dropMedia(content, { kind: "clip", ...makeClip(character, content) });
      return true;
    }
    if (wantsMovie(content) && !opts?.scene) {
      const script = makeMovie(character);
      dropMedia(content, { kind: "movie", title: script.title, scenes: script.scenes });
      return true;
    }
    if (wantsSong(content) && !opts?.scene) {
      const script = makeSong(character);
      dropMedia(content, { kind: "song", title: script.title, mood: script.mood });
      return true;
    }

    setDraft("");
    if (areaRef.current) areaRef.current.style.height = "auto";
    sendingRef.current = true;

    const userMsg: ChatMessage = {
      id: newId(),
      role: "user",
      content,
      voice: opts?.voiceNote,
    };
    append(character.id, userMsg);
    addXp(character.id, xpForMessage(content, opts?.gift ? "gift" : opts?.voiceNote ? "voice" : "chat"));
    remember(character.id, content);
    fromMessage(character.id, content);
    earn(2);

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
        body: JSON.stringify(
          chatPayload(character, useChatStore.getState().threads[character.id], {
            bondLevel: bond.level,
            model: modelId,
            memory: storyMemoryFor(character.id),
            scene: opts?.scene,
            voice: opts?.voiceNote,
            tone,
          }),
        ),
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
        setAssistantContent(
          character.id,
          assistantId,
          spokenLine(acc, character.name, threadAllowsName(useChatStore.getState().threads[character.id] ?? []), true),
        );
      }
      acc += decoder.decode();
      if (!acc.trim()) {
        throw new Error("They didn't catch that. Try once more.");
      }
      setAssistantContent(
        character.id,
        assistantId,
        spokenLine(acc.trim(), character.name, threadAllowsName(useChatStore.getState().threads[character.id] ?? []), false),
      );
      return true;
    } catch (err) {
      if (controller.signal.aborted) return false;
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
      if (!opts?.scene && !opts?.gift && !opts?.voiceNote) setDraft(content);
      return false;
    } finally {
      sendingRef.current = false;
      setPending(false);
      abortRef.current = null;
      if (!opts?.scene && !theaterOpen) areaRef.current?.focus();
    }
  }

  async function fillReply(
    assistantId: string,
    thread: ChatMessage[],
    extra: { reroll?: string; cont?: boolean },
  ) {
    if (sendingRef.current) return false;
    sendingRef.current = true;
    setPending(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(
          chatPayload(character, thread, {
            bondLevel: bond.level,
            model: modelId,
            memory: storyMemoryFor(character.id),
            tone,
            reroll: extra.reroll,
            cont: extra.cont,
          }),
        ),
      });
      if (!res.ok || !res.body) throw new Error("The line went quiet. Try again in a moment.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setAssistantContent(
          character.id,
          assistantId,
          spokenLine(acc, character.name, threadAllowsName(thread), true),
        );
      }
      if (!acc.trim()) throw new Error("They didn't catch that. Try once more.");
      setAssistantContent(
        character.id,
        assistantId,
        spokenLine(acc.trim(), character.name, threadAllowsName(thread), false),
      );
      return true;
    } catch (err) {
      if (controller.signal.aborted) return false;
      toast.error(err instanceof Error ? err.message : "The line went quiet. Try again in a moment.");
      return false;
    } finally {
      sendingRef.current = false;
      setPending(false);
      abortRef.current = null;
    }
  }

  async function rerollLast() {
    const thread = useChatStore.getState().threads[character.id] ?? [];
    const last = thread.at(-1);
    if (!last || last.role !== "assistant" || last.id === "greeting" || !last.content || pending) return;
    const prior = last.content;
    setAssistantContent(character.id, last.id, "");
    const ok = await fillReply(last.id, thread, { reroll: prior });
    if (!ok) setAssistantContent(character.id, last.id, prior);
  }

  async function continueLast() {
    const thread = useChatStore.getState().threads[character.id] ?? [];
    const last = thread.at(-1);
    if (!last || last.role !== "assistant" || last.id === "greeting" || pending) return;
    const assistantId = newId();
    append(character.id, { id: assistantId, role: "assistant", content: "" });
    const ok = await fillReply(assistantId, thread, { cont: true });
    if (!ok) cutAt(character.id, assistantId);
  }

  function rewindLast() {
    const thread = useChatStore.getState().threads[character.id] ?? [];
    const user = [...thread].reverse().find((m) => m.role === "user");
    if (!user || pending) return;
    setDraft(user.content);
    cutAt(character.id, user.id);
  }

  async function shareCharacter() {
    if (sharing) return;
    setSharing(true);
    try {
      const id = await publishSharedCharacter(character);
      const url = shareLinkFor(id);
      let copied = false;
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {
        copied = false;
      }
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title: `${character.name} on Lantern Yoru`, url });
        } catch {
          /* dismissed */
        }
      }
      toast.success(copied ? "Share link copied" : "Share link ready", { description: url });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't make a share link.");
    } finally {
      setSharing(false);
    }
  }

  async function copyLine(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy that.");
    }
  }

  async function requestPicture(userText?: string, hint?: string) {
    if (sendingRef.current) return;
    if (pictureCount >= MAX_PICTURES) {
      toast.error("That's all the pictures for this thread.");
      return;
    }

    const content = userText?.trim() || "Send me a picture of where you are.";
    setDraft("");
    if (areaRef.current) areaRef.current.style.height = "auto";
    sendingRef.current = true;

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
        body: JSON.stringify({ characterId: character.id, hint, ...extra }),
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
      sendingRef.current = false;
      setPending(false);
      abortRef.current = null;
    }
  }

  async function holdMicStart() {
    if (pending || holdingMicRef.current) return;
    holdingMicRef.current = true;
    setHoldingMic(true);
    listenRef.current = listenOnce();
  }

  async function holdMicEnd() {
    if (!holdingMicRef.current) return;
    holdingMicRef.current = false;
    setHoldingMic(false);
    const heard = listenRef.current;
    listenRef.current = null;
    heard?.stop();
    const text = ((await heard?.done) ?? "").trim();
    if (text) void send(text, { voiceNote: true });
    else toast.error("I didn't catch that. Hold the mic and talk.");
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

  function startOver() {
    abortRef.current?.abort();
    sendingRef.current = false;
    clearThread(character.id, openingLine(character));
    setDraft("");
    setPending(false);
  }

  const showStarters =
    hydrated &&
    messages.length <= 1 &&
    !pending &&
    messages.every((m) => m.role === "assistant");
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.content);
  const contextChips = showStarters
    ? character.starters
    : !pending && lastAssistant && openChat
      ? suggestReplies(character, lastAssistant.content)
      : [];
  const canContinue = Boolean(lastAssistant && lastAssistant.id !== "greeting" && lastAssistant.id === messages.at(-1)?.id);
  const quickChips = pending ? [] : ["*smiles*", "Tell me more", "Continue"];
  const chips = [...contextChips, ...quickChips.filter((q) => !contextChips.includes(q))];

  async function startVideo() {
    const stream = await requestCamera();
    setVideoStream(stream);
    setCallMode("video");
    setOpenChat(true);
  }

  if (!hydrated) {
    return <div className="min-h-dvh bg-background" />;
  }

  if (!openChat && !hasTalked && !theaterOpen && !callMode) {
    return (
      <>
        <CharacterProfile
          character={character}
          portrait={portrait}
          saved={saved}
          onTalk={() => setOpenChat(true)}
          onTheater={() => {
            setOpenChat(true);
            setTheaterOpen(true);
          }}
          onVoice={() => {
            setOpenChat(true);
            setCallMode("voice");
          }}
          onVideo={() => void startVideo()}
          onToggleSave={() => toggleFav(character.id)}
          onSoul={() => setSoulOpen(true)}
          onCloset={() => setClosetOpen(true)}
          onMovie={() => {
            setOpenChat(true);
            dropMedia("Play me your movie.", { kind: "movie", ...makeMovie(character) });
          }}
          onClip={() => {
            setOpenChat(true);
            dropMedia("Send a clip.", { kind: "clip", ...makeClip(character) });
          }}
        />
        {soulOpen ? <SoulCards character={character} onClose={() => setSoulOpen(false)} /> : null}
        {closetOpen ? (
          <ClosetPanel character={character} portrait={portrait} onClose={() => setClosetOpen(false)} />
        ) : null}
      </>
    );
  }

  return (
    <div className="chat-root relative min-h-dvh overflow-x-hidden text-foreground">
      <div className="chat-backdrop pointer-events-none fixed inset-0 hidden md:block" aria-hidden="true">
        <img src={portrait} alt="" decoding="async" />
      </div>
      <div className="chat-stage relative mx-auto flex h-dvh w-full max-w-[520px] flex-col overflow-hidden">
      <LivePortrait
        src={portrait}
        id={character.id}
        mood={mood}
        live
        priority
        className="chat-portrait pointer-events-none absolute inset-0 size-full object-cover"
      />
      <div className={cn("chat-veil pointer-events-none absolute inset-0", `veil-${mood}`)} aria-hidden="true" />

      <header className="chat-header relative z-20 flex items-center gap-1.5 px-3 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Button variant="ghost" size="icon" asChild className="chat-icon-btn shrink-0 rounded-full">
          <Link to="/" aria-label="Back to roster">
            <ArrowLeft />
          </Link>
        </Button>
        <button
          type="button"
          aria-label={`About ${firstName}`}
          onClick={() => setMemoryOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full py-0.5 pr-2 text-left"
        >
          <img
            src={portrait}
            alt=""
            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-white/35"
            style={{ objectPosition: "center 16%" }}
          />
          <span className="min-w-0">
            <span className="chat-line block truncate text-base font-semibold leading-tight text-white">{firstName}</span>
            <span className="chat-line block truncate text-xs leading-tight text-white/70">
              Lv. {bond.level} {bond.title}
              {theirMood ? `  · ${theirMood}` : ""}
            </span>
            <span className="bond-track mt-1 block w-24" aria-hidden="true">
              <span style={{ width: `${Math.round(bond.ratio * 100)}%` }} />
            </span>
          </span>
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="chat-icon-btn shrink-0 rounded-full"
          aria-label="Voice call"
          disabled={pending}
          onClick={() => setCallMode("voice")}
        >
          <Phone />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="chat-icon-btn shrink-0 rounded-full"
          aria-label="Start a new chat"
          disabled={pending}
          onClick={startOver}
        >
          <RotateCcw />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="chat-icon-btn hidden shrink-0 rounded-full sm:inline-flex"
          aria-label={`About ${firstName}`}
          onClick={() => setMemoryOpen(true)}
        >
          <Info />
        </Button>
        {character.custom ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="chat-icon-btn shrink-0 rounded-full"
            aria-label="Share character link"
            disabled={sharing}
            onClick={() => void shareCharacter()}
          >
            <Share2 />
          </Button>
        ) : null}
        <div className="relative">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="chat-icon-btn shrink-0 rounded-full"
            aria-label="More"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <MoreHorizontal />
          </Button>
          {menuOpen ? (
            <div className="absolute top-full right-0 z-30 mt-2 max-h-[70dvh] w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto rounded-lg bg-card py-1 shadow-[var(--shadow-border)]">
              <button
                type="button"
                aria-pressed={saved}
                onClick={() => {
                  toggleFav(character.id);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Heart className={cn("size-4", saved && "fill-current")} />
                {saved ? "Unsave" : "Save"}
              </button>
              {prev ? (
                <Link
                  to="/c/$id"
                  params={{ id: prev.id }}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
                >
                  <ChevronLeft className="size-4" />
                  Previous character
                </Link>
              ) : null}
              {next ? (
                <Link
                  to="/c/$id"
                  params={{ id: next.id }}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
                >
                  <ChevronRight className="size-4" />
                  Next character
                </Link>
              ) : null}
              <p className="px-3 pt-2 pb-1 text-xs text-muted">Chat model</p>
              <button
                type="button"
                onClick={() => {
                  setModelsOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-14 w-full items-center gap-3 px-3 text-left hover:bg-secondary"
              >
                <img src={getChatModel(modelId).image} alt="" className="size-10 rounded-lg object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{getChatModel(modelId).label}</span>
                  <span className="block text-xs text-muted">{getChatModel(modelId).hint}</span>
                </span>
              </button>
              <div className="flex items-center justify-between px-2">
                <span className="px-1 text-sm">Music</span>
                <MusicToggle />
              </div>
              <button
                type="button"
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
                aria-label="Video call"
                disabled={pending}
                onClick={() => {
                  setMenuOpen(false);
                  void (async () => {
                    const stream = await requestCamera();
                    setVideoStream(stream);
                    setCallMode("video");
                  })();
                }}
              >
                <Video className="size-4" />
                Video call
              </button>
              <button
                type="button"
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary sm:hidden"
                aria-label="Voice call"
                disabled={pending}
                onClick={() => {
                  setMenuOpen(false);
                  setCallMode("voice");
                }}
              >
                <Phone className="size-4" />
                Voice call
              </button>
              <button
                type="button"
                onClick={() => {
                  setTheaterOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Sparkles className="size-4" />
                Mini-Theater
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhoneOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Smartphone className="size-4" />
                Their phone
              </button>
              <button
                type="button"
                onClick={() => {
                  setMemoryOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <PenLine className="size-4" />
                Memory
              </button>
              <button
                type="button"
                onClick={() => {
                  setSoulOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Sparkles className="size-4" />
                Soul Cards
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Download className="size-4" />
                Save story
              </button>
              <button
                type="button"
                onClick={() => {
                  setClosetOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Shirt className="size-4" />
                Closet
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  dropMedia("Send a clip.", { kind: "clip", ...makeClip(character) });
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Clapperboard className="size-4" />
                Clip
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  dropMedia("Play me your movie.", { kind: "movie", ...makeMovie(character) });
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Film className="size-4" />
                Movie
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  dropMedia("Play me a song.", { kind: "song", ...makeSong(character) });
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Music className="size-4" />
                Their song
              </button>
              <button
                type="button"
                onClick={() => {
                  setTipOpen(true);
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <Wallet className="size-4" />
                Tip
              </button>
              <p className="px-3 pt-2 pb-1 text-xs text-muted">Look</p>
              <div className="flex flex-wrap gap-1 px-3 pb-2">
                {LOOKS.map((look) => (
                  <button
                    key={look.id}
                    type="button"
                    disabled={pending || pictureCount >= MAX_PICTURES}
                    onClick={() => {
                      setMenuOpen(false);
                      void requestPicture(`Show me you in ${look.label.toLowerCase()} light.`, look.hint);
                    }}
                    className="h-8 shrink-0 rounded-full bg-secondary px-3 text-xs font-medium disabled:opacity-40"
                  >
                    {look.label}
                  </button>
                ))}
              </div>
              <p className="px-3 pt-1 pb-1 text-xs text-muted">Gift</p>
              <div className="flex flex-wrap gap-1 px-3 pb-2">
                {GIFTS.map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setMenuOpen(false);
                      void send(gift.line, { gift: true });
                    }}
                    className="h-8 shrink-0 rounded-full bg-secondary px-3 text-xs font-medium disabled:opacity-40"
                  >
                    {gift.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  startOver();
                  setMenuOpen(false);
                }}
                className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary"
              >
                <RotateCcw className="size-4" />
                Start over
              </button>
              {character.custom ? (
                <button
                  type="button"
                  disabled={sharing}
                  onClick={() => {
                    void shareCharacter();
                  }}
                  className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-secondary disabled:opacity-40"
                >
                  <Share2 className="size-4" />
                  {sharing ? "Making link…" : "Share character link"}
                </button>
              ) : null}
              {character.custom ? (
                <button
                  type="button"
                  onClick={() => {
                    abortRef.current?.abort();
                    removeCustom(character.id);
                    clearThread(character.id, openingLine(character));
                    void navigate({ to: "/" });
                  }}
                  className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm text-destructive hover:bg-secondary"
                >
                  <Trash2 className="size-4" />
                  Delete
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col justify-end px-3 pb-2">
        <div className="flex min-h-0 flex-col justify-end overflow-hidden">
          <div className="chat-scroll no-scrollbar flex max-h-[56dvh] min-h-0 flex-col overflow-y-auto pt-12">
            <div className="mt-auto flex flex-col gap-2.5 pb-3">
              {!hydrated ? (
                <div className="space-y-3" aria-hidden="true">
                  <div className="h-10 w-2/3 rounded-2xl bg-background/30" />
                </div>
              ) : (
                visible.map((m) => (
                  <MessageBubble
                    key={m.id}
                    message={
                      m.role === "assistant"
                        ? {
                            ...m,
                            content: spokenLine(
                              m.content,
                              character.name,
                              threadAllowsName(messages),
                              pending && m.id === messages.at(-1)?.id,
                            ),
                          }
                        : m
                    }
                    pending={pending && m.role === "assistant" && !m.content && !m.imageUrl}
                    voiceId={ttsVoiceFor(character)}
                    spoken={Boolean(m.voice)}
                    onSpeaking={setSpeaking}
                    onPlayMedia={(media) => {
                      if (media.kind === "clip") setClip({ title: media.title, lines: media.lines ?? [] });
                      if (media.kind === "movie") setMovie({ title: media.title, scenes: media.scenes ?? [] });
                      if (media.kind === "song") setSong({ title: media.title, mood: media.mood ?? "night" });
                    }}
                    actions={
                      m.role === "assistant" && m.id === messages.at(-1)?.id && m.id !== "greeting" && m.content && !pending
                        ? {
                            onReroll: () => void rerollLast(),
                            onContinue: () => void continueLast(),
                            onRewind: rewindLast,
                            onCopy: () => void copyLine(m.content),
                          }
                        : m.role === "user" && m.id === [...messages].reverse().find((row) => row.role === "user")?.id && !pending
                          ? { onEdit: rewindLast }
                          : undefined
                    }
                  />
                ))
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          {chips.length > 0 ? (
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
              {chips.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => (s === "Continue" && canContinue ? void continueLast() : void send(s))}
                  className="chat-chip shrink-0 rounded-full px-3 py-2 text-left text-sm"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : null}

          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {(["casual", "dramatic", "playful", "deep"] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={tone === id}
                onClick={() => setTone(id)}
                className={cn(
                  "h-8 shrink-0 rounded-full px-3 text-xs font-medium capitalize",
                  tone === id ? "chat-chip-on" : "chat-chip",
                )}
              >
                {id}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="composer-pad pt-1">
            <div className="chat-composer flex items-end gap-1.5 rounded-full py-1 pr-1 pl-1">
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
                className="max-h-40 min-h-11 min-w-0 flex-1 rounded-none border-0 bg-transparent px-1 py-2.5 shadow-none focus-visible:ring-0"
                aria-label="Message"
              />
              <Button
                type="submit"
                size="icon"
                className="talk-cta shrink-0 rounded-full hover:opacity-90"
                disabled={pending || draft.trim().length === 0}
                aria-label="Send"
              >
                <ArrowUp />
              </Button>
              <button
                type="button"
                disabled={pending}
                aria-label="Hold to send a voice note"
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    /* ignore */
                  }
                  void holdMicStart();
                }}
                onPointerUp={() => void holdMicEnd()}
                onPointerCancel={() => void holdMicEnd()}
                className={cn(
                  "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground touch-none disabled:opacity-40",
                  holdingMic && "bg-primary text-primary-foreground",
                )}
              >
                <Mic className="size-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
      </div>

      {memoryOpen ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 p-3 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-card p-4 text-foreground">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl">{firstName}</h2>
              <button type="button" className="text-sm text-muted" onClick={() => setMemoryOpen(false)}>
                Close
              </button>
            </div>
            <p className="mt-1 text-sm text-muted">{character.role} · {character.setting}</p>
            <p className="mt-3 text-sm text-pretty">{character.bio}</p>
            <p className="mt-4 text-xs font-medium tracking-wide text-lilac">They remember</p>
            {summary ? <p className="mt-2 text-sm text-pretty">{summary}</p> : <p className="mt-2 text-sm text-muted">Nothing yet. Tell them something about you.</p>}
          </div>
        </div>
      ) : null}
      {callMode === "voice" ? (
        <VoiceCall
          character={character}
          bondLevel={bond.level}
          modelId={modelId}
          onClose={() => {
            setCallMode(null);
            setSpeaking(false);
          }}
          onSpeaking={setSpeaking}
        />
      ) : null}
      {callMode === "video" ? (
        <VideoCall
          character={character}
          bondLevel={bond.level}
          modelId={modelId}
          initialStream={videoStream}
          onClose={() => {
            videoStream?.getTracks().forEach((t) => t.stop());
            setVideoStream(null);
            setCallMode(null);
            setSpeaking(false);
          }}
          onSpeaking={setSpeaking}
        />
      ) : null}
      {modelsOpen ? (
        <ModelScreen
          value={modelId}
          onChange={setModelId}
          onClose={() => setModelsOpen(false)}
        />
      ) : null}
      {phoneOpen ? <TheirPhone character={character} onClose={() => setPhoneOpen(false)} /> : null}
      {soulOpen ? <SoulCards character={character} onClose={() => setSoulOpen(false)} /> : null}
      {exportOpen ? (
        <StoryExportSheet
          title={`Story with ${character.name}`}
          subtitle={`${character.role} · ${character.setting}`}
          messages={thread ?? EMPTY_THREAD}
          speakerName={() => character.name}
          notes={storyNotesFor(character.id)}
          onClose={() => setExportOpen(false)}
        />
      ) : null}
      {closetOpen ? (
        <ClosetPanel character={character} portrait={portrait} onClose={() => setClosetOpen(false)} />
      ) : null}
      {tipOpen ? (
        <TipSheet
          character={character}
          onClose={() => setTipOpen(false)}
          onTipped={(label, amount) => {
            void send(`I sent you a ${label} (${amount} gems).`, { gift: true });
          }}
        />
      ) : null}
      {clip ? (
        <ClipPlayer character={character} clip={clip} portrait={portrait} onClose={() => setClip(null)} />
      ) : null}
      {movie ? (
        <MoviePlayer character={character} movie={movie} portrait={portrait} onClose={() => setMovie(null)} />
      ) : null}
      {song ? (
        <SongStage character={character} song={song} portrait={portrait} onClose={() => setSong(null)} />
      ) : null}
      {theaterOpen ? (
        <MiniTheater
          character={character}
          pending={pending}
          lastReply={lastAssistant?.content ?? ""}
          onClose={() => setTheaterOpen(false)}
          onChoice={(text, scene) => send(text, { scene })}
        />
      ) : null}
    </div>
  );
}

function dialogueOnly(text: string) {
  return text.replace(/\*[^*\n]+\*/g, " ").replace(/\s+/g, " ").trim();
}

function RoleplayLine({ text, mine = false }: { text: string; mine?: boolean }) {
  const parts = text.split(/(\*[^*\n]+\*)/g);
  return (
    <p className="min-w-0 flex-1 whitespace-pre-wrap">
      {parts.map((part, index) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <em key={index} className={mine ? "rp-action rp-action-mine" : "rp-action"}>
            {part.slice(1, -1)}
          </em>
        ) : (
          <span key={index} className="rp-speech">{part}</span>
        ),
      )}
    </p>
  );
}

function MessageBubble({
  message,
  pending,
  voiceId,
  spoken,
  onSpeaking,
  onPlayMedia,
  actions,
}: {
  message: ChatMessage;
  pending: boolean;
  voiceId: string;
  spoken?: boolean;
  onSpeaking: (value: boolean) => void;
  onPlayMedia?: (media: ChatMedia) => void;
  actions?: {
    onReroll?: () => void;
    onContinue?: () => void;
    onRewind?: () => void;
    onCopy?: () => void;
    onEdit?: () => void;
  };
}) {
  const isUser = message.role === "user";
  const imageUrl = !pending ? message.imageUrl : undefined;
  const media = message.media;

  async function speak() {
    const controller = new AbortController();
    onSpeaking(true);
    try {
      await playTts(dialogueOnly(message.content) || message.content, voiceId, controller.signal);
    } finally {
      onSpeaking(false);
    }
  }

  if (media && onPlayMedia) {
    return (
      <button
        type="button"
        onClick={() => onPlayMedia(media)}
        className="bubble-char max-w-[85%] rounded-2xl px-3.5 py-3 text-left text-sm text-white"
      >
        <span className="block text-[11px] uppercase tracking-[0.14em] text-muted">{media.kind}</span>
        <span className="mt-1 block font-medium">{media.title}</span>
        <span className="mt-1 block text-xs text-muted">Tap to play</span>
      </button>
    );
  }

  if (imageUrl) {
    return (
      <figure className="bubble-char w-44 overflow-hidden rounded-lg text-white sm:w-56">
        <img
          src={imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="aspect-portrait w-full object-cover"
        />
        {message.content ? (
          <figcaption className="px-2 py-1.5 text-xs text-pretty">{message.content}</figcaption>
        ) : null}
      </figure>
    );
  }

  return (
    <div
      className={cn(
        "max-w-[82%] rounded-[1.15rem] px-3.5 py-2.5 text-[15px] leading-snug text-pretty",
        isUser
          ? "bubble-user ml-auto rounded-br-md text-white"
          : "bubble-char rounded-bl-md text-white",
      )}
    >
      {pending && !message.content ? (
        <span className="typing-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      ) : (
        <div className="flex items-end gap-2">
          <RoleplayLine text={message.content} mine={isUser} />
          {!isUser && message.content ? (
            <button
              type="button"
              aria-label="Play voice"
              onClick={() => void speak()}
              className="shrink-0 text-white/60"
            >
              <Volume2 className="size-4" />
            </button>
          ) : spoken ? (
            <span className="shrink-0 text-white/80">
              <Mic className="size-4" />
            </span>
          ) : null}
        </div>
      )}
      {actions && !pending ? (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {actions.onReroll ? (
            <button type="button" aria-label="New reply" onClick={actions.onReroll} className="inline-flex size-7 items-center justify-center rounded-full text-white/60">
              <RefreshCw className="size-3.5" />
            </button>
          ) : null}
          {actions.onContinue ? (
            <button type="button" aria-label="Continue" onClick={actions.onContinue} className="inline-flex h-7 items-center rounded-full px-2 text-[11px] text-white/60">
              More
            </button>
          ) : null}
          {actions.onCopy ? (
            <button type="button" aria-label="Copy" onClick={actions.onCopy} className="inline-flex size-7 items-center justify-center rounded-full text-white/60">
              <Copy className="size-3.5" />
            </button>
          ) : null}
          {actions.onRewind ? (
            <button type="button" aria-label="Rewind" onClick={actions.onRewind} className="inline-flex size-7 items-center justify-center rounded-full text-white/60">
              <Undo2 className="size-3.5" />
            </button>
          ) : null}
          {actions.onEdit ? (
            <button type="button" aria-label="Edit message" onClick={actions.onEdit} className="inline-flex size-7 items-center justify-center rounded-full text-white/70">
              <PenLine className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
