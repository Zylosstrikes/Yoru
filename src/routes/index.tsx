import { createFileRoute } from "@tanstack/react-router";
import { CharacterCard } from "@/components/character-card";
import { charactersIn } from "@/lib/characters";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const fight = charactersIn("fight");
  const lounge = charactersIn("lounge");

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
        <header className="mb-12 max-w-xl sm:mb-16">
          <p className="mb-4 text-xs font-medium tracking-widest text-muted uppercase">
            Open until last light
          </p>
          <h1 className="font-display text-5xl leading-tight tracking-tight text-balance sm:text-6xl">
            Yoru
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-muted text-pretty">
            Late conversations with original characters. The loud ones first.
            The quiet ones still awake downstairs.
          </p>
        </header>

        <Roster
          label="Still in the fight"
          hint="Twelve seats from the big tropes. Original names, original worlds."
          characters={fight}
        />

        <Roster
          label="After hours"
          hint="If you'd rather sit than spar."
          characters={lounge}
        />

        <p className="mt-12 max-w-md text-sm leading-relaxed text-subtle text-pretty">
          Original adults. Threads stay on this device.
        </p>
      </div>
    </main>
  );
}

function Roster({
  label,
  hint,
  characters,
}: {
  label: string;
  hint: string;
  characters: ReturnType<typeof charactersIn>;
}) {
  return (
    <section aria-label={label} className="mb-14 sm:mb-16">
      <div className="mb-5 max-w-lg">
        <h2 className="font-display text-3xl leading-tight tracking-tight text-balance">
          {label}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted text-pretty">{hint}</p>
      </div>
      <div className="character-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5">
        {characters.map((character) => (
          <CharacterCard key={character.id} character={character} />
        ))}
      </div>
    </section>
  );
}
