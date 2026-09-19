import { useEffect, useMemo, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { CharacterCard } from "@/components/character-card";
import { CHARACTERS } from "@/lib/characters";
import { useChatStore } from "@/lib/chat-store";
import { useCustomStore } from "@/lib/custom-store";
import type { Character } from "@/lib/characters";
import type { HomeFeed, HomeRail } from "@/lib/home-feed";

export function DiscoverFeed({ feed }: { feed: HomeFeed }) {
  const custom = useCustomStore((s) => s.characters);
  const yours: HomeRail | null =
    custom.length > 0
      ? { id: "yours", title: "Yours", characters: custom }
      : null;

  return (
    <div className="flex flex-col gap-8">
      <PassingStrip characters={feed.passing} />
      <FeaturedRow characters={feed.featured} />
      <ContinueStrip />
      {yours ? <RailRow rail={yours} /> : null}
      {feed.rails.map((rail) => (
        <RailRow key={rail.id} rail={rail} />
      ))}
    </div>
  );
}

function PassingStrip({ characters }: { characters: Character[] }) {
  const loop = useMemo(() => [...characters, ...characters], [characters]);
  if (characters.length === 0) return null;

  return (
    <section aria-label="Passing through" className="passing-wrap -mx-4 sm:-mx-6">
      <div className="passing-track">
        {loop.map((character, index) => (
          <Link
            key={`${character.id}-${index}`}
            to="/c/$id"
            params={{ id: character.id }}
            className="passing-item shrink-0"
            tabIndex={index >= characters.length ? -1 : 0}
          >
            <img
              src={character.portrait}
              alt=""
              className="size-14 rounded-full object-cover object-top sm:size-16"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}

function FeaturedRow({ characters }: { characters: Character[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef(false);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root || characters.length < 2) return;
    let index = 0;
    const id = window.setInterval(() => {
      if (hoverRef.current) return;
      index = (index + 1) % characters.length;
      const child = root.children[index] as HTMLElement | undefined;
      const first = root.children[0] as HTMLElement | undefined;
      if (!child || !first) return;
      root.scrollTo({ left: child.offsetLeft - first.offsetLeft, behavior: "smooth" });
    }, 6500);
    return () => window.clearInterval(id);
  }, [characters]);

  return (
    <section aria-label="Featured tonight">
      <p className="mb-3 text-sm text-muted">Tonight</p>
      <div
        ref={scrollerRef}
        onPointerEnter={() => {
          hoverRef.current = true;
        }}
        onPointerLeave={() => {
          hoverRef.current = false;
        }}
        className="no-scrollbar relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6"
      >
        {characters.map((character) => (
          <Link
            key={character.id}
            to="/c/$id"
            params={{ id: character.id }}
            className="featured-card group relative w-[78%] shrink-0 snap-start overflow-hidden rounded-xl sm:w-80"
          >
            <article className="relative aspect-portrait bg-card">
              <img
                src={character.portrait}
                alt=""
                className="portrait-drift absolute inset-0 size-full object-cover object-top"
              />
              <div
                className="absolute inset-0 bg-linear-to-t from-background via-background/25 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4">
                <p className="text-xs font-medium tracking-wide text-muted">
                  {character.custom ? "Yours · " : ""}
                  {character.role}
                </p>
                <h2 className="font-display text-3xl leading-none">{character.name.split(" ")[0]}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{character.setting}</p>
              </div>
            </article>
          </Link>
        ))}
      </div>
    </section>
  );
}

function RailRow({ rail }: { rail: HomeRail }) {
  return (
    <section aria-label={rail.title}>
      <p className="mb-3 text-sm text-muted">{rail.title}</p>
      <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:-mx-6 sm:gap-3 sm:px-6">
        {rail.characters.map((character) => (
          <CharacterCard
            key={character.id}
            character={character}
            className="w-36 shrink-0 sm:w-40"
          />
        ))}
      </div>
    </section>
  );
}

function ContinueStrip() {
  const hydrated = useChatStore((s) => s.hydrated);
  const threads = useChatStore((s) => s.threads);
  const custom = useCustomStore((s) => s.characters);
  const recent = useMemo(() => {
    const roster = [...custom, ...CHARACTERS];
    return roster.filter((c) => threads[c.id]?.some((m) => m.role === "user"));
  }, [threads, custom]);

  if (!hydrated || recent.length === 0) return null;

  return (
    <section aria-label="Continue chatting">
      <p className="mb-3 text-sm text-muted">Continue</p>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
        {recent.map((character) => (
          <Link
            key={character.id}
            to="/c/$id"
            params={{ id: character.id }}
            className="w-20 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-24"
          >
            <img
              src={character.portrait}
              alt=""
              className="aspect-portrait w-full rounded-lg object-cover object-top"
            />
            <p className="mt-1.5 truncate text-xs font-medium">
              {character.name.split(" ")[0]}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
