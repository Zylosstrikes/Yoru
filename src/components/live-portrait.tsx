import { liveDelayMs } from "@/lib/live";
import { cn } from "@/lib/utils";

export function LivePortrait({
  src,
  id,
  className,
  mood,
}: {
  src: string;
  id: string;
  className?: string;
  mood?: string;
}) {
  const moving = !mood || mood === "idle";
  return (
    <img
      src={src}
      alt=""
      className={cn("talkie-pic", moving ? "portrait-live" : `mood-${mood}`, className)}
      style={moving ? { animationDelay: `-${liveDelayMs(id)}ms` } : undefined}
    />
  );
}
