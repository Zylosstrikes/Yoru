type RecResult = { 0?: { transcript?: string }; isFinal?: boolean };
type RecEvent = { results: ArrayLike<RecResult> };

type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type RecCtor = new () => Rec;

function Rec(): RecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: RecCtor;
    webkitSpeechRecognition?: RecCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canListen() {
  return Rec() !== null;
}

export function listenOnce(): { stop: () => void; done: Promise<string> } {
  const Ctor = Rec();
  if (!Ctor) {
    return { stop: () => undefined, done: Promise.resolve("") };
  }

  const rec = new Ctor();
  rec.lang = "en-US";
  rec.continuous = true;
  rec.interimResults = true;

  let finalText = "";
  let resolve!: (value: string) => void;
  const done = new Promise<string>((res) => {
    resolve = res;
  });
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    resolve(finalText);
  };

  rec.onresult = (event) => {
    let next = "";
    for (let i = 0; i < event.results.length; i += 1) {
      const piece = event.results[i];
      if (piece?.[0]?.transcript) next += `${piece[0].transcript} `;
    }
    finalText = next.trim();
  };
  rec.onerror = finish;
  rec.onend = finish;

  try {
    rec.start();
  } catch {
    finish();
  }

  return {
    stop: () => {
      try {
        rec.stop();
      } catch {
        finish();
      }
    },
    done,
  };
}
