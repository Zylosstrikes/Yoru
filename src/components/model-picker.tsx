import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CHAT_MODELS, getChatModel, modelsIn, type ChatModelId } from "@/lib/models";
import { cn } from "@/lib/utils";

export function ModelScreen({
  value,
  onChange,
  onClose,
}: {
  value: ChatModelId;
  onChange: (id: ChatModelId) => void;
  onClose: () => void;
}) {
  const current = getChatModel(value);
  const talkie = modelsIn("talkie");

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background text-foreground">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-background/90 px-3 py-3 backdrop-blur-md">
        <h2 className="font-display text-2xl">Models</h2>
        <Button type="button" variant="ghost" size="icon" className="ml-auto rounded-full" aria-label="Close models" onClick={onClose}>
          <X />
        </Button>
      </div>
      <div className="mx-auto max-w-lg px-4 pb-10 pt-5">
        <button
          type="button"
          onClick={() => {
            onChange("soulful");
            onClose();
          }}
          className="relative block w-full overflow-hidden rounded-2xl text-left"
        >
          <img src={current.image} alt="" className="aspect-[16/9] w-full object-cover object-top" />
          <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-background via-background/50 to-transparent px-4 pb-4 pt-16">
            <span className="block text-xs uppercase tracking-[0.16em] text-muted">Now talking</span>
            <span className="mt-1 block font-display text-3xl">{current.label}</span>
            <span className="mt-1 block text-sm text-muted">{current.blurb}</span>
          </span>
        </button>

        <p className="mt-8 mb-3 text-sm text-muted">Voices</p>
        <div className="grid grid-cols-2 gap-2.5">
          {talkie.map((model) => (
            <button
              key={model.id}
              type="button"
              onClick={() => {
                onChange(model.id);
                onClose();
              }}
              className={cn(
                "overflow-hidden rounded-xl bg-secondary text-left",
                model.id === value && "ring-2 ring-ring",
              )}
            >
              <img src={model.image} alt="" className="aspect-[3/4] w-full object-cover object-[center_18%]" />
              <span className="block px-2.5 py-2">
                <span className="block text-sm font-medium leading-tight">{model.label}</span>
                <span className="block text-xs text-muted">{model.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ModelGrid({
  value,
  onChange,
}: {
  value: ChatModelId;
  onChange: (id: ChatModelId) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 p-2">
      {modelsIn("talkie").map((model) => (
        <button
          key={model.id}
          type="button"
          onClick={() => onChange(model.id)}
          className={cn(
            "relative overflow-hidden rounded-lg text-left",
            model.id === value && "ring-2 ring-ring",
          )}
        >
          <img src={model.image} alt="" className="aspect-[3/4] w-full object-cover object-[center_18%]" />
          <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-background to-transparent px-2 pt-6 pb-1.5">
            <span className="block text-sm font-medium leading-tight">{model.label}</span>
            <span className="block text-xs text-muted">{model.hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function ModelPicker({
  value,
  onChange,
  className,
}: {
  value: ChatModelId;
  onChange: (id: ChatModelId) => void;
  className?: string;
}) {
  const current = CHAT_MODELS.find((model) => model.id === value) ?? CHAT_MODELS[0];

  return (
    <div className={cn("relative", className)}>
      <span className="flex h-11 items-center gap-2 rounded-full pr-3 pl-1 text-sm font-medium text-foreground">
        <img src={current.image} alt="" className="size-8 rounded-full object-cover" />
        {current.label}
      </span>
    </div>
  );
}
