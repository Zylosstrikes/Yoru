import { speakable } from "./voice";

export function pickRecorderMime() {
  if (typeof MediaRecorder === "undefined") return undefined;
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return options.find((type) => MediaRecorder.isTypeSupported(type));
}

function pickBrowserVoice(voiceId: string) {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  if (voices.length === 0) return null;
  const femme = /ara|eve|luna|iris|carina|lux/.test(voiceId);
  const scored = voices.map((voice) => {
    const name = voice.name.toLowerCase();
    let score = 0;
    if (voice.lang.toLowerCase().startsWith("en")) score += 4;
    if (femme && /female|woman|girl|samantha|victoria|zira|karen|moira/.test(name)) score += 3;
    if (!femme && /male|man|david|daniel|fred|alex|george/.test(name)) score += 3;
    return { voice, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice ?? voices[0] ?? null;
}

function waitForVoices() {
  return new Promise<void>((resolve) => {
    if (!window.speechSynthesis) {
      resolve();
      return;
    }
    if (window.speechSynthesis.getVoices().length > 0) {
      resolve();
      return;
    }
    const done = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", done);
      resolve();
    };
    window.speechSynthesis.addEventListener("voiceschanged", done);
    window.setTimeout(done, 600);
  });
}

function playBrowserTts(text: string, voiceId: string, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (!window.speechSynthesis) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickBrowserVoice(voiceId);
    if (voice) utter.voice = voice;
    utter.rate = 0.96;
    utter.pitch = /ara|eve|luna|iris|carina/.test(voiceId) ? 1.05 : 0.92;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      utter.onend = null;
      utter.onerror = null;
      window.clearTimeout(watch);
      resolve();
    };
    const watch = window.setTimeout(finish, Math.min(12000, 1600 + text.length * 40));
    utter.onend = finish;
    utter.onerror = finish;
    if (signal.aborted) {
      finish();
      return;
    }
    signal.addEventListener(
      "abort",
      () => {
        window.speechSynthesis.cancel();
        finish();
      },
      { once: true },
    );
    try {
      window.speechSynthesis.speak(utter);
    } catch {
      finish();
    }
  });
}

export async function playTts(text: string, voiceId: string, signal: AbortSignal) {
  const spoken = speakable(text);
  if (!spoken) return;
  try {
    const timeout = AbortSignal.timeout(20000);
    const combined =
      typeof AbortSignal.any === "function" ? AbortSignal.any([signal, timeout]) : timeout;
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: combined,
      body: JSON.stringify({ text: spoken, voiceId }),
    });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 64) {
        const url = URL.createObjectURL(blob);
        try {
          await new Promise<void>((resolve) => {
            const audio = new Audio(url);
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              audio.pause();
              audio.removeEventListener("ended", finish);
              audio.removeEventListener("error", finish);
              window.clearTimeout(watch);
              resolve();
            };
            const watch = window.setTimeout(finish, Math.min(14000, 1600 + spoken.length * 40));
            audio.addEventListener("ended", finish);
            audio.addEventListener("error", finish);
            if (signal.aborted) {
              finish();
              return;
            }
            signal.addEventListener("abort", finish, { once: true });
            void audio.play().catch(finish);
          });
          return;
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    }
  } catch {
    if (signal.aborted) return;
  }
  await waitForVoices();
  if (signal.aborted) return;
  await playBrowserTts(spoken, voiceId, signal);
}

export function callGreeting(text: string) {
  const parts = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  return parts.slice(0, 2).join(" ");
}
