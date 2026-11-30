export type PortraitInput = {
  name: string;
  age: number;
  role: string;
  look: string;
  setting?: string;
};

const FEMME_BASES = [
  "/characters/nyra.jpg",
  "/characters/hana.jpg",
  "/characters/suki.jpg",
  "/characters/rin.jpg",
  "/characters/kira.jpg",
  "/characters/veda.jpg",
  "/characters/nori.jpg",
  "/characters/solene.jpg",
  "/characters/amara.jpg",
  "/characters/dahl.jpg",
  "/characters/yui.jpg",
  "/characters/tessa.jpg",
];

const MASC_BASES = [
  "/characters/hayato.jpg",
  "/characters/kenzo.jpg",
  "/characters/nolen.jpg",
  "/characters/soren.jpg",
  "/characters/len.jpg",
  "/characters/rome.jpg",
  "/characters/katsu.jpg",
  "/characters/reo.jpg",
  "/characters/daichi.jpg",
  "/characters/kai.jpg",
  "/characters/boren.jpg",
  "/characters/ivo.jpg",
];

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function hsl(h: number, s: number, l: number, a = 1) {
  return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}% / ${a})`;
}

function femmeGuess(name: string, look: string, role: string) {
  const t = `${name} ${look} ${role}`.toLowerCase();
  if (/\b(woman|lady|she|her|girl|female|feminine)\b/.test(t)) return true;
  if (/\b(man|he|him|male|guy|masculine|stubble|beard)\b/.test(t)) return false;
  return /[aei]$/i.test(name.trim().split(/\s+/)[0] ?? "");
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("portrait"));
    img.src = src;
  });
}

export async function drawLocalPortrait(input: PortraitInput): Promise<string> {
  const canvas = document.createElement("canvas");
  const w = 640;
  const h = 960;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const seed = hash(`${input.name}|${input.look}|${input.role}|${input.setting ?? ""}`);
  const femme = femmeGuess(input.name, input.look, input.role);
  const bases = femme ? FEMME_BASES : MASC_BASES;
  const src = bases[seed % bases.length] ?? bases[0]!;
  const look = input.look.toLowerCase();
  const setting = (input.setting ?? "").toLowerCase();

  try {
    const img = await loadImage(src);
    const zoom = 1.04 + (seed % 9) / 100;
    const ox = ((seed % 13) - 6) * 2;
    const oy = -20 - (seed % 18);
    const dw = w * zoom;
    const dh = h * zoom;
    ctx.drawImage(img, (w - dw) / 2 + ox, (h - dh) / 2 + oy, dw, dh);
  } catch {
    ctx.fillStyle = hsl(220, 16, 8);
    ctx.fillRect(0, 0, w, h);
  }

  let wash = 230;
  if (/\b(kitchen|baker|warm|gold)\b/.test(`${look} ${setting}`)) wash = 28;
  else if (/\b(club|dj|bar|pink)\b/.test(`${look} ${setting}`)) wash = 320;
  else if (/\b(rain|blue)\b/.test(`${look} ${setting}`)) wash = 210;
  else if (/\b(forest|green)\b/.test(`${look} ${setting}`)) wash = 150;

  ctx.globalCompositeOperation = "soft-light";
  const grade = ctx.createLinearGradient(0, 0, 0, h);
  grade.addColorStop(0, hsl(wash, 35, 42, 0.45));
  grade.addColorStop(0.5, hsl(wash + 12, 20, 28, 0.18));
  grade.addColorStop(1, hsl(wash - 20, 30, 10, 0.55));
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";

  const vignette = ctx.createRadialGradient(w * 0.5, h * 0.38, 40, w * 0.5, h * 0.42, h * 0.72);
  vignette.addColorStop(0, hsl(0, 0, 0, 0));
  vignette.addColorStop(1, hsl(0, 0, 0, 0.46));
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  return canvas.toDataURL("image/jpeg", 0.86);
}
