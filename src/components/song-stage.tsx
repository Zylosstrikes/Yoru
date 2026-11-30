import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LivePortrait } from "@/components/live-portrait";
import type { Character } from "@/lib/characters";
import type { SongScript } from "@/lib/studio";
import { playSong, stopSong } from "@/lib/their-song";

export function SongStage({
  character,
  song,
  portrait,
  onClose,
}: {
  character: Character;
  song: SongScript;
  portrait: string;
  onClose: () => void;
}) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    playSong(song.mood, character.id.length + 7, 14);
    const done = window.setTimeout(() => closeRef.current(), 14500);
    return () => {
      window.clearTimeout(done);
      stopSong();
    };
  }, [character.id, song.mood]);

  return (
    <div className="fixed inset-0 z-50 bg-background text-foreground">
      <LivePortrait
        src={portrait}
        id={`song-${character.id}`}
        className="song-stage pointer-events-none absolute inset-0 size-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-background/35" />
      <div className="relative z-10 flex items-center justify-between px-3 pt-3">
        <p className="text-xs text-muted">Their song</p>
        <Button type="button" variant="ghost" size="icon" className="rounded-full bg-background/20" aria-label="Stop song" onClick={onClose}>
          <X />
        </Button>
      </div>
      <div className="absolute inset-x-0 bottom-20 px-6 text-center">
        <p className="font-display text-4xl">{song.title}</p>
        <p className="mt-2 text-sm text-muted">{song.mood} · written for this night</p>
      </div>
    </div>
  );
}
