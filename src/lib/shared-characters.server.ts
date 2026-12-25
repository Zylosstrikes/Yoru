import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { PersonaSchema } from "./persona";
import { VOICE_OPTIONS } from "./voice";

// Shared custom characters live on disk outside the build output so they
// survive rebuilds and restarts of the Lantern Yoru server.
const SHARE_DIR =
  process.env.YORU_SHARED_DIR || "/workspace/lantern-yoru-host/shared-characters";

export const SHARED_ID = /^u-[a-z0-9]{4,32}$/;
const MAX_PORTRAIT_CHARS = 700_000;
const MAX_SHARED = 5000;
const MAX_PER_HOUR_PER_IP = 30;

const VOICE_IDS = new Set<string>(VOICE_OPTIONS.map((v) => v.id));

const PortraitSchema = z
  .string()
  .max(MAX_PORTRAIT_CHARS)
  .refine(
    (value) =>
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ||
      /^\/characters\/[a-z0-9_-]{1,60}\.(jpg|jpeg|png|webp)$/.test(value),
    "Unsupported portrait.",
  );

export const SharedCharacterSchema = z.object({
  id: z.string().regex(SHARED_ID),
  persona: PersonaSchema,
  portrait: PortraitSchema,
  voiceId: z
    .string()
    .max(24)
    .optional()
    .transform((value) => (value && VOICE_IDS.has(value) ? value : undefined)),
});

export type SharedCharacter = {
  id: string;
  persona: z.infer<typeof PersonaSchema>;
  portrait: string;
  voiceId?: string;
  createdAt: string;
};

function fileFor(id: string) {
  if (!SHARED_ID.test(id)) return null;
  return join(SHARE_DIR, `${id}.json`);
}

export async function readShared(id: string): Promise<SharedCharacter | null> {
  const file = fileFor(id);
  if (!file) return null;
  try {
    const raw = JSON.parse(await readFile(file, "utf8")) as SharedCharacter;
    const parsed = SharedCharacterSchema.safeParse(raw);
    if (!parsed.success) return null;
    return { ...parsed.data, createdAt: typeof raw.createdAt === "string" ? raw.createdAt : "" };
  } catch {
    return null;
  }
}

function sameCharacter(a: SharedCharacter, b: z.infer<typeof SharedCharacterSchema>) {
  return (
    JSON.stringify(a.persona) === JSON.stringify(b.persona) &&
    a.portrait === b.portrait &&
    (a.voiceId ?? "") === (b.voiceId ?? "")
  );
}

function newId() {
  return `u-${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
}

const hits = new Map<string, number[]>();

export function allowShare(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  if (recent.length >= MAX_PER_HOUR_PER_IP) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

export async function saveShared(
  input: z.infer<typeof SharedCharacterSchema>,
): Promise<{ id: string } | { error: string; status: number }> {
  await mkdir(SHARE_DIR, { recursive: true });

  const existing = await readShared(input.id);
  if (existing) {
    // Re-sharing the same character returns the same link; never overwrite
    // someone else's shared character when ids collide.
    if (sameCharacter(existing, input)) return { id: existing.id };
  } else {
    const count = (await readdir(SHARE_DIR)).filter((f) => f.endsWith(".json")).length;
    if (count >= MAX_SHARED) {
      return { error: "Sharing is full right now. Try again later.", status: 507 };
    }
    const record: SharedCharacter = { ...input, createdAt: new Date().toISOString() };
    await writeFile(fileFor(input.id)!, JSON.stringify(record), { flag: "wx" }).catch(async (err) => {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    });
    if (await stat(fileFor(input.id)!).catch(() => null)) return { id: input.id };
  }

  for (let i = 0; i < 5; i++) {
    const id = newId();
    const file = fileFor(id)!;
    try {
      const record: SharedCharacter = { ...input, id, createdAt: new Date().toISOString() };
      await writeFile(file, JSON.stringify(record), { flag: "wx" });
      return { id };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    }
  }
  return { error: "Couldn't make a share link. Try again.", status: 500 };
}
