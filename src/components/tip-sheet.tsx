import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Character } from "@/lib/characters";
import { TIPS, useWalletStore } from "@/lib/wallet-store";

export function TipSheet({
  character,
  onClose,
  onTipped,
}: {
  character: Character;
  onClose: () => void;
  onTipped: (label: string, amount: number) => void;
}) {
  const gems = useWalletStore((s) => s.gems);
  const tip = useWalletStore((s) => s.tip);
  const first = character.name.split(" ")[0] ?? character.name;

  function pay(amount: number, label: string) {
    const err = tip(character.id, amount, Boolean(character.custom));
    if (err) {
      toast.error(err);
      return;
    }
    onTipped(label, amount);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-background/60 text-foreground backdrop-blur-sm">
      <div className="w-full rounded-t-2xl bg-card px-4 pb-8 pt-4 shadow-[var(--shadow-border)]">
        <div className="flex items-center">
          <h2 className="font-display text-2xl">Tip {first}</h2>
          <Button type="button" variant="ghost" size="icon" className="ml-auto rounded-full" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted">You have {gems} gems. {character.custom ? "The full tip goes to their creator." : "The house keeps a cut."}</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {TIPS.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => pay(row.amount, row.label)}
              className="rounded-xl bg-secondary px-2 py-4 text-center"
            >
              <span className="block font-medium">{row.label}</span>
              <span className="mt-1 block text-xs text-muted">{row.amount} gems</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
