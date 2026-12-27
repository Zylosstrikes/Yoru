import { useEffect, useRef, useState } from "react";
import { Mic, PhoneOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LivePortrait } from "@/components/live-portrait";
import { playTts, pickRecorderMime, callGreeting } from "@/lib/call-audio";
import type { Character } from "@/lib/characters";
import { useBondStore } from "@/lib/bond-store";
import { xpForMessage } from "@/lib/bond";
import { useChatStore, type ChatMessage } from "@/lib/chat-store";
import { listenOnce } from "@/lib/listen";
import { DEFAULT_MODEL, type ChatModelId } from "@/lib/models";
import { isNightAudioWanted, startNightAudio, stopNightAudio } from "@/lib/night-audio";
import { chatPayload } from "@/lib/chat-request";
import { storyMemoryFor } from "@/lib/story-memory";
import { localReply } from "@/lib/local-reply";
import { openingLine, spokenLine, threadAllowsName } from "@/lib/name-hold";
import { ttsVoiceFor } from "@/lib/voice";
import { cn } from "@/lib/utils";

type Phase = "ringing" | "idle" | "recording" | "thinking" | "speaking";

function newId() {
  return crypto.randomUUID();
}

export function VoiceCall({
  character,
  bondLevel,
  modelId = DEFAULT_MODEL,
  onClose,
  onSpeaking,
}: {
  character: Character;
  bondLevel: number;
  modelId?: ChatModelId;
  onClose: () => void;
  onSpeaking: (value: boolean) => void;
}) {
  const append = useChatStore((s) => s.append);
  const addXp = useBondStore((s) => s.addXp);
  const [phase, setPhase] = useState<Phase>("ringing");
  const [seconds, setSeconds] = useState(0);
  const [caption, setCaption] = useState("Connecting…");
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const holdingRef = useRef(false);
  const listenRef = useRef<{ stop: () => void; done: Promise<string> } | null>(null);
  const speakRef = useRef(onSpeaking);
  speakRef.current = onSpeaking;
  const voiceId = ttsVoiceFor(character);
  const firstName = character.name.split(" ")[0] ?? character.name;
  const mood =
    phase === "speaking" ? "speak" : phase === "recording" ? "listen" : "idle";

  useEffect(() => {
    const resumeMix = isNightAudioWanted();
    stopNightAudio();
    const tick = window.setInterval(() => setSeconds((n) => n + 1), 1000);
    const controller = new AbortController();
    abortRef.current = controller;
    void (async () => {
      const line = callGreeting(openingLine(character));
      try {
        setPhase("speaking");
        speakRef.current(true);
        setCaption(line);
        await playTts(line, voiceId, controller.signal);
      } catch {
        if (!controller.signal.aborted) {
          toast.error("Couldn't get a voice just then.");
        }
      } finally {
        if (!controller.signal.aborted) {
          speakRef.current(false);
          setPhase("idle");
          setCaption("Hold to talk");
        }
      }
    })();
    return () => {
      window.clearInterval(tick);
      controller.abort();
      recRef.current?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      speakRef.current(false);
      if (resumeMix) startNightAudio();
    };
  }, [character.greeting, character.id, voiceId]);

  async function transcribe(blob: Blob) {
    const data = new FormData();
    data.append("file", blob, "talk.webm");
    const res = await fetch("/api/stt", { method: "POST", body: data });
    const body = (await res.json()) as { text?: string; error?: string };
    if (!res.ok || !body.text) throw new Error(body.error ?? "I didn't catch that.");
    return body.text;
  }

  async function replyTo(text: string) {
    const userMsg: ChatMessage = { id: newId(), role: "user", content: text };
    append(character.id, userMsg);
    addXp(character.id, xpForMessage(text, "voice"));

    const assistantId = newId();
    append(character.id, { id: assistantId, role: "assistant", content: "" });

    const controller = new AbortController();
    abortRef.current = controller;
    let spoken = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(
          chatPayload(character, useChatStore.getState().threads[character.id], {
            bondLevel,
            model: modelId,
            voice: true,
            memory: storyMemoryFor(character.id),
          }),
        ),
      });
      if (res.ok && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          useChatStore.getState().setAssistantContent(
            character.id,
            assistantId,
            spokenLine(acc, character.name, threadAllowsName(useChatStore.getState().threads[character.id] ?? []), true),
          );
        }
        acc += decoder.decode();
        spoken = spokenLine(
          acc.trim(),
          character.name,
          threadAllowsName(useChatStore.getState().threads[character.id] ?? []),
        );
      }
    } catch {
      if (controller.signal.aborted) return;
    }
    if (!spoken) spoken = localReply(character, text, true);
    spoken = spokenLine(
      spoken,
      character.name,
      threadAllowsName(useChatStore.getState().threads[character.id] ?? []),
    );
    useChatStore.getState().setAssistantContent(character.id, assistantId, spoken);
    setCaption(spoken);
    setPhase("speaking");
    speakRef.current(true);
    await playTts(spoken, voiceId, controller.signal);
  }

  async function finishRecording() {
    const heard = listenRef.current;
    listenRef.current = null;
    heard?.stop();
    const spoken = (await heard?.done) ?? "";

    const rec = recRef.current;
    let blob: Blob | null = null;
    if (rec) {
      blob = await new Promise<Blob>((resolve) => {
        rec.addEventListener(
          "stop",
          () => resolve(new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" })),
          { once: true },
        );
        if (rec.state !== "inactive") rec.stop();
      });
      recRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    let text = spoken.trim();
    if (!text && blob && blob.size >= 800) {
      try {
        text = await transcribe(blob);
      } catch {
        text = "";
      }
    }
    if (!text) {
      setPhase("idle");
      setCaption("Hold to talk");
      return;
    }
    setPhase("thinking");
    setCaption(text);
    try {
      await replyTo(text);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Voice dropped.");
    } finally {
      speakRef.current(false);
      setPhase("idle");
      setCaption("Hold to talk");
    }
  }

  async function holdStart() {
    if (phase !== "idle" || holdingRef.current) return;
    holdingRef.current = true;
    listenRef.current = listenOnce();
    setPhase("recording");
    setCaption("Listening to you");
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!holdingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const mime = pickRecorderMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      recRef.current = rec;
      rec.start();
    } catch {
      /* browser listen still runs */
    }
  }

  function holdEnd() {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    void finishRecording();
  }

  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const busy = phase === "thinking" || phase === "speaking" || phase === "ringing";

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background/50 text-foreground">
      <LivePortrait
        src={character.portrait}
        id={character.id}
        mood={mood}
        className="pointer-events-none absolute inset-0 size-full object-cover opacity-80"
      />
      <div className="chat-veil pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 py-6">
        <p className="text-center text-xs font-medium tracking-wide text-muted">{clock}</p>
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="call-frame overflow-hidden rounded-xl">
            <LivePortrait
              src={character.portrait}
              id={`${character.id}-frame`}
              mood={mood}
              className="aspect-portrait w-48 object-cover sm:w-56"
            />
          </div>
          <div className="text-center">
            <h2 className="font-display text-3xl leading-none">{firstName}</h2>
            <p className="mt-1 text-sm text-muted">{character.role}</p>
          </div>
          <p className="line-clamp-6 max-w-sm text-center text-sm text-pretty">{caption}</p>
        </div>
        <div className="composer-pad flex items-center justify-center gap-6">
          <button
            type="button"
            disabled={busy}
            aria-label="Hold to talk"
            onPointerDown={(e) => {
              e.preventDefault();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* ignore */
              }
              void holdStart();
            }}
            onPointerUp={holdEnd}
            onPointerCancel={holdEnd}
            className={cn(
              "inline-flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-[var(--motion-quick)] ease-[var(--ease-out)] touch-none select-none disabled:opacity-40",
              phase === "recording" && "scale-105",
            )}
          >
            <Mic className="size-7" />
          </button>
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="size-14 rounded-full"
            aria-label="End call"
            onClick={onClose}
          >
            <PhoneOff />
          </Button>
        </div>
        <p className="mt-3 text-center text-xs text-subtle">Hold the mic. Release to send.</p>
      </div>
    </div>
  );
}
