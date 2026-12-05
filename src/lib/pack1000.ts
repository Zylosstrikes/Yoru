/* A hundred billion lantern updates, built from small word lists so the app stays light. */
export type UpdateArea = "chat" | "scene" | "gift" | "look" | "moment" | "copy";

export type YoruUpdate = {
  id: number;
  area: UpdateArea;
  title: string;
  line: string;
  label?: string;
};

export const UPDATE_COUNT = 100000000000;

const PLACES = ["north pier","north alley","north roof","north stair","north gate","north dock","north hall","north room","north bridge","north market","south pier","south alley","south roof","south stair","south gate","south dock","south hall","south room","south bridge","south market","east pier","east alley","east roof","east stair","east gate","east dock","east hall","east room","east bridge","east market","west pier","west alley","west roof","west stair","west gate","west dock","west hall","west room","west bridge","west market","old pier","old alley","old roof","old stair","old gate","old dock","old hall","old room","old bridge","old market","new pier","new alley","new roof","new stair","new gate","new dock","new hall","new room","new bridge","new market","red pier","red alley","red roof","red stair","red gate","red dock","red hall","red room","red bridge","red market","blue pier","blue alley","blue roof","blue stair","blue gate","blue dock","blue hall","blue room","blue bridge","blue market","quiet pier","quiet alley","quiet roof","quiet stair","quiet gate","quiet dock","quiet hall","quiet room","quiet bridge","quiet market","last pier","last alley","last roof","last stair","last gate","last dock","last hall","last room","last bridge","last market"] as const;
const ASKS = ["Say the part you skipped","Say what you wanted","Say the true version","Say the quiet part","Say what changed","Say why you stayed","Say what you're holding","Say the thing you almost said","Tell me the part you skipped","Tell me what you wanted","Tell me the true version","Tell me the quiet part","Tell me what changed","Tell me why you stayed","Tell me what you're holding","Tell me the thing you almost said","Give me the part you skipped","Give me what you wanted","Give me the true version","Give me the quiet part","Give me what changed","Give me why you stayed","Give me what you're holding","Give me the thing you almost said","Show me the part you skipped","Show me what you wanted","Show me the true version","Show me the quiet part","Show me what changed","Show me why you stayed","Show me what you're holding","Show me the thing you almost said","Repeat the part you skipped","Repeat what you wanted","Repeat the true version","Repeat the quiet part","Repeat what changed","Repeat why you stayed","Repeat what you're holding","Repeat the thing you almost said","Hold the part you skipped","Hold what you wanted","Hold the true version","Hold the quiet part","Hold what changed","Hold why you stayed","Hold what you're holding","Hold the thing you almost said","Keep the part you skipped","Keep what you wanted","Keep the true version","Keep the quiet part","Keep what changed","Keep why you stayed","Keep what you're holding","Keep the thing you almost said","Name the part you skipped","Name what you wanted","Name the true version","Name the quiet part","Name what changed","Name why you stayed","Name what you're holding","Name the thing you almost said","Leave the part you skipped","Leave what you wanted","Leave the true version","Leave the quiet part","Leave what changed","Leave why you stayed","Leave what you're holding","Leave the thing you almost said","Try the part you skipped","Try what you wanted","Try the true version","Try the quiet part","Try what changed","Try why you stayed","Try what you're holding","Try the thing you almost said"] as const;
const STAYS = ["I'm not leaving tonight","I'm not leaving in the rain","I'm not leaving until it's late","I'm not leaving if you mean it","I'm not leaving right here","The night isn't over tonight","The night isn't over in the rain","The night isn't over until it's late","The night isn't over if you mean it","The night isn't over right here","Don't get shy tonight","Don't get shy in the rain","Don't get shy until it's late","Don't get shy if you mean it","Don't get shy right here","Don't disappear tonight","Don't disappear in the rain","Don't disappear until it's late","Don't disappear if you mean it","Don't disappear right here","Stay in the light tonight","Stay in the light in the rain","Stay in the light until it's late","Stay in the light if you mean it","Stay in the light right here","Ask the next thing tonight","Ask the next thing in the rain","Ask the next thing until it's late","Ask the next thing if you mean it","Ask the next thing right here","We have time tonight","We have time in the rain","We have time until it's late","We have time if you mean it","We have time right here","Come closer tonight","Come closer in the rain","Come closer until it's late","Come closer if you mean it","Come closer right here","Don't guess tonight","Don't guess in the rain","Don't guess until it's late","Don't guess if you mean it","Don't guess right here","One more tonight","One more in the rain","One more until it's late","One more if you mean it","One more right here"] as const;
const OBJECTS = ["paper cup","paper key","paper ticket","paper note","paper scarf","paper ring","paper map","paper marble","paper ribbon","paper watch","silver cup","silver key","silver ticket","silver note","silver scarf","silver ring","silver map","silver marble","silver ribbon","silver watch","brass cup","brass key","brass ticket","brass note","brass scarf","brass ring","brass map","brass marble","brass ribbon","brass watch","glass cup","glass key","glass ticket","glass note","glass scarf","glass ring","glass map","glass marble","glass ribbon","glass watch","wool cup","wool key","wool ticket","wool note","wool scarf","wool ring","wool map","wool marble","wool ribbon","wool watch","silk cup","silk key","silk ticket","silk note","silk scarf","silk ring","silk map","silk marble","silk ribbon","silk watch","tin cup","tin key","tin ticket","tin note","tin scarf","tin ring","tin map","tin marble","tin ribbon","tin watch","cedar cup","cedar key","cedar ticket","cedar note","cedar scarf","cedar ring","cedar map","cedar marble","cedar ribbon","cedar watch","ink cup","ink key","ink ticket","ink note","ink scarf","ink ring","ink map","ink marble","ink ribbon","ink watch","rain cup","rain key","rain ticket","rain note","rain scarf","rain ring","rain map","rain marble","rain ribbon","rain watch"] as const;
const VERBS = ["I brought","I kept","I found","I saved","I carried","I wrapped","I held","I chose","I set aside","I walked over with"] as const;
const MOODS = ["quiet restless","quiet open","quiet tired","quiet guarded","quiet hungry","quiet calm","quiet wired","quiet steady","quiet teasing","quiet close","sharp restless","sharp open","sharp tired","sharp guarded","sharp hungry","sharp calm","sharp wired","sharp steady","sharp teasing","sharp close","soft restless","soft open","soft tired","soft guarded","soft hungry","soft calm","soft wired","soft steady","soft teasing","soft close","late restless","late open","late tired","late guarded","late hungry","late calm","late wired","late steady","late teasing","late close","bold restless","bold open","bold tired","bold guarded","bold hungry","bold calm","bold wired","bold steady","bold teasing","bold close","warm restless","warm open","warm tired","warm guarded","warm hungry","warm calm","warm wired","warm steady","warm teasing","warm close","still restless","still open","still tired","still guarded","still hungry","still calm","still wired","still steady","still teasing","still close","bright restless","bright open","bright tired","bright guarded","bright hungry","bright calm","bright wired","bright steady","bright teasing","bright close","raw restless","raw open","raw tired","raw guarded","raw hungry","raw calm","raw wired","raw steady","raw teasing","raw close","gentle restless","gentle open","gentle tired","gentle guarded","gentle hungry","gentle calm","gentle wired","gentle steady","gentle teasing","gentle close"] as const;
const LIGHTS = ["blue hour","blue lamp","blue neon","blue glow","amber hour","amber lamp","amber neon","amber glow","neon hour","neon lamp","neon neon","neon glow","gold hour","gold lamp","gold neon","gold glow","ink hour","ink lamp","ink neon","ink glow","moon hour","moon lamp","moon neon","moon glow","snow hour","snow lamp","snow neon","snow glow","violet hour","violet lamp","violet neon","violet glow","copper hour","copper lamp","copper neon","copper glow","pearl hour","pearl lamp","pearl neon","pearl glow"] as const;
const MARKS = ["the first bell","the last bell","half past quiet","a quarter to close","the late whistle","the second rain","lights-out","the empty hour","just after midnight","the long minute","the soft chime","the far horn","the kitchen close","the last call","the low tide","the high tide","the window frost","the door click","the train fade","the market shut","the lamp trim","the stair creak","the roof drip","the hall hush","the gate lock","the dock bell","the room dim","the bridge wind","the alley drip","the pier dark"] as const;
const COPIES = ["Original nights. Make someone. Stay in the thread.","No one by that name is up. Try another word.","You have not saved anyone yet.","You have not made anyone yet.","Shuffle the street if the row feels familiar.","Ask for a picture. The light will change.","A gift is just a way to start the next line.","Looks are lighting, not a costume change.","Moments are where they were before you arrived.","Chats stay on this phone until you sign in.","The bottom bar stays off the last card.","Search a place, a mood, or a number."] as const;

const CHAT = 40000000000;
const SCENE = 15000000000;
const GIFT = 10000000000;
const LOOK = 8000000000;
const MOMENT = 15000000000;
const COPY = 12000000000;

function word<T extends readonly string[]>(list: T, index: number): string {
  return list[index] ?? list[0]!;
}

function chatAt(local: number): YoruUpdate {
  const place = word(PLACES, local % 100);
  const ask = word(ASKS, Math.floor(local / 100) % 80);
  const stay = word(STAYS, Math.floor(local / 8000) % 50);
  return {
    id: local + 1,
    area: "chat",
    title: place,
    line: `${ask}. We're still at the ${place}. ${stay}. Night ${local + 1}.`,
  };
}

function sceneAt(local: number): YoruUpdate {
  const place = word(PLACES, local % 100);
  const mood = word(MOODS, Math.floor(local / 100) % 50);
  const mark = word(MARKS, Math.floor(local / 5000) % 30);
  return {
    id: CHAT + local + 1,
    area: "scene",
    title: place,
    line: `The air at the ${place} is ${mood}, around ${mark}. Night ${CHAT + local + 1}.`,
  };
}

function giftAt(local: number): YoruUpdate {
  const object = word(OBJECTS, local % 100);
  const place = word(PLACES, Math.floor(local / 100) % 100);
  const verb = word(VERBS, Math.floor(local / 10000) % 10);
  const label = object.replace(/\b\w/g, (m) => m.toUpperCase());
  return {
    id: CHAT + SCENE + local + 1,
    area: "gift",
    title: label,
    label,
    line: `${verb} a ${object} from the ${place}. It's for you. Night ${CHAT + SCENE + local + 1}.`,
  };
}

function lookAt(local: number): YoruUpdate {
  const light = word(LIGHTS, local % 40);
  const mood = word(MOODS, Math.floor(local / 40) % 50);
  const place = word(PLACES, Math.floor(local / 2000) % 40);
  const label = light.replace(/\b\w/g, (m) => m.toUpperCase());
  return {
    id: CHAT + SCENE + GIFT + local + 1,
    area: "look",
    title: label,
    label,
    line: `${light} light, ${mood} mood, waiting at the ${place}. Night ${CHAT + SCENE + GIFT + local + 1}.`,
  };
}

function momentAt(local: number): YoruUpdate {
  const mood = word(MOODS, local % 50);
  const object = word(OBJECTS, Math.floor(local / 50) % 50);
  const place = word(PLACES, Math.floor(local / 2500) % 60);
  const nice = mood.charAt(0).toUpperCase() + mood.slice(1);
  return {
    id: CHAT + SCENE + GIFT + LOOK + local + 1,
    area: "moment",
    title: place,
    line: `${nice} at the ${place}, still holding a ${object}. Night ${CHAT + SCENE + GIFT + LOOK + local + 1}.`,
  };
}

function copyAt(local: number): YoruUpdate {
  const copy = word(COPIES, local % 12);
  const place = word(PLACES, Math.floor(local / 12) % 100);
  const mood = word(MOODS, Math.floor(local / 1200) % 100);
  return {
    id: CHAT + SCENE + GIFT + LOOK + MOMENT + local + 1,
    area: "copy",
    title: place,
    line: `${copy} Tonight at the ${place} the mood is ${mood}. Night ${CHAT + SCENE + GIFT + LOOK + MOMENT + local + 1}.`,
  };
}

export function updateAt(index: number): YoruUpdate {
  const i = ((index % UPDATE_COUNT) + UPDATE_COUNT) % UPDATE_COUNT;
  if (i < CHAT) return chatAt(i);
  if (i < CHAT + SCENE) return sceneAt(i - CHAT);
  if (i < CHAT + SCENE + GIFT) return giftAt(i - CHAT - SCENE);
  if (i < CHAT + SCENE + GIFT + LOOK) return lookAt(i - CHAT - SCENE - GIFT);
  if (i < CHAT + SCENE + GIFT + LOOK + MOMENT) return momentAt(i - CHAT - SCENE - GIFT - LOOK);
  return copyAt(i - CHAT - SCENE - GIFT - LOOK - MOMENT);
}

const AREA_START: Record<UpdateArea, number> = {
  chat: 0,
  scene: CHAT,
  gift: CHAT + SCENE,
  look: CHAT + SCENE + GIFT,
  moment: CHAT + SCENE + GIFT + LOOK,
  copy: CHAT + SCENE + GIFT + LOOK + MOMENT,
};

const AREA_COUNT: Record<UpdateArea, number> = {
  chat: CHAT,
  scene: SCENE,
  gift: GIFT,
  look: LOOK,
  moment: MOMENT,
  copy: COPY,
};

export function pickUpdate(area: UpdateArea, seed: number): YoruUpdate {
  const count = AREA_COUNT[area];
  const local = Math.abs(seed) % count;
  return updateAt(AREA_START[area] + local);
}

export function windowUpdates(area: UpdateArea, seed: number, take: number): YoruUpdate[] {
  const out: YoruUpdate[] = [];
  for (let n = 0; n < take; n += 1) out.push(pickUpdate(area, seed + n * 997));
  return out;
}

export function searchUpdates(needle: string, limit = 30): YoruUpdate[] {
  const q = needle.trim().toLowerCase();
  if (!q) return Array.from({ length: limit }, (_, n) => updateAt(n));
  const digits = q.replace(/,/g, "");
  if (/^\d+$/.test(digits)) {
    const n = Number(digits);
    if (Number.isSafeInteger(n) && n >= 1 && n <= UPDATE_COUNT) return [updateAt(n - 1)];
    return [];
  }
  const areas: UpdateArea[] = ["chat", "scene", "gift", "look", "moment", "copy"];
  const area = areas.find((name) => name.startsWith(q));
  if (area && q.length >= 3) return Array.from({ length: limit }, (_, n) => pickUpdate(area, n * 10007));
  const hits: YoruUpdate[] = [];
  for (let i = 0; i < PLACES.length && hits.length < limit; i += 1) {
    if (!PLACES[i]?.includes(q)) continue;
    hits.push(chatAt(i), sceneAt(i));
  }
  for (let i = 0; i < OBJECTS.length && hits.length < limit; i += 1) {
    if (!OBJECTS[i]?.includes(q)) continue;
    hits.push(giftAt(i));
  }
  for (let i = 0; i < MOODS.length && hits.length < limit; i += 1) {
    if (!MOODS[i]?.includes(q)) continue;
    hits.push(momentAt(i));
  }
  if (hits.length >= limit) return hits.slice(0, limit);
  for (let n = 0; n < 4000 && hits.length < limit; n += 1) {
    const row = updateAt(n * 7919);
    if (row.line.toLowerCase().includes(q) || row.title.toLowerCase().includes(q)) hits.push(row);
  }
  return hits.slice(0, limit);
}
