import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AppTabs } from "@/components/app-tabs";
import { ClipPlayer } from "@/components/clip-player";
import { LivePortrait } from "@/components/live-portrait";
import { MoviePlayer } from "@/components/movie-player";
import { SongStage } from "@/components/song-stage";
import { CHARACTERS, type Character } from "@/lib/characters";
import { makeClip, makeMovie, makeSong, type ClipScript, type MovieScript, type SongScript } from "@/lib/studio";

export const Route = createFileRoute("/studio")({ component: StudioPage });

type Playing =
  | { type: "clip"; character: Character; clip: ClipScript }
  | { type: "movie"; character: Character; movie: MovieScript }
  | { type: "song"; character: Character; song: SongScript }
  | null;

function StudioPage() {
  const roster = useMemo(() => CHARACTERS.slice(0, 12), []);
  const films = useMemo(() => roster.filter((_, i) => i % 2 === 0).slice(0, 6), [roster]);
  const songs = useMemo(() => roster.filter((_, i) => i % 2 === 1).slice(0, 6), [roster]);
  const [playing, setPlaying] = useState<Playing>(null);

  return (
    <main className="min-h-dvh bg-background pb-[calc(7rem+env(safe-area-inset-bottom))] text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md">
        <h1 className="font-display text-2xl">Studio</h1>
        <p className="text-sm text-muted">Clips, movies, and songs they made for the night.</p>
      </header>
      <div className="mx-auto flex max-w-lg flex-col gap-8 px-4 py-6">
        <section>
          <p className="mb-3 text-sm text-muted">AI movies</p>
          <div className="grid grid-cols-2 gap-3">
            {films.map((character) => {
              const movie = makeMovie(character);
              return (
                <button
                  key={character.id}
                  type="button"
                  onClick={() => setPlaying({ type: "movie", character, movie })}
                  className="overflow-hidden rounded-xl bg-secondary text-left"
                >
                  <LivePortrait src={character.portrait} id={`film-${character.id}`} className="aspect-portrait w-full object-cover" />
                  <span className="block px-3 py-2 text-sm font-medium">{movie.title}</span>
                </button>
              );
            })}
          </div>
        </section>
        <section>
          <p className="mb-3 text-sm text-muted">Music</p>
          <ul className="divide-y divide-border rounded-xl bg-secondary">
            {songs.map((character) => {
              const song = makeSong(character);
              return (
                <li key={character.id}>
                  <button
                    type="button"
                    onClick={() => setPlaying({ type: "song", character, song })}
                    className="flex w-full items-center gap-3 px-3 py-3 text-left"
                  >
                    <LivePortrait src={character.portrait} id={`track-${character.id}`} className="size-12 rounded-lg object-cover" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{song.title}</span>
                      <span className="text-xs text-muted">{song.mood}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <p className="mb-3 text-sm text-muted">Clips</p>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
            {roster.slice(0, 8).map((character) => {
              const clip = makeClip(character);
              return (
                <button
                  key={character.id}
                  type="button"
                  onClick={() => setPlaying({ type: "clip", character, clip })}
                  className="w-28 shrink-0 overflow-hidden rounded-xl bg-secondary text-left"
                >
                  <LivePortrait src={character.portrait} id={`reel-${character.id}`} className="aspect-[9/16] w-full object-cover" />
                  <span className="block truncate px-2 py-1.5 text-xs">{clip.title}</span>
                </button>
              );
            })}
          </div>
        </section>
        <Link to="/" className="text-sm text-muted underline-offset-4 hover:underline">
          Back to discover
        </Link>
      </div>
      <AppTabs />
      {playing?.type === "clip" ? (
        <ClipPlayer character={playing.character} clip={playing.clip} portrait={playing.character.portrait} onClose={() => setPlaying(null)} />
      ) : null}
      {playing?.type === "movie" ? (
        <MoviePlayer character={playing.character} movie={playing.movie} portrait={playing.character.portrait} onClose={() => setPlaying(null)} />
      ) : null}
      {playing?.type === "song" ? (
        <SongStage character={playing.character} song={playing.song} portrait={playing.character.portrait} onClose={() => setPlaying(null)} />
      ) : null}
    </main>
  );
}
