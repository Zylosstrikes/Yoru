import { useEffect, useState } from "react";
import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { ChatThread } from "@/components/chat-thread";
import { getCharacter, type Character } from "@/lib/characters";
import { useCustomStore } from "@/lib/custom-store";
import { isCustomId } from "@/lib/persona";
import { fetchSharedCharacter } from "@/lib/share-client";
import { getStarterCharacter } from "@/lib/starter-pack";
import { toast } from "sonner";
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
  const localCustom = useCustomStore((s) => s.get(id));
  const starter = localCustom ? undefined : getStarterCharacter(id);
  const custom = localCustom ?? starter;
  const adopt = useCustomStore((s) => s.adopt);
  const [shared, setShared] = useState<Character | null>(null);
  // idle -> loading -> done, for custom ids that aren't on this device yet.
  const [lookup, setLookup] = useState<"idle" | "loading" | "done">("idle");
  const missingLocally = isCustomId(id) && hydrated && !custom;

  // A friend opening a share link has nothing in local storage yet, so load
  // the shared character from the server and keep it on this device.
  useEffect(() => {
    if (!missingLocally) return;
    let cancelled = false;
    setLookup("loading");
    void fetchSharedCharacter(id).then((found) => {
      if (cancelled) return;
      if (found) {
        adopt(found);
        setShared(found);
        toast.success(`Imported ${found.name.split(" ")[0]}`, {
          description: "Added to your characters from the shared link.",
        });
      }
      setLookup("done");
    });
    return () => {
      cancelled = true;
    };
  }, [missingLocally, id, adopt]);

  // Opening a starter-pack character directly keeps it in this device's roster.
  useEffect(() => {
    if (hydrated && starter && !localCustom) adopt(starter);
  }, [hydrated, starter, localCustom, adopt]);

  const character = builtIn ?? custom ?? (shared?.id === id ? shared : undefined);

  if (!character && isCustomId(id) && (!hydrated || lookup !== "done")) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center text-foreground">
        {hydrated ? <p className="text-muted">Finding them…</p> : null}
      </main>
    );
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
