// Procedural wing generation: each of the 12 wings is a 4x3 grid of named
// rooms (144 in the campaign) joined by door corridors, dressed with
// furniture, candles, pickups and a locked stair that needs 3 Moon Sigils.
import { WINGS, ROOM_KINDS, ROOM_EPITHETS, HAUNTS, RELICS, NOTES, mulberry } from "./data.js";

export const ROOM_W = 430, ROOM_H = 330, GAP_X = 90, GAP_Y = 80;
export const COLS = 4, ROWS = 3;

const FURNITURE = ["table", "bed", "shelf", "piano", "wardrobe", "desk", "sofa", "cradle", "bathtub", "altar", "clock", "mirror"];

export function generateWing(wingIdx, seed, modeId) {
  const rng = mulberry(seed * 7919 + wingIdx * 104729 + 13);
  const wing = WINGS[wingIdx % WINGS.length];
  const rooms = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      rooms.push({
        i, c, r,
        x: c * (ROOM_W + GAP_X), y: r * (ROOM_H + GAP_Y),
        w: ROOM_W, h: ROOM_H,
        kind: ROOM_KINDS[(i + wingIdx) % ROOM_KINDS.length],
        name: `${ROOM_KINDS[(i + wingIdx) % ROOM_KINDS.length]} ${ROOM_EPITHETS[(i * 5 + wingIdx * 3) % ROOM_EPITHETS.length]}`,
        seen: false, rugHue: (wing.hue + i * 17) % 360, seed: Math.floor(rng() * 1e9),
      });
    }
  }
  // Door graph: a spanning tree plus a few loops, so routes can be planned.
  const doors = [];
  const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const have = new Set();
  const addDoor = (a, b) => {
    if (have.has(key(a, b))) return;
    have.add(key(a, b));
    const A = rooms[a], B = rooms[b];
    const horiz = A.r === B.r;
    const rect = horiz
      ? { x: Math.min(A.x + A.w, B.x + B.w), y: A.y + A.h / 2 - 34, w: GAP_X, h: 68 }
      : { x: A.x + A.w / 2 - 34, y: Math.min(A.y + A.h, B.y + B.h), w: 68, h: GAP_Y };
    doors.push({ a, b, rect, horiz, locked: false });
  };
  const visited = new Set([0]);
  while (visited.size < rooms.length) {
    const from = [...visited][Math.floor(rng() * visited.size)];
    const opts = neighbors(from).filter((n) => !visited.has(n));
    if (!opts.length) continue;
    const to = opts[Math.floor(rng() * opts.length)];
    addDoor(from, to); visited.add(to);
  }
  for (let n = 0; n < 5; n++) {
    const a = Math.floor(rng() * rooms.length);
    const opts = neighbors(a);
    if (opts.length) addDoor(a, opts[Math.floor(rng() * opts.length)]);
  }

  const furniture = [];
  for (const room of rooms) {
    const fr = mulberry(room.seed);
    const n = 4 + Math.floor(fr() * 4);
    for (let i = 0; i < n; i++) {
      const kind = FURNITURE[Math.floor(fr() * FURNITURE.length)];
      const w = kind === "piano" || kind === "bed" ? 118 : kind === "shelf" || kind === "wardrobe" ? 96 : 76;
      const h = kind === "bed" || kind === "bathtub" ? 64 : 46;
      furniture.push({
        kind, room: room.i,
        x: room.x + 42 + fr() * (ROOM_W - 84 - w),
        y: room.y + 42 + fr() * (ROOM_H - 84 - h),
        w, h, rot: (fr() - 0.5) * 0.22, seed: fr(),
      });
    }
  }

  const far = [...rooms].sort((a, b) => (b.c + b.r) - (a.c + a.r));
  const sigilRooms = [far[1], far[3], far[5]];
  const items = [];
  const place = (room, kind, extra = {}) => {
    items.push({
      kind, room: room.i, taken: false,
      x: room.x + 70 + rng() * (ROOM_W - 140),
      y: room.y + 70 + rng() * (ROOM_H - 140),
      bob: rng() * Math.PI * 2, ...extra,
    });
  };
  for (const room of sigilRooms) place(room, "sigil");
  const relicCount = modeId === "relic" ? 12 : 6;
  for (let i = 0; i < relicCount; i++) {
    const room = rooms[1 + Math.floor(rng() * (rooms.length - 1))];
    const relic = RELICS[(wingIdx * 8 + i * 7 + Math.floor(rng() * 5)) % RELICS.length];
    place(room, "relic", { relic });
  }
  for (let i = 0; i < 5; i++) place(rooms[Math.floor(rng() * rooms.length)], "battery");
  for (let i = 0; i < 3; i++) place(rooms[Math.floor(rng() * rooms.length)], "salt");
  for (let i = 0; i < 2; i++) place(rooms[Math.floor(rng() * rooms.length)], "tonic");
  for (let i = 0; i < 5; i++) {
    const note = NOTES[wingIdx * 5 + i];
    place(rooms[(i * 2 + 1) % rooms.length], "note", { note });
  }
  const candles = [];
  for (let i = 0; i < 7; i++) {
    const room = rooms[Math.floor(rng() * rooms.length)];
    candles.push({ x: room.x + 60 + rng() * (ROOM_W - 120), y: room.y + 60 + rng() * (ROOM_H - 120), lit: true, room: room.i, flick: rng() * 9 });
  }

  const exitRoom = far[0];
  return {
    wingIdx, wing, rooms, doors, furniture, items, candles,
    width: COLS * ROOM_W + (COLS - 1) * GAP_X,
    height: ROWS * ROOM_H + (ROWS - 1) * GAP_Y,
    start: { x: rooms[0].x + ROOM_W / 2, y: rooms[0].y + ROOM_H / 2 },
    exit: { x: exitRoom.x + ROOM_W / 2, y: exitRoom.y + ROOM_H / 2, room: exitRoom.i },
    hauntPool: HAUNTS.filter((h) => h.wing === wingIdx % 12),
  };
}

export function neighbors(i) {
  const c = i % COLS, r = Math.floor(i / COLS), out = [];
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  return out;
}

export function walkable(world, x, y, rad = 14) {
  let inside = false;
  for (const room of world.rooms) {
    if (x > room.x + rad && x < room.x + room.w - rad && y > room.y + rad && y < room.y + room.h - rad) { inside = true; break; }
  }
  if (!inside) {
    for (const d of world.doors) {
      const r = d.rect;
      if (x > r.x - 6 && x < r.x + r.w + 6 && y > r.y + rad * 0.4 && y < r.y + r.h - rad * 0.4) { inside = true; break; }
    }
  }
  if (!inside) return false;
  for (const f of world.furniture) {
    if (x > f.x - rad * 0.55 && x < f.x + f.w + rad * 0.55 && y > f.y - rad * 0.55 && y < f.y + f.h + rad * 0.55) return false;
  }
  return true;
}

export function roomAt(world, x, y) {
  for (const room of world.rooms) {
    if (x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h) return room;
  }
  return null;
}
