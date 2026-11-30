import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LivePortrait } from "@/components/live-portrait";
import type { Character } from "@/lib/characters";
import type { MovieScript } from "@/lib/studio";
import { makeSong } from "@/lib/studio";
import { playSong, stopSong } from "@/lib/their-song";

export function MoviePlayer({
  character,
  movie,
  portrait,
  onClose,
}: {
  character: Character;
  movie: MovieScript;
  portrait: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const scene = movie.scenes[index] ?? movie.scenes[0];

  useEffect(() => {
    playSong(makeSong(character).mood, character.id.length + 3, 18);
    const tick = window.setInterval(() => {
      setIndex((n) => {
        if (n >= movie.scenes.length - 1) {
          window.setTimeout(() => closeRef.current(), 500);
          return n;
        }
        return n + 1;
      });
    }, 4200);
    return () => {
      window.clearInterval(tick);
      stopSong();
    };
  }, [character, movie.scenes.length]);

  return (
    <div className="fixed inset-0 z-50 bg-background text-foreground">
      <LivePortrait
        src={portrait}
        id={`movie-${character.id}-${index}`}
        className="movie-stage pointer-events-none absolute inset-0 size-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-background via-background/20 to-background/40" />
      <div className="relative z-10 flex items-center justify-between px-3 pt-3">
        <p className="text-xs text-muted">
          {movie.title} · {index + 1}/{movie.scenes.length}
        </p>
        <Button type="button" variant="ghost" size="icon" className="rounded-full bg-background/20" aria-label="Close movie" onClick={onClose}>
          <X />
        </Button>
      </div>
      <p className="absolute inset-x-0 bottom-16 px-6 text-center font-display text-3xl text-pretty">{scene?.caption}</p>
    </div>
  );
}
