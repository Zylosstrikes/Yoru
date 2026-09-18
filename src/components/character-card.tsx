import { Link } from "@tanstack/react-router";
import type { Character } from "@/lib/characters";

export function CharacterCard({ character }: { character: Character }) {
  return (
    <Link
      to="/c/$id"
      params={{ id: character.id }}
      className="group relative block overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <article className="stagger-in relative aspect-portrait bg-card">
        <img
          src={character.portrait}
          alt=""
          className="absolute inset-0 size-full object-cover object-top transition-transform duration-[var(--motion-slow)] ease-[var(--ease-smooth-out)] group-hover:scale-105 group-focus-visible:scale-105"
        />
        <div
          className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 sm:p-5">
          <p className="text-xs font-medium tracking-widest text-muted uppercase">
            {character.role}
          </p>
          <h2 className="font-display text-2xl leading-tight text-foreground text-balance sm:text-3xl">
            {character.name}
          </h2>
          <p className="max-w-xs text-sm leading-snug text-muted text-pretty">
            {character.setting}
          </p>
        </div>
      </article>
    </Link>
  );
}
