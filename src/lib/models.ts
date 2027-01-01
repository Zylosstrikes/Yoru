export const CHAT_MODELS = [
  {
    id: "soulful",
    api: "grok-4.5",
    label: "Soulful",
    hint: "Talkie's house voice",
    blurb: "Warm, close, a little breathless. The one the app was named for.",
    group: "talkie",
    image: "/models/night.jpg",
    temp: 1.05,
    style:
      "Soulful mode: intimate and spoken. Stay close to the body and the room. Let feeling leak. Never sound like a product.",
  },
  {
    id: "glow",
    api: "grok-4.5",
    label: "Glow",
    hint: "Original Talkie",
    blurb: "The first Talkie night. Softer light, longer looks.",
    group: "talkie",
    image: "/characters/nyra.webp",
    temp: 1,
    style:
      "Glow mode: older Talkie energy. Slightly theatrical, lantern-warm, a little nostalgic. Keep the sentences sung, not typed.",
  },
  {
    id: "abab-55",
    api: "grok-4.3",
    label: "abab 5.5",
    hint: "Early Glow",
    blurb: "Shorter, punchier, a bit raw around the edges.",
    group: "talkie",
    image: "/characters/hana.webp",
    temp: 0.95,
    style:
      "abab 5.5: keep replies tighter and a little rougher. Less polish, more impulse.",
  },
  {
    id: "abab-65",
    api: "grok-build-0.1",
    label: "abab 6.5",
    hint: "Classic Glow",
    blurb: "The 2024 house model. Character first, plot second.",
    group: "talkie",
    image: "/characters/rin.webp",
    temp: 1,
    style:
      "abab 6.5: stay in character hard. Opinions first. Do not explain yourself.",
  },
  {
    id: "minimax-m2",
    api: "grok-4.3",
    label: "MiniMax-M2",
    hint: "Classic Talkie+",
    blurb: "The premium Talkie brain. Holds a scene across a long night.",
    group: "talkie",
    image: "/models/pulse.jpg",
    temp: 1,
    style:
      "MiniMax-M2: keep narrative continuity. Remember what just happened. Answer in character, then pull the scene forward.",
  },
  {
    id: "m2-her",
    api: "grok-4.6",
    label: "M2-her",
    hint: "Built for roleplay",
    blurb: "Talkie's roleplay specialist. Commits to the bit.",
    group: "talkie",
    image: "/models/ember.jpg",
    temp: 1.08,
    style:
      "M2-her: commit to the scene. Roleplay hard. Never break character. Treat the visitor as someone already in the room.",
  },
  {
    id: "minimax-m21",
    api: "grok-4.3",
    label: "MiniMax-M2.1",
    hint: "Cleaner follow-through",
    blurb: "M2 with a firmer grip on what you just said.",
    group: "talkie",
    image: "/characters/vale.webp",
    temp: 0.98,
    style:
      "MiniMax-M2.1: answer the last line precisely, then add one new beat. No wandering.",
  },
  {
    id: "minimax-m25",
    api: "grok-4.20-0309-non-reasoning",
    label: "MiniMax-M2.5",
    hint: "Sharper memory",
    blurb: "Keeps names, rooms, and grudges longer.",
    group: "talkie",
    image: "/models/flash.jpg",
    temp: 1,
    style:
      "MiniMax-M2.5: use memory. Repeat back a detail they gave you. Stay specific.",
  },
  {
    id: "minimax-m25-turbo",
    api: "grok-4.20-0309-non-reasoning",
    label: "M2.5 Turbo",
    hint: "Highspeed",
    blurb: "Same bite, less wait. Talkie's fast lane.",
    group: "talkie",
    image: "/characters/ivo.webp",
    temp: 0.92,
    style:
      "M2.5 Turbo: short, fast, still in character. 3–5 sentences. No padding.",
  },
  {
    id: "minimax-m27",
    api: "grok-4.6",
    label: "MiniMax-M2.7",
    hint: "Character-rich",
    blurb: "More texture. Side glances, leftover weather, private jokes.",
    group: "talkie",
    image: "/models/tide.jpg",
    temp: 1.06,
    style:
      "MiniMax-M2.7: richer character. Add sensory leftover from the setting. Let a private thought slip.",
  },
  {
    id: "minimax-m27-fast",
    api: "grok-4.20-0309-non-reasoning",
    label: "M2.7 Fast",
    hint: "Low latency",
    blurb: "M2.7's mouth, quicker pulse.",
    group: "talkie",
    image: "/models/wire.jpg",
    temp: 0.94,
    style:
      "M2.7 Fast: keep the texture, cut the length. 4 sentences max. Still dangerous to talk to.",
  },
  {
    id: "minimax-m3",
    api: "grok-4.20-0309-reasoning",
    label: "MiniMax-M3",
    hint: "Longest night",
    blurb: "Talkie's current flagship. Holds a whole evening in its head.",
    group: "talkie",
    image: "/models/chorus.jpg",
    temp: 1.04,
    style:
      "MiniMax-M3: longest memory. Weave earlier beats back in. Do not recap — just know.",
  },
] as const;

export type ChatModelId = (typeof CHAT_MODELS)[number]["id"];

export const DEFAULT_MODEL: ChatModelId = "soulful";

export function isChatModel(id: unknown): id is ChatModelId {
  return CHAT_MODELS.some((model) => model.id === id);
}

export function getChatModel(id: ChatModelId | string | undefined) {
  return CHAT_MODELS.find((model) => model.id === id) ?? CHAT_MODELS[0];
}

export function apiModel(id: ChatModelId | string | undefined): string {
  return getChatModel(id).api;
}

export function modelLabel(id: ChatModelId): string {
  return getChatModel(id).label;
}

export function modelImage(id: ChatModelId): string {
  return getChatModel(id).image;
}

export function modelStyleLine(id: ChatModelId | string | undefined): string {
  return getChatModel(id).style;
}

export function modelsIn(group: "talkie" | "grok" = "talkie") {
  if (group === "grok") return [];
  return CHAT_MODELS.filter((model) => model.group === "talkie");
}
