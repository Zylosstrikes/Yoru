import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Character } from "@/lib/characters";
import { useSoulStore } from "@/lib/soul-store";

export function SoulCards({ character, onClose }: { character: Character; onClose: () => void }) {
  const seed = useSoulStore((s) => s.seed);
  const pin = useSoulStore((s) => s.pin);
  const forget = useSoulStore((s) => s.forget);
  const all = useSoulStore((s) => s.cards);
  const cards = all.filter((c) => c.characterId === character.id);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    seed(character);
  }, [character, seed]);

  const first = character.name.split(" ")[0] ?? character.name;

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-background/95 text-foreground backdrop-blur-md">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pb-10 pt-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-3xl">Soul Cards</h2>
          <Button type="button" variant="ghost" size="icon" className="ml-auto rounded-full" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted">What {first} remembers about you and the story. Pinned cards are sent with every reply, call, and group chat.</p>
        <div className="mt-5 flex flex-col gap-3">
          {cards.map((card) => (
            <article key={card.id} className="soul-card rounded-xl p-4">
              <div className="flex items-start gap-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{card.kind}</p>
                {card.kind !== "lore" ? (
                  <button type="button" className="ml-auto text-xs text-muted" onClick={() => forget(card.id)}>
                    Forget
                  </button>
                ) : null}
              </div>
              <h3 className="mt-2 font-display text-2xl">{card.title}</h3>
              <p className="mt-2 text-sm text-pretty">{card.body}</p>
            </article>
          ))}
        </div>
        <form
          className="mt-6 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            pin(character.id, title, body);
            setTitle("");
            setBody("");
          }}
        >
          <p className="text-sm text-muted">Pin a card</p>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" maxLength={28} />
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="What they should never drop." rows={3} maxLength={180} />
          <Button type="submit" className="rounded-full" disabled={!body.trim()}>
            Pin
          </Button>
        </form>
      </div>
    </div>
  );
}
