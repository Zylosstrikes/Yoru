import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AppTabs } from "@/components/app-tabs";
import { CharacterCard } from "@/components/character-card";
import { AuthSlot } from "@/components/auth-slot";
import { CHARACTERS } from "@/lib/characters";
import { useBondStore } from "@/lib/bond-store";
import { bondProgress } from "@/lib/bond";
import { useCustomStore } from "@/lib/custom-store";
import { useFavStore } from "@/lib/fav-store";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useSoulStore } from "@/lib/soul-store";
import { useWalletStore } from "@/lib/wallet-store";
import { UPDATE_COUNT, YORU_UPDATES } from "@/lib/pack1000";
import { useCreatorStore } from "@/lib/creator-store";

export const Route = createFileRoute("/me")({ component: MePage });

function MePage() {
  const { user, isPending } = useCurrentUserState();
  const custom = useCustomStore((s) => s.characters);
  const ids = useFavStore((s) => s.ids);
  const xp = useBondStore((s) => s.xp);
  const gems = useWalletStore((s) => s.gems);
  const earned = useWalletStore((s) => s.earned);
  const cards = useSoulStore((s) => s.cards);
  const adminId = useCreatorStore((s) => s.adminId);
  const admin = Boolean(user && adminId === user.id);
  const [updateQuery, setUpdateQuery] = useState("");
  const updateHits = useMemo(() => {
    const needle = updateQuery.trim().toLowerCase();
    const list = needle
      ? YORU_UPDATES.filter(
          (row) =>
            row.area.includes(needle) ||
            row.title.toLowerCase().includes(needle) ||
            row.line.toLowerCase().includes(needle),
        )
      : YORU_UPDATES;
    return list.slice(0, 30);
  }, [updateQuery]);
  const liked = ids
    .map((id) => custom.find((c) => c.id === id) ?? CHARACTERS.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const bonds = Object.entries(xp)
    .map(([id, value]) => {
      const character = custom.find((c) => c.id === id) ?? CHARACTERS.find((c) => c.id === id);
      if (!character || value <= 0) return null;
      return { character, ...bondProgress(value) };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .sort((a, b) => b.level - a.level)
    .slice(0, 8);
  const desk = custom.map((character) => ({
    character,
    take: earned[character.id] ?? 0,
  }));

  return (
    <main className="min-h-dvh bg-background pb-[calc(7rem+env(safe-area-inset-bottom))] text-foreground">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md">
        <h1 className="font-display text-2xl">Me</h1>
        <div className="ml-auto">
          <AuthSlot />
        </div>
      </header>
      <div className="mx-auto flex max-w-lg flex-col gap-8 px-4 py-6">
        <section className="rounded-xl bg-lilac/15 px-4 py-4">
          <p className="text-xs font-medium tracking-wide text-lilac">{UPDATE_COUNT.toLocaleString()} updates</p>
          <p className="mt-1 text-sm text-muted">
            In chat, gifts, looks, moments, and late scenes. Search the list.
          </p>
          <input
            value={updateQuery}
            onChange={(e) => setUpdateQuery(e.target.value)}
            placeholder="Search updates"
            aria-label="Search updates"
            className="mt-3 h-11 w-full rounded-lg bg-background px-3 text-sm"
          />
          <ul className="mt-3 max-h-52 space-y-2 overflow-y-auto">
            {updateHits.map((row) => (
              <li key={row.id} className="text-sm">
                <span className="text-xs text-lilac">{row.area}</span>
                <p className="text-pretty">{row.line}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl bg-blush/15 px-4 py-4">
          {isPending ? (
            <div className="h-16 rounded-lg bg-background/40" aria-hidden="true" />
          ) : user ? (
            <div className="flex items-center gap-3">
              {user.profileImageUrl ? (
                <img src={user.profileImageUrl} alt="" className="size-12 rounded-full object-cover" />
              ) : (
                <span className="grid size-12 place-items-center rounded-full bg-background text-sm font-medium">
                  {(user.displayName ?? "Y").charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-medium">{user.displayName ?? "Signed in"}</p>
                {admin ? (
                  <p className="text-xs font-medium text-blush">Creator · Admin</p>
                ) : null}
                <p className="truncate text-sm text-muted">{user.primaryEmail ?? "Google"}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted">Account</p>
              <p className="font-display text-3xl">Guest</p>
              <Link
                to="/login"
                className="inline-flex h-11 items-center rounded-full bg-blush px-4 text-sm font-medium text-blush-foreground"
              >
                Sign in with Google
              </Link>
            </div>
          )}
        </section>
        <section className="rounded-xl bg-honey/15 px-4 py-4">
          <p className="text-sm text-honey">Gems</p>
          <p className="font-display text-4xl text-honey">{gems}</p>
          <p className="mt-1 text-xs text-subtle">
            {admin
              ? "Creator admin. Tips on your people pay this account in full."
              : "Earned in chat. Spent on tips and looks."}
          </p>
          <p className="mt-3 text-sm text-lilac">{cards.length} soul cards kept</p>
        </section>
        <section>
          <p className="mb-3 text-sm font-medium text-blush">Saved</p>
          {liked.length === 0 ? (
            <p className="text-sm text-subtle">Heart someone on a card. They wait here.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {liked.map((character) => (
                <CharacterCard key={character.id} character={character} />
              ))}
            </div>
          )}
        </section>
        <section>
          <p className="mb-3 text-sm font-medium text-lilac">Yours</p>
          {custom.length === 0 ? (
            <Link to="/create" className="text-sm underline-offset-4 hover:underline">
              Make a character
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {custom.map((character) => (
                <CharacterCard key={character.id} character={character} />
              ))}
            </div>
          )}
        </section>
        {desk.length > 0 ? (
          <section>
            <p className="mb-3 text-sm font-medium text-honey">Creator desk</p>
            <ul className="space-y-2">
              {desk.map((row) => (
                <li key={row.character.id} className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2">
                  <span className="truncate text-sm">{row.character.name.split(" ")[0]}</span>
                  <span className="text-xs text-muted">{row.take} gems earned</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {bonds.length > 0 ? (
          <section>
            <p className="mb-3 text-sm font-medium text-aqua">Closest</p>
            <ul className="space-y-2">
              {bonds.map((row) => (
                <li key={row.character.id}>
                  <Link
                    to="/c/$id"
                    params={{ id: row.character.id }}
                    className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2"
                  >
                    <span className="truncate text-sm">{row.character.name.split(" ")[0]}</span>
                    <span className="text-xs text-muted">
                      Lv. {row.level} {row.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <AppTabs />
    </main>
  );
}
