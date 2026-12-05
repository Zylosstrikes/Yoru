import {
  CHARACTERS,
  characterTags,
  type Character,
} from "./characters";
import { theaterScenes } from "./scenes";
import { pickUpdate } from "./pack1000";

const SEED_KEY = "yoru-shuffle-seed";

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleList<T>(list: T[], seed: number): T[] {
  const next = [...list];
  const rand = mulberry32(seed);
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const a = next[i];
    const b = next[j];
    if (a === undefined || b === undefined) continue;
    next[i] = b;
    next[j] = a;
  }
  return next;
}

export function readShuffleSeed(): number {
  if (typeof sessionStorage === "undefined") return 1;
  const stored = sessionStorage.getItem(SEED_KEY);
  if (stored) {
    const n = Number(stored);
    if (Number.isFinite(n)) return n;
  }
  return writeShuffleSeed();
}

export function writeShuffleSeed(): number {
  const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(SEED_KEY, String(seed));
  }
  return seed;
}

export type HomeRail = {
  id: string;
  title: string;
  characters: Character[];
};

export type HomeFeed = {
  featured: Character[];
  passing: Character[];
  rails: HomeRail[];
  moments: { character: Character; title: string; hook: string }[];
};

const RAIL_SPECS: { id: string; title: string; tag?: string; take: number }[] = [
  { id: "for-you", title: "For you", take: 8 },
  { id: "fight", title: "Sparring tonight", tag: "fight", take: 8 },
  { id: "lounge", title: "After hours", tag: "lounge", take: 8 },
  { id: "hunter", title: "On the hunt", tag: "hunter", take: 8 },
  { id: "city", title: "City night", tag: "city", take: 8 },
  { id: "magic", title: "Strange air", tag: "magic", take: 8 },
  { id: "sea", title: "Out on the water", tag: "sea", take: 6 },
];

export function buildHomeFeed(
  pool: Character[] = CHARACTERS,
  seed = 1,
): HomeFeed {
  const shuffled = shuffleList(pool, seed);
  const featured = shuffled.slice(0, 5);
  const passing = shuffled.slice(0, 14);
  const arrived = pool.filter((c) => ["nyra", "vale", "ivo"].includes(c.id));

  const rails: HomeRail[] = RAIL_SPECS.map((spec, index) => {
    const source = spec.tag
      ? shuffleList(
          pool.filter((c) => characterTags(c).includes(spec.tag!)),
          seed + index + 11,
        )
      : shuffled.filter((c) => !featured.some((f) => f.id === c.id));
    return {
      id: spec.id,
      title: spec.title,
      characters: source.slice(0, spec.take),
    };
  }).filter((rail) => rail.characters.length >= 3);

  if (arrived.length > 0) {
    rails.unshift({ id: "arrived", title: "Just in", characters: arrived });
  }

  const moments = shuffleList(pool, seed + 41)
    .slice(0, 8)
    .map((character, index) => {
      const scene = theaterScenes(character)[0];
      const moment = pickUpdate("moment", seed + index + character.id.length);
      return {
        character,
        title: scene?.title ?? "Tonight",
        hook: moment.line,
      };
    });

  return { featured, passing, rails, moments };
}
