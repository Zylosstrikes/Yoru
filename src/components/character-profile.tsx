import { Link } from "@tanstack/react-router";
import { ArrowLeft, Clapperboard, Film, Heart, Phone, Shirt, Sparkles, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LivePortrait } from "@/components/live-portrait";
import type { Character } from "@/lib/characters";
import { theaterScenes } from "@/lib/scenes";
import { cn } from "@/lib/utils";

export function CharacterProfile({
  character,
  portrait,
  saved,
  onTalk,
  onTheater,
  onVoice,
  onVideo,
  onToggleSave,
  onSoul,
  onCloset,
  onMovie,
  onClip,
}: {
  character: Character;
  portrait?: string;
  saved: boolean;
  onTalk: () => void;
  onTheater: () => void;
  onVoice: () => void;
  onVideo: () => void;
  onToggleSave: () => void;
  onSoul: () => void;
  onCloset: () => void;
  onMovie: () => void;
  onClip: () => void;
}) {
  const first = character.name.split(" ")[0] ?? character.name;
  const scene = theaterScenes(character)[0];
  const src = portrait || character.portrait;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden text-foreground">
      <LivePortrait
        src={src}
        id={`profile-${character.id}`}
        className="pointer-events-none absolute inset-0 size-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-background via-blush/25 to-transparent" />
      <div className="relative z-10 flex items-center px-3 pt-3">
        <Button variant="ghost" size="icon" asChild className="rounded-full bg-background/20">
          <Link to="/" aria-label="Back to roster">
            <ArrowLeft />
          </Link>
        </Button>
      </div>
      <div className="relative z-10 mt-auto flex w-full max-w-3xl flex-col gap-4 px-5 pb-10 pt-8 lg:mx-auto lg:px-10 lg:pb-16">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-5xl leading-none">{first}</h1>
            <p className="mt-1 text-sm text-blush">
              {character.role} · {character.age}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="rounded-full bg-blush/20 text-blush"
            aria-label={saved ? "Unsave" : "Save"}
            aria-pressed={saved}
            onClick={onToggleSave}
          >
            <Heart className={cn("size-4", saved && "fill-blush")} />
          </Button>
        </div>
        <p className="max-w-md text-sm text-pretty">{character.setting}</p>
        <p className="max-w-md line-clamp-4 text-sm text-muted text-pretty">{character.bio}</p>
        {scene ? <p className="text-xs text-subtle">{scene.hook}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="talk-cta h-12 rounded-full px-6 hover:opacity-90" onClick={onTalk}>
            Talk
          </Button>
          <Button type="button" variant="secondary" className="h-12 rounded-full bg-honey/20 px-5 text-honey" onClick={onTheater}>
            <Sparkles className="size-4" />
            Theater
          </Button>
          <Button type="button" variant="secondary" size="icon" className="size-12 rounded-full bg-aqua/20 text-aqua" aria-label="Voice call" onClick={onVoice}>
            <Phone />
          </Button>
          <Button type="button" variant="secondary" size="icon" className="size-12 rounded-full bg-lilac/25 text-lilac" aria-label="Video call" onClick={onVideo}>
            <Video />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" className="h-10 rounded-full bg-sky/20 px-4 text-sky" onClick={onClip}>
            <Clapperboard className="size-4" />
            Clip
          </Button>
          <Button type="button" variant="secondary" className="h-10 rounded-full bg-lilac/20 px-4 text-lilac" onClick={onMovie}>
            <Film className="size-4" />
            Movie
          </Button>
          <Button type="button" variant="secondary" className="h-10 rounded-full bg-blush/20 px-4 text-blush" onClick={onSoul}>
            Soul Cards
          </Button>
          <Button type="button" variant="secondary" className="h-10 rounded-full bg-honey/20 px-4 text-honey" onClick={onCloset}>
            <Shirt className="size-4" />
            Closet
          </Button>
        </div>
      </div>
    </div>
  );
}
