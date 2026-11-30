import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Character } from "@/lib/characters";
import { theirPhone } from "@/lib/their-phone";

export function TheirPhone({
  character,
  onClose,
}: {
  character: Character;
  onClose: () => void;
}) {
  const phone = theirPhone(character);
  const first = character.name.split(" ")[0] ?? character.name;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-background/70 p-4 sm:items-center">
      <div className="w-full max-w-sm overflow-hidden rounded-xl bg-card shadow-[var(--shadow-border)]">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-xs text-muted">Their phone</p>
            <p className="font-display text-2xl leading-none">{first}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
        <div className="px-4 pb-4">
          <div className="rounded-lg bg-secondary px-3 py-2">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{phone.time}</span>
              <span>{phone.battery}%</span>
            </div>
            <p className="mt-2 text-sm text-pretty">{phone.lock}</p>
            <p className="text-xs text-subtle">{phone.status}</p>
          </div>
          <p className="mt-4 mb-2 text-xs text-muted">Messages</p>
          <ul className="space-y-2">
            {phone.messages.map((row) => (
              <li key={row.from} className="rounded-lg bg-secondary px-3 py-2">
                <p className="text-xs text-muted">{row.from}</p>
                <p className="text-sm text-pretty">{row.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 mb-2 text-xs text-muted">Notes</p>
          <ul className="space-y-2">
            {phone.notes.map((note) => (
              <li key={note} className="text-sm text-pretty text-muted">
                {note}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
