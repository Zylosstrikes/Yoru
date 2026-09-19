type NightHandle = {
  ctx: AudioContext;
  master: GainNode;
  nodes: AudioNode[];
  sources: AudioScheduledSourceNode[];
  hatNoise: AudioBuffer;
  vinylNoise: AudioBuffer;
  timer: number | null;
  nextBeat: number;
  step: number;
};

let handle: NightHandle | null = null;
let wanted = false;

const BPM = 68;
const BEAT = 60 / BPM;
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440];

function ensure(): NightHandle {
  if (handle) return handle;
  const ctx = new AudioContext({ latencyHint: "playback" });
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  handle = {
    ctx,
    master,
    nodes: [master],
    sources: [],
    hatNoise: noiseBuffer(ctx, 0.12),
    vinylNoise: noiseBuffer(ctx, 3),
    timer: null,
    nextBeat: 0,
    step: 0,
  };
  return handle;
}

function noiseBuffer(ctx: AudioContext, seconds = 2) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function connectGain(ctx: AudioContext, parent: AudioNode, value: number) {
  const g = ctx.createGain();
  g.gain.value = value;
  g.connect(parent);
  return g;
}

function startPad(h: NightHandle) {
  const { ctx, master } = h;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  filter.Q.value = 0.7;
  const padGain = connectGain(ctx, master, 0.07);
  filter.connect(padGain);

  const freqs = [110, 164.81, 220 * 1.005];
  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? "sine" : "triangle";
    osc.frequency.value = freq;
    osc.connect(filter);
    osc.start();
    h.sources.push(osc);
  });

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
  h.sources.push(lfo);
  h.nodes.push(filter, padGain, lfoGain);
}

function startVinyl(h: NightHandle) {
  const { ctx, master } = h;
  const src = ctx.createBufferSource();
  src.buffer = h.vinylNoise;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 900;
  const gain = connectGain(ctx, master, 0.018);
  src.connect(filter);
  filter.connect(gain);
  src.start();
  h.sources.push(src);
  h.nodes.push(filter, gain);
}

function hitKick(h: NightHandle, when: number) {
  const { ctx, master } = h;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(92, when);
  osc.frequency.exponentialRampToValueAtTime(42, when + 0.18);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.16, when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
  osc.connect(gain);
  gain.connect(master);
  osc.start(when);
  osc.stop(when + 0.3);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
}

function hitHat(h: NightHandle, when: number, accent: boolean) {
  const { ctx, master } = h;
  const src = ctx.createBufferSource();
  src.buffer = h.hatNoise;
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 6000;
  const gain = ctx.createGain();
  const peak = accent ? 0.045 : 0.02;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(when);
  src.stop(when + 0.08);
  src.onended = () => {
    src.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
}

function hitNote(h: NightHandle, when: number, freq: number, beats: number) {
  const { ctx, master } = h;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  filter.type = "lowpass";
  filter.frequency.value = 1400;
  const dur = beats * BEAT;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.09, when + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  osc.start(when);
  osc.stop(when + dur + 0.05);
  osc.onended = () => {
    osc.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
}

const MELODY: Array<{ degree: number; beats: number } | null> = [
  { degree: 0, beats: 2 },
  null,
  { degree: 2, beats: 1 },
  { degree: 4, beats: 2 },
  null,
  { degree: 3, beats: 1 },
  { degree: 2, beats: 2 },
  { degree: 0, beats: 2 },
  null,
  { degree: 4, beats: 1 },
  { degree: 5, beats: 2 },
  { degree: 4, beats: 1 },
  { degree: 2, beats: 2 },
  null,
];

function schedule(h: NightHandle) {
  if (!wanted) return;
  const { ctx } = h;
  const horizon = ctx.currentTime + 1.25;
  while (h.nextBeat < horizon) {
    const when = h.nextBeat;
    const beatInBar = h.step % 8;
    if (beatInBar === 0 || beatInBar === 4) hitKick(h, when);
    if (beatInBar % 2 === 1) hitHat(h, when, beatInBar === 3);
    else hitHat(h, when, false);

    const motif = MELODY[h.step % MELODY.length];
    if (motif) {
      const freq = SCALE[motif.degree] ?? 220;
      const wobble = 1 + ((h.step * 17) % 5) * 0.001;
      hitNote(h, when, freq * wobble, motif.beats);
    }

    h.nextBeat += BEAT;
    h.step += 1;
  }
  h.timer = window.setTimeout(() => schedule(h), 400);
}

export function unlockNightAudio() {
  const h = ensure();
  if (h.ctx.state === "suspended") {
    void h.ctx.resume();
  }
}

export function startNightAudio() {
  wanted = true;
  const h = ensure();
  if (h.ctx.state === "suspended") void h.ctx.resume();
  if (h.sources.length === 0) {
    startPad(h);
    startVinyl(h);
    h.nextBeat = h.ctx.currentTime + 0.08;
    h.step = 0;
  }
  h.master.gain.cancelScheduledValues(h.ctx.currentTime);
  h.master.gain.setTargetAtTime(0.55, h.ctx.currentTime, 0.35);
  if (h.timer == null) schedule(h);
}

export function stopNightAudio() {
  wanted = false;
  if (!handle) return;
  const h = handle;
  h.master.gain.cancelScheduledValues(h.ctx.currentTime);
  h.master.gain.setTargetAtTime(0, h.ctx.currentTime, 0.12);
  if (h.timer != null) {
    window.clearTimeout(h.timer);
    h.timer = null;
  }
}

export function suspendNightAudio() {
  if (handle && handle.ctx.state === "running") {
    void handle.ctx.suspend();
  }
}

export function resumeNightAudio() {
  if (!wanted || !handle) return;
  if (handle.ctx.state === "suspended") void handle.ctx.resume();
}

export function isNightAudioWanted() {
  return wanted;
}
