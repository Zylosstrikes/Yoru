import { Link, createFileRoute } from "@tanstack/react-router";
import { GroupThread } from "@/components/group-thread";
import { Button } from "@/components/ui/button";
import { useCustomStore } from "@/lib/custom-store";
import { charactersFromIds, parseGroupIds } from "@/lib/group";

export const Route = createFileRoute("/g/$ids")({
  component: GroupPage,
});

function GroupPage() {
  const { ids } = Route.useParams();
  const custom = useCustomStore((s) => s.characters);
  const members = charactersFromIds(parseGroupIds(ids), custom);

  if (members.length < 2) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
        <h1 className="font-display text-3xl">Need more than one.</h1>
        <p className="max-w-sm text-muted">Pick at least two people for a group.</p>
        <Button asChild>
          <Link to="/group">Back</Link>
        </Button>
      </main>
    );
  }

  return <GroupThread members={members} />;
}
