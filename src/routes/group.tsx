import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppTabs } from "@/components/app-tabs";
import { LivePortrait } from "@/components/live-portrait";
import { Button } from "@/components/ui/button";
import { CHARACTERS } from "@/lib/characters";
import { useCustomStore } from "@/lib/custom-store";
import { groupKey } from "@/lib/group";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/group")({ component: GroupPicker });

function GroupPicker() {
  const navigate = useNavigate();
  const custom = useCustomStore((s) => s.characters);
  const roster = useMemo(() => [...custom, ...CHARACTERS], [custom]);
  const [picked, setPicked] = useState<string[]>([]);

  function toggle(id: string) {
    setPicked((current) => {
      if (current.includes(id)) return current.filter((row) => row !== id);
      if (current.length >= 4) return current;
      return [...current, id];
    });
  }

  return (
    <main className="min-h-dvh bg-background pb-28 text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md">
        <h1 className="font-display text-2xl">New group</h1>
        <p className="text-sm text-muted">Pick 2 to 4. They'll hear each other.</p>
      </header>
      <div className="mx-auto grid max-w-lg grid-cols-3 gap-2 px-4 py-4">
        {roster.map((character) => {
          const on = picked.includes(character.id);
          return (
            <button
              key={character.id}
              type="button"
              onClick={() => toggle(character.id)}
              className={cn("overflow-hidden rounded-xl bg-secondary text-left", on && "ring-2 ring-ring")}
            >
              <LivePortrait src={character.portrait} id={`pick-${character.id}`} className="aspect-portrait w-full object-cover" />
              <span className="block truncate px-2 py-1.5 text-xs">{character.name.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>
      <div className="fixed inset-x-0 bottom-20 z-20 mx-auto flex max-w-lg justify-center px-4">
        <Button
          type="button"
          className="h-12 rounded-full px-6"
          disabled={picked.length < 2}
          onClick={() => void navigate({ to: "/g/$ids", params: { ids: groupKey(picked) } })}
        >
          Open table · {picked.length}
        </Button>
      </div>
      <AppTabs />
    </main>
  );
}
