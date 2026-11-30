import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { ChatThread } from "@/components/chat-thread";
import { getCharacter } from "@/lib/characters";
import { useCustomStore } from "@/lib/custom-store";
import { isCustomId } from "@/lib/persona";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/c/$id")({
  component: CharacterChat,
});

function CharacterChat() {
  const { id } = Route.useParams();
  const play = useRouterState({
    select: (s) => {
      const raw = s.location.search;
      if (typeof raw === "string") return /(?:\?|&)play=(?:1|true)\b/.test(raw);
      if (raw && typeof raw === "object") {
        const value = (raw as { play?: unknown }).play;
        return value === true || value === "1";
      }
      return false;
    },
  });
  const builtIn = getCharacter(id);
  const hydrated = useCustomStore((s) => s.hydrated);
  const custom = useCustomStore((s) => s.get(id));
  const character = builtIn ?? custom;

  if (isCustomId(id) && !hydrated) {
    return <div className="min-h-dvh bg-background" />;
  }

  if (!character) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
        <h1 className="font-display text-3xl">They already left.</h1>
        <p className="max-w-sm text-muted text-pretty">
          That seat is empty. Pick someone still at the table.
        </p>
        <Button asChild>
          <Link to="/">Back to the roster</Link>
        </Button>
      </main>
    );
  }

  return <ChatThread character={character} startTheater={play} />;
}
