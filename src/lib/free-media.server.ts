/**
 * Free media backends for Lantern Yoru (voice replies, speech-to-text, pictures).
 *
 *  - TTS: Gemini free-tier speech generation (GEMINI_API_KEY), returned as MP3.
 *  - STT: Gemini free-tier audio understanding (GEMINI_API_KEY).
 *  - Pictures: FLUX.1-schnell on its free Hugging Face ZeroGPU Space (no watermark),
 *    then Pollinations (keyless) as a fallback, with its corner logo cropped off.
 * The old xAI endpoints are out of credits.
 */
import { spawn } from "node:child_process";

const TTS_MODELS = ["gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview"];
const STT_MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest", "gemini-3.5-flash"];

/** Lantern voice ids -> distinct Gemini prebuilt voices. */
const GEMINI_VOICES: Record<string, string> = {
  ara: "Aoede",
  eve: "Kore",
  luna: "Leda",
  iris: "Zephyr",
  carina: "Autonoe",
  leo: "Puck",
  rex: "Fenrir",
  orion: "Charon",
  lux: "Orus",
  atlas: "Iapetus",
};

function geminiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() ?? "";
}

function run(
  cmd: string,
  args: string[],
  input: Buffer,
  timeoutMs: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`${cmd} timed out`));
    }, timeoutMs);
    child.stdout.on("data", (d: Buffer) => out.push(d));
    child.stderr.on("data", (d: Buffer) => err.push(d));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(Buffer.concat(out));
      else reject(new Error(`${cmd} exited ${code}: ${Buffer.concat(err).toString().slice(0, 200)}`));
    });
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}

function pcmToWav(pcm: Buffer, rate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export type AudioOut = { data: Buffer; type: string };

/** Speaks text with a free Gemini voice. Returns MP3 (or WAV if MP3 encoding is unavailable). */
export async function freeTts(text: string, voiceId?: string): Promise<AudioOut | null> {
  const key = geminiKey();
  if (!key) return null;
  const voiceName = GEMINI_VOICES[(voiceId ?? "eve").toLowerCase()] ?? "Kore";
  for (const model of TTS_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          signal: AbortSignal.timeout(20000),
          body: JSON.stringify({
            contents: [{ parts: [{ text }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
            },
          }),
        },
      );
      if (!res.ok) continue;
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
      };
      const inline = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!inline?.data) continue;
      const raw = Buffer.from(inline.data, "base64");
      const mime = (inline.mimeType ?? "").toLowerCase();
      if (mime.includes("wav") || mime.includes("mpeg") || mime.includes("mp3")) {
        return { data: raw, type: mime.includes("wav") ? "audio/wav" : "audio/mpeg" };
      }
      const rate = Number(/rate=(\d+)/.exec(mime)?.[1] ?? 24000);
      try {
        const mp3 = await run(
          "ffmpeg",
          ["-loglevel", "error", "-f", "s16le", "-ar", String(rate), "-ac", "1", "-i", "pipe:0",
            "-codec:a", "libmp3lame", "-b:a", "96k", "-f", "mp3", "pipe:1"],
          raw,
          15000,
        );
        if (mp3.length > 64) return { data: mp3, type: "audio/mpeg" };
      } catch {
        /* fall back to WAV */
      }
      return { data: pcmToWav(raw, rate), type: "audio/wav" };
    } catch {
      /* try the next TTS model */
    }
  }
  return null;
}

function audioMime(file: File): string {
  const t = (file.type || "").split(";")[0].trim().toLowerCase();
  if (t.startsWith("audio/") || t.startsWith("video/webm")) return t === "video/webm" ? "audio/webm" : t;
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".ogg")) return "audio/ogg";
  if (name.endsWith(".mp3")) return "audio/mp3";
  if (name.endsWith(".wav")) return "audio/wav";
  if (name.endsWith(".m4a") || name.endsWith(".mp4")) return "audio/mp4";
  return "audio/webm";
}

/** Transcribes a short voice clip with Gemini. Returns "" when nothing was heard, null on failure. */
export async function freeStt(file: File): Promise<string | null> {
  const key = geminiKey();
  if (!key) return null;
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const mimeType = audioMime(file);
  let sawEmpty = false;
  for (const model of STT_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: "Transcribe this audio exactly as spoken, in the language spoken. Output only the transcript text, with normal punctuation and nothing else. If there is no intelligible speech, output exactly: [NO_SPEECH]",
                  },
                  { inlineData: { mimeType, data } },
                ],
              },
            ],
            generationConfig: { temperature: 0 },
          }),
        },
      );
      if (!res.ok) continue;
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      };
      const text = (json.candidates?.[0]?.content?.parts ?? [])
        .filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("")
        .trim()
        .replace(/^["']|["']$/g, "")
        .trim();
      if (!text || /\[NO_SPEECH\]/i.test(text)) {
        sawEmpty = true;
        continue;
      }
      return text;
    } catch {
      /* try the next model */
    }
  }
  return sawEmpty ? "" : null;
}

export type PictureOut = { data: Buffer; type: string; source: string };

const FLUX_PY = `
import sys, json, shutil
from gradio_client import Client
req = json.loads(sys.stdin.read())
c = Client("black-forest-labs/FLUX.1-schnell", verbose=False)
res = c.predict(prompt=req["prompt"], seed=0, randomize_seed=True, width=req["w"], height=req["h"], num_inference_steps=4, api_name="/infer")
first = res[0] if isinstance(res, (list, tuple)) else res
p = first.get("path") if isinstance(first, dict) else first
with open(p, "rb") as f:
    sys.stdout.buffer.write(f.read())
`;

function sniff(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50) return "image/png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

async function fluxSpace(prompt: string, w: number, h: number): Promise<PictureOut | null> {
  try {
    const data = await run("python3", ["-c", FLUX_PY], Buffer.from(JSON.stringify({ prompt, w, h })), 60000);
    const type = sniff(data);
    return type ? { data, type, source: "flux-space" } : null;
  } catch {
    return null;
  }
}

async function pollinations(prompt: string, w: number, h: number): Promise<PictureOut | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const seed = Math.floor(Math.random() * 1_000_000_000);
      const url =
        "https://image.pollinations.ai/prompt/" +
        encodeURIComponent(prompt.slice(0, 1500)) +
        `?width=${w}&height=${h}&nologo=true&seed=${seed}`;
      const res = await fetch(url, {
        headers: { "User-Agent": "LanternYoru/1.0" },
        signal: AbortSignal.timeout(attempt === 0 ? 40000 : 60000),
      });
      if (res.status === 402 || res.status === 429) {
        // Free tier allows about one image every 45 seconds per network.
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 12000));
          continue;
        }
        return null;
      }
      if (!res.ok) return null;
      const data = Buffer.from(await res.arrayBuffer());
      if (!sniff(data)) return null;
      // The free endpoint stamps a small logo in the bottom-right corner; crop that strip off.
      try {
        const cropped = await run(
          "ffmpeg",
          ["-loglevel", "error", "-i", "pipe:0", "-vf", "crop=iw:ih-44", "-q:v", "3",
            "-f", "image2", "-vcodec", "mjpeg", "pipe:1"],
          data,
          15000,
        );
        if (sniff(cropped) === "image/jpeg") return { data: cropped, type: "image/jpeg", source: "pollinations" };
      } catch {
        /* keep the original if cropping fails */
      }
      return { data, type: sniff(data) ?? "image/jpeg", source: "pollinations" };
    } catch {
      /* retry once */
    }
  }
  return null;
}

/** Makes a picture with free providers. Returns null when every provider failed. */
export async function freePicture(prompt: string, w = 512, h = 768): Promise<PictureOut | null> {
  const clean = prompt.replace(/\s+/g, " ").trim();
  return (await fluxSpace(clean, w, h)) ?? (await pollinations(clean, w, h));
}

export function toDataUrl(pic: PictureOut): string {
  return `data:${pic.type};base64,${pic.data.toString("base64")}`;
}
