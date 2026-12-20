// Hollowmere content catalogs. Every headline count is computed from these
// tables at runtime, so the title screen and README numbers are truthful:
// 12 wings x 12 rooms = 144 rooms, 12 haunt families x 6 = 72 haunts,
// 16 relic kinds x 6 materials = 96 relics, 12 x 5 = 60 lore notes,
// 6 upgrade tracks x 6 ranks = 36 upgrades, and 6 modes.

export const WINGS = [
  { name: "The Drowned Vestibule", hue: 205, accent: "#7fb4c7", mood: "Rain ticks inside the walls." },
  { name: "Widow's Gallery", hue: 275, accent: "#b79ce0", mood: "Every portrait faces the door you came through." },
  { name: "The Servants' Undercroft", hue: 32, accent: "#d9a05b", mood: "Bells ring for staff who drowned in 1911." },
  { name: "Chapel of the Low Bell", hue: 48, accent: "#e3c878", mood: "The bell is below the floor. It still swings." },
  { name: "The Nursery Wing", hue: 330, accent: "#e08bb0", mood: "Small chairs. All of them warm." },
  { name: "Glasshouse of Teeth", hue: 140, accent: "#7fd6a4", mood: "The plants lean toward your light." },
  { name: "The Cartographer's Attic", hue: 22, accent: "#e0a37f", mood: "Maps of rooms that have not been built yet." },
  { name: "Bathhouse of Mirrors", hue: 190, accent: "#8fe0dd", mood: "Your reflection arrives a second late." },
  { name: "The Clockwork Cellar", hue: 36, accent: "#d8b25e", mood: "A thousand clocks, each one minute wrong." },
  { name: "Sanatorium East", hue: 160, accent: "#9fd6c0", mood: "Charts still being written, in your handwriting." },
  { name: "The Flooded Library", hue: 215, accent: "#8fb8e8", mood: "Books float open. The water reads aloud." },
  { name: "Hollowmere Heart", hue: 355, accent: "#e87f7f", mood: "The house is awake now. It knows your name." },
];

export const ROOM_KINDS = [
  "Entry Hall", "Parlor", "Study", "Bedchamber", "Kitchen", "Pantry",
  "Bathroom", "Gallery", "Chapel", "Nursery", "Cellar", "Observatory",
];
export const ROOM_EPITHETS = [
  "of Wet Footprints", "of the Ninth Chair", "of Held Breath", "of Ash",
  "of the Listening Wall", "of Salt", "of Small Hours", "of the Pale Rug",
  "of Borrowed Faces", "of the Last Candle", "of Drowned Music", "of Teeth",
];

export const HAUNT_FAMILIES = [
  { name: "The Tall Tenant", trait: "Stands in doorways. Never blinks.", speed: 0.62, dread: 9, color: "#cfd8e6" },
  { name: "Mother Moth", trait: "Drawn to a bright torch; hates a dim one.", speed: 0.78, dread: 7, color: "#e6d7a8" },
  { name: "The Bell Warden", trait: "Hears sprinting through two walls.", speed: 0.7, dread: 8, color: "#d8b25e" },
  { name: "Sister Static", trait: "Only moves while unobserved.", speed: 0.95, dread: 10, color: "#b79ce0" },
  { name: "The Drowned Butler", trait: "Polite. Persistent. Wet.", speed: 0.58, dread: 6, color: "#7fb4c7" },
  { name: "Father Hollow", trait: "Your shadow, arriving early.", speed: 0.82, dread: 11, color: "#e87f7f" },
  { name: "The Nursery Nurse", trait: "Hums. The humming is a countdown.", speed: 0.66, dread: 8, color: "#e08bb0" },
  { name: "Mr. Grin", trait: "Teeth first. The rest is optional.", speed: 0.88, dread: 9, color: "#f2ead8" },
  { name: "The Cartographer", trait: "Redraws doors behind you.", speed: 0.6, dread: 7, color: "#e0a37f" },
  { name: "Auntie Vesper", trait: "Blows out candles as she passes.", speed: 0.72, dread: 8, color: "#9fd6c0" },
  { name: "The Mirror Twin", trait: "Copies your route, one room behind.", speed: 0.8, dread: 10, color: "#8fe0dd" },
  { name: "Old Hollowmere", trait: "The house itself, wearing a coat.", speed: 0.52, dread: 14, color: "#ffffff" },
];
export const HAUNT_EPITHETS = ["the Patient", "the Uninvited", "of the Third Bell", "the Half-Seen", "of Wet Ash", "the Last Guest"];

export const HAUNTS = [];
for (let f = 0; f < HAUNT_FAMILIES.length; f++) {
  for (let e = 0; e < HAUNT_EPITHETS.length; e++) {
    const fam = HAUNT_FAMILIES[f];
    HAUNTS.push({
      id: f * 6 + e, family: f, name: `${fam.name}, ${HAUNT_EPITHETS[e]}`,
      trait: fam.trait, color: fam.color,
      speed: fam.speed * (0.9 + e * 0.045), dread: fam.dread + e,
      wing: f, variant: e,
    });
  }
}

export const RELIC_KINDS = [
  "Moon Sigil", "Brass Key", "Candle Stub", "Salt Vial", "Silver Bell", "Bone Dice",
  "Widow's Locket", "Iron Nail", "Glass Eye", "Moth Wing", "Prayer Card", "Clock Hand",
  "Porcelain Tooth", "Ribbon", "Ledger Page", "Lantern Oil",
];
export const RELIC_MATERIALS = ["Ashen", "Drowned", "Gilded", "Pale", "Sooted", "Moonlit"];
export const RELICS = [];
for (let m = 0; m < RELIC_MATERIALS.length; m++) {
  for (let k = 0; k < RELIC_KINDS.length; k++) {
    RELICS.push({
      id: m * 16 + k, name: `${RELIC_MATERIALS[m]} ${RELIC_KINDS[k]}`,
      kind: k, material: m, value: 40 + m * 35 + (k % 5) * 15,
    });
  }
}

const NOTE_OPENERS = [
  "Day 9. The house added a room overnight.",
  "Do not answer the bell after midnight.",
  "She stands where the light ends. That is the rule.",
  "We counted the chairs again. There is one more.",
  "The water in the library is reading my name.",
];
const NOTE_CLOSERS = [
  "If you found this, keep your torch low.",
  "Salt on the threshold. Always salt.",
  "It cannot cross a lit candle. Probably.",
  "Leave the mirrors covered. Please.",
  "Run only when the humming stops.",
  "The sigils open the stair. Three per wing.",
  "Battery is courage. Spend it slowly.",
  "It wears the coat of whoever it caught last.",
  "Dawn is a door, if you reach the Heart.",
  "I am still in the walls. Knock twice.",
  "Do not look at it directly. Half-seen is safer.",
  "The map lies kindly. The dark does not.",
];
export const NOTES = [];
for (let w = 0; w < 12; w++) {
  for (let n = 0; n < 5; n++) {
    NOTES.push({
      id: w * 5 + n, wing: w,
      title: `Note ${w * 5 + n + 1} — ${WINGS[w].name}`,
      text: `${NOTE_OPENERS[(w + n) % NOTE_OPENERS.length]} ${NOTE_CLOSERS[(w * 5 + n) % NOTE_CLOSERS.length]}`,
    });
  }
}

export const UPGRADE_TRACKS = [
  { name: "Lantern Heart", desc: "+18% battery capacity", icon: "◉" },
  { name: "Steady Hands", desc: "+10% torch cone width", icon: "△" },
  { name: "Quiet Shoes", desc: "-14% haunt hearing", icon: "≈" },
  { name: "Iron Nerves", desc: "+16% sanity", icon: "✚" },
  { name: "Swift Coat", desc: "+6% move speed", icon: "»" },
  { name: "Relic Sense", desc: "Relics glint through walls", icon: "✦" },
];
export const UPGRADES = [];
for (let t = 0; t < UPGRADE_TRACKS.length; t++) {
  for (let r = 0; r < 6; r++) {
    UPGRADES.push({ id: t * 6 + r, track: t, rank: r + 1, cost: 60 + r * 55, ...UPGRADE_TRACKS[t] });
  }
}

export const MODES = [
  { id: "story", name: "Story Escape", desc: "12 wings. Three sigils open each stair. Reach dawn.", haunts: 2, battery: 1, score: 1 },
  { id: "nightmare", name: "Nightmare", desc: "Faster haunts, thinner light, double score.", haunts: 3, battery: 0.75, score: 2 },
  { id: "blackout", name: "Blackout", desc: "No ambient light. The cone is all you have.", haunts: 2, battery: 1.15, score: 1.6 },
  { id: "relic", name: "Relic Hunt", desc: "Every room hides a relic. Greed is a light too.", haunts: 2, battery: 1, score: 1.3 },
  { id: "endless", name: "Endless Descent", desc: "Wings repeat, deeper and hungrier. How far down?", haunts: 3, battery: 1, score: 1.4 },
  { id: "speedrun", name: "Dawn Rush", desc: "A timer eats your score. Run, little moth.", haunts: 1, battery: 1.3, score: 1.2 },
];

export const ENDINGS = [
  { id: "dawn", name: "Dawn Door", text: "You stepped into morning and the house let go of your name." },
  { id: "tenant", name: "New Tenant", text: "The coat fits. The doorway is yours now. You never blink." },
  { id: "moth", name: "Moth", text: "Your light went out kindly, like a candle pinched by a friend." },
  { id: "heart", name: "Heart of Hollowmere", text: "You did not escape the house. You became its heartbeat." },
];

export const COUNTS = {
  wings: WINGS.length,
  rooms: WINGS.length * ROOM_KINDS.length,
  haunts: HAUNTS.length,
  relics: RELICS.length,
  notes: NOTES.length,
  upgrades: UPGRADES.length,
  modes: MODES.length,
  endings: ENDINGS.length,
};

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
