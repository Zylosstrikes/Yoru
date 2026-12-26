import { useEffect, useMemo, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { CharacterCard } from "@/components/character-card";
import { LivePortrait } from "@/components/live-portrait";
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
      <MomentsRail moments={feed.moments} />
      <StudioRail />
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
            <LivePortrait
              src={character.portrait}
              id={`pass-${character.id}-${index}`}
              className="size-14 rounded-full object-cover ring-2 ring-blush ring-offset-2 ring-offset-background sm:size-16"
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
      <p className="mb-3 text-sm font-medium text-blush">Tonight</p>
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
              <LivePortrait
                src={character.portrait}
                id={`feat-${character.id}`}
                className="absolute inset-0 size-full object-cover"
              />
              <div className="card-wash-lilac absolute inset-0" aria-hidden="true" />
              <div className="absolute inset-x-0 bottom-0 flex min-w-0 flex-col gap-1 p-4">
                <h2 className="truncate font-display text-4xl leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,.7)]">{character.name.split(" ")[0]}</h2>
                <p className="truncate text-xs font-medium tracking-wide text-[#fff4f8] drop-shadow-[0_1px_3px_rgba(0,0,0,.65)]">
                  {character.custom ? "Yours · " : ""}
                  {character.role}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{character.setting}</p>
              </div>
            </article>
          </Link>
        ))}
      </div>
    </section>
  );
}

function MomentsRail({
  moments,
}: {
  moments: { character: Character; title: string; hook: string }[];
}) {
  if (moments.length === 0) return null;
  return (
    <section aria-label="Moments">
      <p className="mb-3 text-sm font-medium text-aqua">Moments</p>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
        {moments.map((moment) => (
          <Link
            key={moment.character.id}
            to="/c/$id"
            params={{ id: moment.character.id }}
            search={{ play: true }}
            className="relative w-44 shrink-0 overflow-hidden rounded-lg sm:w-52"
          >
            <LivePortrait
              src={moment.character.portrait}
              id={`moment-${moment.character.id}`}
              className="aspect-portrait w-full object-cover"
            />
            <div className="card-wash-sky absolute inset-0" />
            <div className="absolute inset-x-0 bottom-0 p-3">
              <p className="text-xs text-muted">{moment.title}</p>
              <p className="line-clamp-2 text-sm font-medium">{moment.hook}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function RailRow({ rail }: { rail: HomeRail }) {
  return (
    <section aria-label={rail.title}>
      <p className="mb-3 text-sm font-medium text-lilac">{rail.title}</p>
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
      <p className="mb-3 text-sm font-medium text-sky">Continue</p>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
        {recent.map((character) => (
          <Link
            key={character.id}
            to="/c/$id"
            params={{ id: character.id }}
            className="w-20 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-24"
          >
            <LivePortrait
              src={character.portrait}
              id={`cont-${character.id}`}
              className="aspect-portrait w-full rounded-lg object-cover"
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

function StudioRail() {
  return (
    <section aria-label="Studio">
      <div className="flex items-end justify-between">
        <p className="text-sm font-medium text-honey">Studio</p>
        <Link to="/studio" className="text-xs text-honey underline-offset-4 hover:underline">
          Open
        </Link>
      </div>
      <Link to="/studio" className="mt-3 flex overflow-hidden rounded-xl bg-honey/15">
        <LivePortrait
          src={CHARACTERS[0]?.portrait ?? ""}
          id="studio-rail"
          className="h-28 w-24 object-cover"
        />
        <span className="flex flex-1 flex-col justify-center px-4 py-3">
          <span className="font-display text-2xl">Clips, movies, songs</span>
          <span className="mt-1 text-sm text-muted">Short films they shot tonight.</span>
        </span>
      </Link>
    </section>
  );
}
