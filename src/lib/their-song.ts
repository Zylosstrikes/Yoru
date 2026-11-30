import { isNightAudioWanted, startNightAudio, stopNightAudio } from "./night-audio";

type SongHandle = {
  ctx: AudioContext;
  sources: AudioScheduledSourceNode[];
  timer: number;
};

let song: SongHandle | null = null;

function noise(ctx: AudioContext, seconds: number) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function stopSong() {
  if (!song) return;
  window.clearTimeout(song.timer);
  song.sources.forEach((s) => {
    try {
      s.stop();
    } catch {
      /* already stopped */
    }
  });
  void song.ctx.close();
  song = null;
  if (isNightAudioWanted()) startNightAudio();
}

export function playSong(mood: "night" | "pulse" | "rain" | "warm", seed: number, seconds = 12) {
  stopSong();
  stopNightAudio();
  const ctx = new AudioContext({ latencyHint: "playback" });
  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(ctx.destination);
  master.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.4);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = mood === "pulse" ? 900 : mood === "warm" ? 620 : 480;
  filter.connect(master);

  const roots =
    mood === "pulse"
      ? [146.83, 196, 220, 293.66]
      : mood === "rain"
        ? [130.81, 155.56, 196, 233.08]
        : mood === "warm"
          ? [174.61, 220, 261.63, 329.63]
          : [110, 164.81, 196, 246.94];

  const sources: AudioScheduledSourceNode[] = [];
  roots.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = i === 0 ? "sine" : "triangle";
    osc.frequency.value = freq * (1 + ((seed >> i) % 5) * 0.002);
    g.gain.value = i === 0 ? 0.22 : 0.08;
    osc.connect(g);
    g.connect(filter);
    osc.start();
    sources.push(osc);
  });

  if (mood === "rain" || mood === "night") {
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx, 2);
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = mood === "rain" ? 0.045 : 0.02;
    src.connect(g);
    g.connect(master);
    src.start();
    sources.push(src);
  }

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = mood === "pulse" ? 0.28 : 0.08;
  lfoGain.gain.value = mood === "pulse" ? 90 : 40;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
  sources.push(lfo);

  const timer = window.setTimeout(() => {
    master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    window.setTimeout(stopSong, 900);
  }, seconds * 1000);

  song = { ctx, sources, timer };
}
