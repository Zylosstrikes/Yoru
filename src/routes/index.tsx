import { useEffect, useMemo, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Search, Shuffle } from "lucide-react";
import { AuthSlot } from "@/components/auth-slot";
import { AppTabs } from "@/components/app-tabs";
import { CharacterCard } from "@/components/character-card";
import { ImportCharacterButton, StarterPackSection } from "@/components/character-import";
import { DustField } from "@/components/dust-field";
import { DiscoverFeed } from "@/components/home-feed";
import { MusicToggle } from "@/components/night-audio";
import { Input } from "@/components/ui/input";
import { CHARACTERS, FILTERS, searchCharacters } from "@/lib/characters";
import { buildHomeFeed, readShuffleSeed, shuffleList, writeShuffleSeed } from "@/lib/home-feed";
import { useCustomStore } from "@/lib/custom-store";
import { useFavStore } from "@/lib/fav-store";
import { cn } from "@/lib/utils";

const CHIP_TONE: Record<string, { on: string; off: string }> = {
  all: { on: "bg-blush text-blush-foreground", off: "bg-blush/15 text-blush" },
  mine: { on: "bg-lilac text-lilac-foreground", off: "bg-lilac/15 text-lilac" },
  liked: { on: "bg-blush text-blush-foreground", off: "bg-blush/15 text-blush" },
  fight: { on: "bg-honey text-honey-foreground", off: "bg-honey/15 text-honey" },
  lounge: { on: "bg-aqua text-aqua-foreground", off: "bg-aqua/18 text-aqua" },
  hunter: { on: "bg-sky text-sky-foreground", off: "bg-sky/18 text-sky" },
  hero: { on: "bg-honey text-honey-foreground", off: "bg-honey/15 text-honey" },
  city: { on: "bg-lilac text-lilac-foreground", off: "bg-lilac/15 text-lilac" },
  sea: { on: "bg-aqua text-aqua-foreground", off: "bg-aqua/18 text-aqua" },
  magic: { on: "bg-lilac text-lilac-foreground", off: "bg-lilac/15 text-lilac" },
  work: { on: "bg-honey text-honey-foreground", off: "bg-honey/15 text-honey" },
};

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const navigate = useNavigate();
  // Support share links shaped like /?character=<id> by opening that character.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("character")?.trim() ?? "";
    if (/^[a-z0-9-]{1,40}$/i.test(id)) {
      void navigate({ to: "/c/$id", params: { id }, replace: true });
    }
  }, [navigate]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [seed, setSeed] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const custom = useCustomStore((s) => s.characters);
  const liked = useFavStore((s) => s.ids);
  const roster = [...custom, ...CHARACTERS];
  const pool =
    filter === "mine"
      ? custom
      : filter === "liked"
        ? roster.filter((character) => liked.includes(character.id))
        : roster;
  const results = useMemo(
    () => searchCharacters(query, filter === "liked" || filter === "mine" ? "all" : filter, pool),
    [query, filter, pool],
  );
  const browsing = query.trim().length === 0 && filter === "all" && !showAll;
  const feed = useMemo(() => buildHomeFeed([...custom, ...CHARACTERS], seed), [custom, seed]);
  const shuffledResults = useMemo(() => shuffleList(results, seed + 99), [results, seed]);

  useEffect(() => {
    setSeed(readShuffleSeed());
  }, []);

  return (
    <main className="relative min-h-dvh overflow-x-hidden bg-background pb-[calc(7rem+env(safe-area-inset-bottom))] text-foreground">
      <DustField />
      <div className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <h1 className="min-w-0 flex-1 font-display text-lg leading-tight tracking-tight sm:truncate sm:text-2xl">
              <span className="text-blush">Lantern</span> Yoru
            </h1>
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <MusicToggle className="size-10 sm:size-11" />
              <button
                type="button"
                aria-label="Shuffle the roster"
                onClick={() => {
                  setShowAll(false);
                  setSeed(writeShuffleSeed());
                }}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-aqua/20 text-aqua transition-[transform,opacity] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:opacity-90 active:scale-95 sm:size-11"
              >
                <Shuffle className="size-4" />
              </button>
              <Link
                to="/create"
                aria-label="Create character"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-blush text-blush-foreground transition-[transform,opacity] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:opacity-90 active:scale-95 sm:size-11"
              >
                <Plus className="size-5" />
              </Link>
              <AuthSlot className="h-10 px-3 text-sm sm:h-11 sm:px-3.5 sm:text-sm" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ImportCharacterButton />
            <a
              href="#starter-pack"
              className="inline-flex h-10 items-center justify-center rounded-full bg-honey/20 px-3.5 text-sm font-medium text-honey"
            >
              Starter pack
            </a>
          </div>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowAll(false);
              }}
              placeholder="Search characters"
              aria-label="Search characters"
              className="h-11 rounded-lg bg-secondary pl-10 shadow-none"
              suppressHydrationWarning
            />
          </div>
          <div className="no-scrollbar -mx-4 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,#000_0,#000_calc(100%-1.75rem),transparent)]">
            <div className="flex w-max gap-2 pb-1">
              {FILTERS.map((chip) => {
                const active = filter === chip.id && !showAll;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFilter(chip.id);
                      setShowAll(false);
                    }}
                    className={cn(
                      "h-10 rounded-full px-3.5 text-sm font-medium transition-[background-color,color] duration-[var(--motion-quick)] ease-[var(--ease-out)]",
                      active
                        ? (CHIP_TONE[chip.id]?.on ?? "bg-blush text-blush-foreground")
                        : (CHIP_TONE[chip.id]?.off ?? "bg-secondary text-muted"),
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
        {browsing ? (
          <>
            <DiscoverFeed feed={feed} />
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="h-11 rounded-full bg-lilac/20 px-5 text-sm font-medium text-lilac"
              >
                Show everyone
              </button>
            </div>
          </>
        ) : shuffledResults.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted">
              {filter === "mine"
                ? "No one of yours yet."
                : filter === "liked"
                  ? "No one saved yet."
                  : "No one by that name is awake."}
            </p>
            {filter === "mine" ? (
              <Link to="/create" className="mt-4 inline-block text-sm text-foreground underline-offset-4 hover:underline">
                Make one
              </Link>
            ) : null}
          </div>
        ) : (
          <section aria-label="Characters">
            <p className="mb-4 text-sm text-muted">
              {`${shuffledResults.length} ${shuffledResults.length === 1 ? "character" : "characters"}`}
            </p>
            <div className="character-grid grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {shuffledResults.map((character) => (
                <CharacterCard key={character.id} character={character} />
              ))}
            </div>
          </section>
        )}
        <div id="starter-pack" className="mt-10 scroll-mt-48">
          <StarterPackSection />
        </div>
        <p className="mt-10 max-w-md text-sm leading-relaxed text-subtle text-pretty">
          Original adults. Make your own. Ask for a picture. Threads stay here.
        </p>
      </div>
      <AppTabs />
    </main>
  );
}
