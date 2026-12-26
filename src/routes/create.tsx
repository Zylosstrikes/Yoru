import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MusicToggle } from "@/components/night-audio";
import { AppTabs } from "@/components/app-tabs";
import { ImportCharacterButton, StarterPackSection } from "@/components/character-import";
import { playTts } from "@/lib/call-audio";
import { useCustomStore } from "@/lib/custom-store";
import { drawLocalPortrait } from "@/lib/drawn-portrait";
import { characterFromPersona } from "@/lib/persona";
import { VOICE_OPTIONS } from "@/lib/voice";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/create")({ component: CreateCharacter });

function CreateCharacter() {
  const navigate = useNavigate();
  const add = useCustomStore((s) => s.add);
  const [pending, setPending] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [portrait, setPortrait] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("24");
  const [role, setRole] = useState("");
  const [setting, setSetting] = useState("");
  const [look, setLook] = useState("");
  const [greeting, setGreeting] = useState("");
  const [voice, setVoice] = useState("");
  const [bio, setBio] = useState("");
  const [voiceId, setVoiceId] = useState("eve");
  const [tag, setTag] = useState("warm");
  const sampleRef = useRef<AbortController | null>(null);

  async function drawPortrait() {
    const ageNum = Number(age);
    if (!name.trim() || !role.trim() || look.trim().length < 4 || ageNum < 21) {
      toast.error("Name, age 21+, role, and a look first.");
      return;
    }
    setDrawing(true);
    const local = await drawLocalPortrait({
      name: name.trim(),
      age: ageNum,
      role: role.trim(),
      look: look.trim(),
      setting: setting.trim() || undefined,
    });
    if (local) setPortrait(local);
    try {
      const res = await fetch("/api/portrait", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          age: ageNum,
          role: role.trim(),
          look: look.trim(),
          setting: setting.trim() || undefined,
        }),
      });
      const body = (await res.json()) as { url?: string; error?: string };
      if (res.ok && body.url) {
        setPortrait(body.url);
        return;
      }
      if (!local) throw new Error(body.error ?? "Couldn't draw that portrait.");
    } catch (err) {
      if (!local) {
        toast.error(err instanceof Error ? err.message : "Couldn't draw that portrait.");
      }
    } finally {
      setDrawing(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    const ageNum = Number(age);
    if (ageNum < 21) {
      toast.error("Characters have to be 21 or older.");
      return;
    }
    if (!portrait) {
      toast.error("Draw a portrait first.");
      return;
    }
    setPending(true);
    const id = `u-${crypto.randomUUID().slice(0, 8)}`;
    const character = characterFromPersona(
      id,
      {
        name: name.trim(),
        age: ageNum,
        role: role.trim(),
        setting: setting.trim(),
        bio: bio.trim(),
        voice: [tag, voice.trim()].filter(Boolean).join(". "),
        greeting: greeting.trim(),
      },
      portrait,
      voiceId,
    );
    const error = add(character);
    if (error) {
      toast.error(error);
      setPending(false);
      return;
    }
    void navigate({ to: "/c/$id", params: { id } });
  }

  return (
    <main className="min-h-dvh bg-background pb-[calc(7rem+env(safe-area-inset-bottom))] text-foreground">
      <header className="sticky top-0 z-20 flex items-center gap-1 border-b border-border bg-background/90 px-2 py-2 backdrop-blur-md">
        <Button variant="ghost" size="icon" asChild className="rounded-full">
          <Link to="/" aria-label="Back to roster">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="font-display text-xl">New character</h1>
        <div className="ml-auto flex items-center gap-1">
          <ImportCharacterButton className="h-10" />
          <MusicToggle />
        </div>
      </header>

      <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-6">
        <div className="flex items-end gap-4">
          <div className="aspect-portrait w-28 shrink-0 overflow-hidden rounded-lg bg-secondary">
            {portrait ? (
              <img src={portrait} alt="" className="size-full object-cover object-top" />
            ) : (
              <div className="flex size-full items-center justify-center text-sm text-subtle">
                No face yet
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <Field label="Look" htmlFor="look">
              <Textarea
                id="look"
                value={look}
                onChange={(e) => setLook(e.target.value)}
                maxLength={220}
                rows={3}
                placeholder="Short dark hair, rust jacket, tired grin, rooftop at night"
                required
              />
            </Field>
            <Button type="button" variant="secondary" disabled={drawing} onClick={() => void drawPortrait()}>
              {drawing ? "Drawing…" : portrait ? "Redraw face" : "Draw portrait"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Name" htmlFor="name" className="col-span-2">
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
          </Field>
          <Field label="Age" htmlFor="age">
            <Input
              id="age"
              type="number"
              min={21}
              max={80}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              required
            />
          </Field>
        </div>

        <Field label="Role" htmlFor="role">
          <Input
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            maxLength={40}
            placeholder="Night baker"
            required
          />
        </Field>

        <Field label="Where are they" htmlFor="setting">
          <Input
            id="setting"
            value={setting}
            onChange={(e) => setSetting(e.target.value)}
            maxLength={80}
            placeholder="Kitchen, 2 a.m."
            required
          />
        </Field>

        <Field label="Greeting" htmlFor="greeting">
          <Textarea
            id="greeting"
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            maxLength={400}
            rows={3}
            placeholder="First thing they say when you sit down."
            required
          />
        </Field>

        <div>
          <p className="mb-2 text-sm font-medium">Voice</p>
          <div className="flex flex-wrap gap-1.5">
            {VOICE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setVoiceId(option.id);
                  sampleRef.current?.abort();
                  const controller = new AbortController();
                  sampleRef.current = controller;
                  void playTts("You made it. Sit down.", option.id, controller.signal);
                }}
                className={cn(
                  "h-9 rounded-full px-3 text-sm font-medium",
                  voiceId === option.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Temper</p>
          <div className="flex flex-wrap gap-1.5">
            {["warm", "blunt", "quiet", "restless"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTag(item)}
                className={cn(
                  "h-9 rounded-full px-3 text-sm font-medium capitalize",
                  tag === item ? "bg-primary text-primary-foreground" : "bg-secondary text-muted",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <Field label="How they talk" htmlFor="voice">
          <Textarea
            id="voice"
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            maxLength={400}
            rows={3}
            placeholder="Blunt, warm, swears, never explains a joke."
            required
          />
        </Field>

        <Field label="Backstory" htmlFor="bio">
          <Textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={500}
            rows={4}
            placeholder="Who they are when nobody's watching."
            required
          />
        </Field>

        <Button type="submit" disabled={pending || drawing} className="h-12 rounded-lg">
          {pending ? "Saving…" : "Open chat"}
        </Button>
        <p className="text-sm text-subtle text-pretty">
          Adults only. Saved on this device; use Share character link in the chat to send them to a friend. No sexual content.
        </p>
      </form>
      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <StarterPackSection />
      </div>
      <AppTabs />
    </main>
  );
}

function Field({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={className ? `${className} block` : "block"}>
      <span className="mb-1.5 block text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}
