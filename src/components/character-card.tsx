import { Link } from "@tanstack/react-router";
import { bondProgress } from "@/lib/bond";
import { useBondStore } from "@/lib/bond-store";
import type { Character } from "@/lib/characters";
import { cn } from "@/lib/utils";

export function CharacterCard({
  character,
  className,
}: {
  character: Character;
  className?: string;
}) {
  const xp = useBondStore((s) => s.xp[character.id] ?? 0);
  const bond = xp > 0 ? bondProgress(xp) : null;

  return (
    <Link
      to="/c/$id"
      params={{ id: character.id }}
      className={cn(
        "group relative block overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <article className="stagger-in relative aspect-portrait bg-card">
        <img
          src={character.portrait}
          alt=""
          className="absolute inset-0 size-full object-cover object-top transition-transform duration-[var(--motion-slow)] ease-[var(--ease-smooth-out)] group-hover:scale-105 group-focus-visible:scale-105"
        />
        <div
          className="absolute inset-0 bg-linear-to-t from-background via-background/20 to-transparent"
          aria-hidden="true"
        />
        {bond ? (
          <p className="absolute top-2 left-2 rounded-full bg-background/70 px-2 py-0.5 text-xs font-medium text-foreground shadow-[var(--shadow-border)]">
            Lv. {bond.level}
          </p>
        ) : null}
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3">
          <p className="truncate text-xs font-medium tracking-wide text-muted">
            {character.custom ? "Yours · " : ""}
            {character.role}
          </p>
          <h2 className="truncate font-display text-lg leading-tight text-foreground sm:text-xl">
            {character.name.split(" ")[0]}
          </h2>
        </div>
      </article>
    </Link>
  );
}
