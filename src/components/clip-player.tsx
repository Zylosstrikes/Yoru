import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LivePortrait } from "@/components/live-portrait";
import type { Character } from "@/lib/characters";
import type { ClipScript } from "@/lib/studio";
import { makeSong } from "@/lib/studio";
import { playSong, stopSong } from "@/lib/their-song";

export function ClipPlayer({
  character,
  clip,
  portrait,
  onClose,
}: {
  character: Character;
  clip: ClipScript;
  portrait: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const line = clip.lines[index] ?? clip.lines[0] ?? "";

  useEffect(() => {
    playSong(makeSong(character).mood, character.id.length, 9);
    const tick = window.setInterval(() => {
      setIndex((n) => (n + 1) % Math.max(1, clip.lines.length));
    }, 2600);
    const done = window.setTimeout(() => closeRef.current(), 8200);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(done);
      stopSong();
    };
  }, [character, clip.lines.length]);

  return (
    <div className="fixed inset-0 z-50 bg-background text-foreground">
      <LivePortrait
        src={portrait}
        id={`clip-${character.id}`}
        className="clip-stage pointer-events-none absolute inset-0 size-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-background via-transparent to-background/30" />
      <div className="relative z-10 flex items-center justify-between px-3 pt-3">
        <p className="text-xs text-muted">{clip.title}</p>
        <Button type="button" variant="ghost" size="icon" className="rounded-full bg-background/20" aria-label="Close clip" onClick={onClose}>
          <X />
        </Button>
      </div>
      <p className="absolute inset-x-0 bottom-16 px-6 text-center font-display text-2xl text-pretty">{line}</p>
    </div>
  );
}
