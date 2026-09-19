import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  resumeNightAudio,
  startNightAudio,
  stopNightAudio,
  suspendNightAudio,
  unlockNightAudio,
} from "@/lib/night-audio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PREF_KEY = "yoru-music";

type NightAudioValue = {
  muted: boolean;
  armed: boolean;
  toggle: () => void;
};

const NightAudioContext = createContext<NightAudioValue | null>(null);

export function NightAudioProvider({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState(false);
  const [armed, setArmed] = useState(false);
  const mutedRef = useRef(false);

  useEffect(() => {
    const pref = localStorage.getItem(PREF_KEY);
    const startMuted = pref === "off";
    mutedRef.current = startMuted;
    setMuted(startMuted);

    const onFirst = () => {
      unlockNightAudio();
      if (!mutedRef.current) {
        startNightAudio();
        setArmed(true);
      }
    };
    window.addEventListener("pointerdown", onFirst, { once: true });

    const onVis = () => {
      if (document.hidden) suspendNightAudio();
      else if (!mutedRef.current) resumeNightAudio();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.removeEventListener("pointerdown", onFirst);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const toggle = useCallback(() => {
    unlockNightAudio();
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    localStorage.setItem(PREF_KEY, next ? "off" : "on");
    if (next) {
      stopNightAudio();
      setArmed(false);
    } else {
      startNightAudio();
      setArmed(true);
    }
  }, []);

  return (
    <NightAudioContext.Provider value={{ muted, armed, toggle }}>
      {children}
    </NightAudioContext.Provider>
  );
}

export function useNightAudio() {
  const value = useContext(NightAudioContext);
  if (!value) {
    throw new Error("NightAudioProvider missing");
  }
  return value;
}

export function MusicToggle({ className }: { className?: string }) {
  const { muted, armed, toggle } = useNightAudio();
  const label = muted ? "Play night mix" : armed ? "Mute night mix" : "Play night mix";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={!muted}
      onClick={toggle}
      className={cn(
        "relative shrink-0 rounded-full",
        !armed && !muted && "music-wait",
        className,
      )}
    >
      {muted ? <VolumeX /> : <Volume2 />}
    </Button>
  );
}
