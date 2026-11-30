import { useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LivePortrait } from "@/components/live-portrait";
import type { Character } from "@/lib/characters";
import { CLOSET, useClosetStore, type Outfit } from "@/lib/closet-store";
import { cn } from "@/lib/utils";

const EMPTY: Outfit[] = [];

export function ClosetPanel({
  character,
  portrait,
  onClose,
}: {
  character: Character;
  portrait: string;
  onClose: () => void;
}) {
  const equipped = useClosetStore((s) => s.equipped[character.id]);
  const extras = useClosetStore((s) => s.custom[character.id] ?? EMPTY);
  const equip = useClosetStore((s) => s.equip);
  const unequip = useClosetStore((s) => s.unequip);
  const addLook = useClosetStore((s) => s.addLook);
  const [busy, setBusy] = useState<string | null>(null);

  const looks: Outfit[] = [];
  const seen = new Set<string>();
  for (const item of [...extras, ...CLOSET]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    looks.push(item);
  }

  async function wear(outfit: Outfit) {
    if (busy) return;
    if (equipped === outfit.id && outfit.url) {
      unequip(character.id);
      return;
    }
    if (outfit.url) {
      equip(character.id, outfit.id);
      return;
    }
    setBusy(outfit.id);
    try {
      const res = await fetch("/api/picture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: character.id,
          hint: outfit.hint,
          ...(character.custom ? { persona: { name: character.name, age: character.age, role: character.role, setting: character.setting, bio: character.bio, voice: character.voice, greeting: character.greeting }, portrait: character.portrait } : {}),
        }),
      });
      const body = (await res.json()) as { url?: string };
      const url = body.url || character.portrait;
      addLook(character.id, { ...outfit, url });
    } catch {
      toast.error("Couldn't change that look.");
      addLook(character.id, { ...outfit, url: character.portrait });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-background/95 text-foreground backdrop-blur-md">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pb-10 pt-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-3xl">Closet</h2>
          <Button type="button" variant="ghost" size="icon" className="ml-auto rounded-full" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted">Pick a look. It stays on them until you take it off.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {looks.map((outfit) => {
            const src = outfit.url || portrait;
            const on = equipped === outfit.id;
            return (
              <button
                key={outfit.id}
                type="button"
                disabled={busy === outfit.id}
                onClick={() => void wear(outfit)}
                className={cn(
                  "overflow-hidden rounded-xl bg-secondary text-left",
                  on && "ring-2 ring-ring",
                )}
              >
                <LivePortrait src={src} id={`${character.id}-${outfit.id}`} className="aspect-portrait w-full object-cover" />
                <span className="flex items-center justify-between px-3 py-2 text-sm">
                  {busy === outfit.id ? "Tailoring…" : outfit.label}
                  {on ? <Check className="size-4" /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
