import { useEffect, useRef, useState } from "react";
import { Mic, PhoneOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Character } from "@/lib/characters";
import { useBondStore } from "@/lib/bond-store";
import { xpForMessage } from "@/lib/bond";
import { useChatStore, type ChatMessage } from "@/lib/chat-store";
import { isNightAudioWanted, startNightAudio, stopNightAudio } from "@/lib/night-audio";
import { personaOf } from "@/lib/persona";
import { speakable, ttsVoiceFor } from "@/lib/voice";
import { cn } from "@/lib/utils";

type Phase = "ringing" | "idle" | "recording" | "thinking" | "speaking";

function newId() {
  return crypto.randomUUID();
}

function pickMime() {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return options.find((type) => MediaRecorder.isTypeSupported(type));
}

async function playTts(text: string, voiceId: string, signal: AbortSignal) {
  const spoken = speakable(text);
  if (!spoken) return;
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({ text: spoken, voiceId }),
  });
  if (!res.ok) throw new Error("Couldn't get a voice just then.");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  try {
    await new Promise<void>((resolve, reject) => {
      const audio = new Audio(url);
      const finish = () => {
        audio.pause();
        audio.removeEventListener("ended", finish);
        audio.removeEventListener("error", fail);
        resolve();
      };
      const fail = () => {
        audio.removeEventListener("ended", finish);
        audio.removeEventListener("error", fail);
        reject(new Error("Playback failed."));
      };
      audio.addEventListener("ended", finish);
      audio.addEventListener("error", fail);
      if (signal.aborted) {
        finish();
        return;
      }
      signal.addEventListener("abort", finish, { once: true });
      void audio.play().catch(fail);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function VoiceCall({
  character,
  bondLevel,
  onClose,
  onSpeaking,
}: {
  character: Character;
  bondLevel: number;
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
  const speakRef = useRef(onSpeaking);
  speakRef.current = onSpeaking;
  const voiceId = ttsVoiceFor(character);
  const extra = character.custom
    ? { persona: personaOf(character), portrait: character.portrait }
    : {};
  const firstName = character.name.split(" ")[0] ?? character.name;

  useEffect(() => {
    const resumeMix = isNightAudioWanted();
    stopNightAudio();
    const tick = window.setInterval(() => setSeconds((n) => n + 1), 1000);
    const controller = new AbortController();
    abortRef.current = controller;
    void (async () => {
      try {
        setPhase("speaking");
        speakRef.current(true);
        setCaption(character.greeting);
        await playTts(character.greeting, voiceId, controller.signal);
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

    const history = [...(useChatStore.getState().threads[character.id] ?? [])]
      .filter((m) => m.content.trim().length > 0)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));

    const assistantId = newId();
    append(character.id, { id: assistantId, role: "assistant", content: "" });

    const controller = new AbortController();
    abortRef.current = controller;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        characterId: character.id,
        messages: history,
        bondLevel,
        voice: true,
        ...extra,
      }),
    });
    if (!res.ok || !res.body) throw new Error("The line went quiet.");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let acc = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += decoder.decode(value, { stream: true });
      useChatStore.getState().setAssistantContent(character.id, assistantId, acc);
    }
    acc += decoder.decode();
    const spoken = acc.trim();
    if (!spoken) throw new Error("They didn't catch that.");
    useChatStore.getState().setAssistantContent(character.id, assistantId, spoken);
    setCaption(spoken);
    setPhase("speaking");
    speakRef.current(true);
    await playTts(spoken, voiceId, controller.signal);
  }

  async function finishRecording() {
    const rec = recRef.current;
    if (!rec) {
      setPhase("idle");
      setCaption("Hold to talk");
      return;
    }
    const blob = await new Promise<Blob>((resolve) => {
      rec.addEventListener(
        "stop",
        () => resolve(new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" })),
        { once: true },
      );
      if (rec.state !== "inactive") rec.stop();
    });
    recRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (blob.size < 800) {
      setPhase("idle");
      setCaption("Hold to talk");
      return;
    }
    setPhase("thinking");
    setCaption("Listening…");
    try {
      const text = await transcribe(blob);
      setCaption(text);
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
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!holdingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const mime = pickMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      recRef.current = rec;
      rec.start();
      setPhase("recording");
      setCaption("Listening to you");
    } catch {
      holdingRef.current = false;
      toast.error("Mic is blocked. Allow it, or keep typing in chat.");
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
    <div className="fixed inset-0 z-40 flex flex-col bg-background/80 text-foreground backdrop-blur-md">
      <img
        src={character.portrait}
        alt=""
        className={cn(
          "pointer-events-none absolute inset-0 size-full object-cover object-top opacity-50",
          phase === "speaking" && "mood-speak",
          phase === "recording" && "mood-listen",
        )}
      />
      <div className="chat-veil pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 py-6">
        <p className="text-center text-xs font-medium tracking-wide text-muted">{clock}</p>
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="call-frame overflow-hidden rounded-xl">
            <img
              src={character.portrait}
              alt=""
              className="aspect-portrait w-48 object-cover object-top sm:w-56"
            />
          </div>
          <div className="text-center">
            <h2 className="font-display text-3xl leading-none">{firstName}</h2>
            <p className="mt-1 text-sm text-muted">{character.role}</p>
          </div>
          <p className="line-clamp-3 max-w-sm text-center text-sm text-pretty">{caption}</p>
        </div>
        <div className="composer-pad flex items-center justify-center gap-6">
          <button
            type="button"
            disabled={busy}
            aria-label="Hold to talk"
            onPointerDown={(e) => {
              e.preventDefault();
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
