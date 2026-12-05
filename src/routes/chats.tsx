import { Link, createFileRoute } from "@tanstack/react-router";
import { AppTabs } from "@/components/app-tabs";
import { LivePortrait } from "@/components/live-portrait";
import { CHARACTERS } from "@/lib/characters";
import { useChatStore } from "@/lib/chat-store";
import { useCustomStore } from "@/lib/custom-store";

export const Route = createFileRoute("/chats")({ component: ChatsPage });

function ChatsPage() {
  const hydrated = useChatStore((s) => s.hydrated);
  const threads = useChatStore((s) => s.threads);
  const touched = useChatStore((s) => s.touched);
  const custom = useCustomStore((s) => s.characters);
  const roster = [...custom, ...CHARACTERS];
  const rows = roster
    .map((character) => {
      const thread = threads[character.id] ?? [];
      if (!thread.some((m) => m.role === "user")) return null;
      const last = [...thread].reverse().find((m) => m.content.trim());
      return {
        character,
        last: last?.content ?? "",
        at: touched[character.id] ?? 0,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .sort((a, b) => b.at - a.at);

  return (
    <main className="min-h-dvh bg-background pb-[calc(7rem+env(safe-area-inset-bottom))] text-foreground">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md">
        <h1 className="font-display text-2xl">Chats</h1>
        <Link to="/group" className="text-sm underline-offset-4 hover:underline">
          New group
        </Link>
      </header>
      <div className="mx-auto max-w-lg">
        {!hydrated ? (
          <div className="space-y-3 px-4 py-6" aria-hidden="true">
            <div className="h-16 rounded-lg bg-secondary" />
            <div className="h-16 rounded-lg bg-secondary" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-muted">No threads yet. Pick someone and stay.</p>
            <Link to="/" className="mt-4 inline-block text-sm underline-offset-4 hover:underline">
              Discover
            </Link>
          </div>
        ) : (
          <ul>
            {rows.map(({ character, last }) => (
              <li key={character.id}>
                <Link
                  to="/c/$id"
                  params={{ id: character.id }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-secondary"
                >
                  <LivePortrait
                    src={character.portrait}
                    id={`chat-${character.id}`}
                    className="size-14 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{character.name.split(" ")[0]}</p>
                    <p className="truncate text-sm text-muted">{last}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <AppTabs />
    </main>
  );
}
