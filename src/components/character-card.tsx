import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { LivePortrait } from "@/components/live-portrait";
import { bondProgress } from "@/lib/bond";
import { useBondStore } from "@/lib/bond-store";
import type { Character } from "@/lib/characters";
import { useFavStore } from "@/lib/fav-store";
import { cn } from "@/lib/utils";

const WASH = ["card-wash-blush", "card-wash-lilac", "card-wash-aqua", "card-wash-honey", "card-wash-sky"] as const;

function washOf(id: string) {
  let n = 0;
  for (let i = 0; i < id.length; i += 1) n = (n + id.charCodeAt(i)) % WASH.length;
  return WASH[n] ?? WASH[0];
}

export function CharacterCard({
  character,
  className,
}: {
  character: Character;
  className?: string;
}) {
  const xp = useBondStore((s) => s.xp[character.id] ?? 0);
  const bond = xp > 0 ? bondProgress(xp) : null;
  const saved = useFavStore((s) => s.ids.includes(character.id));
  const toggle = useFavStore((s) => s.toggle);

  return (
    <Link
      to="/c/$id"
      params={{ id: character.id }}
      className={cn(
        "group relative block overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <article className="stagger-in relative aspect-portrait bg-card [content-visibility:auto] [contain-intrinsic-size:220px_330px]">
        <LivePortrait
          src={character.portrait}
          id={character.id}
          className="absolute inset-0 size-full object-cover scale-105"
        />
        <div className={cn("absolute inset-0", washOf(character.id))} aria-hidden="true" />
        <button
          type="button"
          aria-label={saved ? "Unsave" : "Save"}
          aria-pressed={saved}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle(character.id);
          }}
          className="absolute top-2 right-2 z-10 inline-flex size-9 items-center justify-center rounded-full bg-background/45 text-blush"
        >
          <Heart className={cn("size-4", saved && "fill-blush")} />
        </button>
        {bond ? (
          <p className="absolute top-2 left-2 rounded-full bg-honey px-2 py-0.5 text-xs font-medium text-honey-foreground">
            Lv. {bond.level}
          </p>
        ) : null}
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3">
          <h2 className="truncate font-display text-2xl leading-none text-foreground">
            {character.name.split(" ")[0]}
          </h2>
          <p className="truncate text-xs font-medium tracking-wide text-[#fff4f8] drop-shadow-[0_1px_3px_rgba(0,0,0,.65)]">
            {character.custom ? "Yours · " : ""}
            {character.role}
          </p>
        </div>
      </article>
    </Link>
  );
}
