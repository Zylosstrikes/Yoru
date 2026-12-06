import { liveDelayMs } from "@/lib/live";
import { cn } from "@/lib/utils";

export function LivePortrait({
  src,
  id,
  className,
  mood,
  live = false,
  priority = false,
}: {
  src: string;
  id: string;
  className?: string;
  mood?: string;
  live?: boolean;
  priority?: boolean;
}) {
  const moving = live && (!mood || mood === "idle");
  return (
    <img
      src={src}
      alt=""
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      className={cn("talkie-pic", moving ? "portrait-live" : mood && mood !== "idle" ? `mood-${mood}` : "", className)}
      style={moving ? { animationDelay: `-${liveDelayMs(id)}ms` } : undefined}
    />
  );
}
