import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LivePortrait } from "@/components/live-portrait";
import type { Character } from "@/lib/characters";
import { scenePrompt, theaterScenes, type TheaterScene } from "@/lib/scenes";

export function MiniTheater({
  character,
  pending,
  lastReply,
  onClose,
  onChoice,
}: {
  character: Character;
  pending: boolean;
  lastReply: string;
  onClose: () => void;
  onChoice: (text: string, scene: string) => Promise<boolean> | boolean;
}) {
  const scenes = theaterScenes(character);
  const [scene, setScene] = useState<TheaterScene | null>(null);
  const [beat, setBeat] = useState(0);
  const first = character.name.split(" ")[0] ?? character.name;
  const choices = scene?.beats[beat] ?? [];
  const done = Boolean(scene) && beat >= (scene?.beats.length ?? 0);

  async function pick(choice: string) {
    if (!scene || pending) return;
    const ok = await onChoice(choice, scenePrompt(character, scene, choice, beat));
    if (ok) setBeat((n) => n + 1);
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col text-foreground">
      <LivePortrait
        src={character.portrait}
        id={`theater-${character.id}`}
        mood={pending ? "listen" : "speak"}
        className="pointer-events-none absolute inset-0 size-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-background via-background/50 to-background/20" />
      <div className="relative z-10 flex items-center justify-between px-4 pt-5">
        <p className="text-xs text-muted">Mini-Theater</p>
        <Button type="button" variant="ghost" size="icon" className="rounded-full" aria-label="Close theater" onClick={onClose}>
          <X />
        </Button>
      </div>
      <div className="relative z-10 mt-auto flex flex-col gap-3 px-4 pb-8">
        <h2 className="font-display text-4xl leading-none">{scene?.title ?? first}</h2>
        <p className="max-w-md text-sm text-pretty">
          {pending
            ? "They're in it…"
            : done
              ? lastReply || "The scene holds. Keep talking if you want."
              : lastReply && beat > 0
                ? lastReply
                : scene?.hook ?? "Pick a scene."}
        </p>
        {!scene ? (
          <div className="grid gap-2">
            {scenes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScene(item)}
                className="rounded-lg bg-background/55 px-4 py-3 text-left backdrop-blur-sm"
              >
                <span className="block font-medium">{item.title}</span>
                <span className="block text-sm text-muted">{item.hook}</span>
              </button>
            ))}
          </div>
        ) : done ? (
          <Button type="button" className="h-12 rounded-full" onClick={onClose}>
            Keep talking
          </Button>
        ) : (
          <div className="grid gap-2">
            {choices.map((choice) => (
              <button
                key={choice}
                type="button"
                disabled={pending}
                onClick={() => pick(choice)}
                className="rounded-lg bg-background/55 px-4 py-3 text-left text-sm backdrop-blur-sm disabled:opacity-40"
              >
                {choice}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
