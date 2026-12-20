// Hollowmere — a 144-room torch-cone horror game.
// WASD/arrows move, mouse aims the torch, Shift sprints, E interacts,
// Q drops a salt ring, F dims the torch, C codex, M atlas, P pause.
// Collect 3 Moon Sigils per wing, take the stair, survive 12 wings to dawn.
import { MODES, ENDINGS, COUNTS, HAUNTS, clamp, angleDiff } from "./data.js";
import { generateWing, walkable, roomAt } from "./world.js";
import { drawGame, drawTitle, drawCodex, drawMap, drawEnd, drawStair, modeRect, W, H } from "./render.js";
import { initAudio, setMuted, muted, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const G = {
  screen: "title", time: 0, modeIndex: 0, mode: MODES[0],
  wingIdx: 0, wingsCleared: 0, roomsEntered: 0, runTime: 0,
  world: null, player: null, haunts: [], saltLines: [], cam: { x: 0, y: 0 },
  mouse: { x: W * 0.72, y: H * 0.42 }, keys: new Set(),
  message: "", messageUntil: 0, objective: "", currentRoom: null, dread: 0,
  codexTab: "haunts", codexReturn: "title", shotMode: Boolean(shot),
  seenHaunts: new Set(), foundRelics: new Set(), readNotes: new Set(),
  upgradeRanks: [0, 0, 0, 0, 0, 0], ending: ENDINGS[0], killer: null,
  dawnTimer: 0, best: loadBest(), seed: 20261221, paused: false, stingCd: 0, heartCd: 0,
};

function loadBest() {
  try { return JSON.parse(localStorage.getItem("hollowmere-best") || "[]"); } catch { return []; }
}
function saveBest() {
  const entry = { name: `${G.mode.name} · wing ${G.wingsCleared + 1}`, score: G.player.score, wing: G.wingsCleared };
  G.best = [...G.best, entry].sort((a, b) => b.score - a.score).slice(0, 8);
  try { localStorage.setItem("hollowmere-best", JSON.stringify(G.best)); } catch { /* private mode */ }
}
function say(msg, secs = 4) { G.message = msg; G.messageUntil = G.time + secs; status.textContent = msg; }

function newPlayer() {
  return {
    x: 0, y: 0, angle: 0, hp: 100, sanity: 100, maxSanity: 100,
    battery: 100, maxBattery: 100, stamina: 100, sigils: 0, salt: 2,
    score: 0, shards: 0, moving: false, sprinting: false, dim: false,
    hurtFlash: 0, invuln: 0, stepCd: 0,
  };
}

function applyUpgrades() {
  const p = G.player, r = G.upgradeRanks;
  p.maxBattery = 100 * Math.pow(1.18, r[0]) * G.mode.battery;
  p.maxSanity = 100 * Math.pow(1.16, r[3]);
  p.battery = Math.min(p.maxBattery, Math.max(p.battery, p.maxBattery * 0.85));
  p.sanity = Math.min(p.maxSanity, Math.max(p.sanity, p.maxSanity * 0.8));
}

function loadWing(idx) {
  G.wingIdx = idx;
  G.world = generateWing(idx % 12, G.seed + G.wingsCleared * 131, G.mode.id);
  const p = G.player;
  p.x = G.world.start.x; p.y = G.world.start.y; p.sigils = 0; p.angle = 0;
  G.saltLines = [];
  G.haunts = [];
  const pool = G.world.hauntPool;
  for (let i = 0; i < G.mode.haunts; i++) {
    const def = pool[(i * 2 + idx) % pool.length];
    const room = G.world.rooms[7 + i * 2];
    G.haunts.push({
      def, x: room.x + room.w / 2, y: room.y + room.h / 2,
      angle: Math.PI, state: "stalk", wanderT: 0, tx: 0, ty: 0, repel: 0,
    });
  }
  G.objective = `Find 3 Moon Sigils — ${G.world.wing.name}`;
  say(`${G.world.wing.name}. ${G.world.wing.mood}`, 5);
  updateRoom(true);
}

function startRun() {
  G.mode = MODES[G.modeIndex];
  G.player = newPlayer();
  G.wingsCleared = 0; G.roomsEntered = 0; G.runTime = 0;
  G.seenHaunts = new Set(); G.foundRelics = new Set(); G.readNotes = new Set();
  G.upgradeRanks = [0, 0, 0, 0, 0, 0];
  G.dawnTimer = 720; G.paused = false;
  applyUpgrades();
  G.player.battery = G.player.maxBattery;
  loadWing(0);
  G.screen = "play";
  initAudio(); sfx.bell();
}

function endRun(won, endingId) {
  G.ending = ENDINGS.find((e) => e.id === endingId) || ENDINGS[0];
  if (won) G.player.score += Math.round(1500 * G.mode.score) + Math.ceil(G.player.hp) * 5;
  G.screen = won ? "escape" : "death";
  saveBest();
  if (won) sfx.dawn(); else sfx.death();
}

function updateRoom(first = false) {
  const room = roomAt(G.world, G.player.x, G.player.y);
  if (room && (!G.currentRoom || room.i !== G.currentRoom.i)) {
    if (!room.seen) { room.seen = true; G.roomsEntered++; G.player.score += Math.round(15 * G.mode.score); }
    if (!first) say(room.name, 2.2);
  }
  G.currentRoom = room;
}

function moveActor(a, dx, dy, rad = 15) {
  if (walkable(G.world, a.x + dx, a.y, rad)) a.x += dx;
  if (walkable(G.world, a.x, a.y + dy, rad)) a.y += dy;
}

function update(dt) {
  if (G.screen !== "play" || G.paused) return;
  const p = G.player;
  G.runTime += dt;
  if (G.mode.id === "speedrun") {
    G.dawnTimer -= dt;
    if (G.dawnTimer <= 0) return endRun(false, "moth");
  }
  const k = G.keys;
  let dx = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0);
  let dy = (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0);
  const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  p.moving = dx !== 0 || dy !== 0;
  p.sprinting = p.moving && (k.has("shift")) && p.stamina > 2;
  p.stamina = clamp(p.stamina + (p.sprinting ? -26 : 15) * dt, 0, 100);
  const speed = 215 * Math.pow(1.06, G.upgradeRanks[4]) * (p.sprinting ? 1.55 : 1);
  if (p.moving) {
    moveActor(p, dx * speed * dt, dy * speed * dt);
    p.stepCd -= dt;
    if (p.stepCd <= 0) { sfx.step(p.sprinting); p.stepCd = p.sprinting ? 0.27 : 0.42; }
  }
  p.angle = Math.atan2(G.mouse.y - (p.y - G.cam.y), G.mouse.x - (p.x - G.cam.x));
  p.invuln = Math.max(0, p.invuln - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt * 1.6);

  // battery + sanity economy: light is courage, darkness is a tax
  p.battery -= dt * (p.dim ? 0.55 : 1.15);
  const nearCandle = G.world.candles.some((c) => c.lit && Math.hypot(c.x - p.x, c.y - p.y) < 130);
  let nearest = 1e9;
  for (const h of G.haunts) nearest = Math.min(nearest, Math.hypot(h.x - p.x, h.y - p.y));
  G.dread = clamp(1 - nearest / 520, 0, 1);
  if (nearest < 300) p.sanity -= dt * (4.5 - nearest / 90);
  if (p.battery < 12) p.sanity -= dt * 2.2;
  if (nearCandle) { p.sanity += dt * 5; p.hp = Math.min(100, p.hp + dt * 1.6); }
  p.sanity = clamp(p.sanity, 0, p.maxSanity);
  if (p.battery <= 0) { p.battery = 0; return endRun(false, "moth"); }
  if (p.sanity <= 0) return endRun(false, "heart");
  if (p.hp <= 0) return endRun(false, "tenant");

  G.heartCd -= dt; G.stingCd -= dt;
  if (G.dread > 0.25 && G.heartCd <= 0) { sfx.heartbeat(G.dread); G.heartCd = 1.15 - G.dread * 0.55; }
  if (nearest < 190 && G.stingCd <= 0) { sfx.sting(); G.stingCd = 6; }

  updateHaunts(dt, nearest);
  updateItems();
  updateRoom();
  G.objective = p.sigils >= 3
    ? "The stair is open — reach it and press E"
    : `Find Moon Sigils ${p.sigils}/3 — ${G.world.wing.name}`;
  G.cam.x = clamp(p.x - W / 2, -80, Math.max(-80, G.world.width - W + 80));
  G.cam.y = clamp(p.y - H / 2, -80, Math.max(-80, G.world.height - H + 80));
}

function updateHaunts(dt) {
  const p = G.player;
  for (const h of G.haunts) {
    const d = Math.hypot(p.x - h.x, p.y - h.y);
    const toPlayer = Math.atan2(p.y - h.y, p.x - h.x);
    const inCone = Math.abs(angleDiff(Math.atan2(h.y - p.y, h.x - p.x), p.angle)) < 0.5 && d < 360 && !p.dim;
    if (d < 460) G.seenHaunts.add(h.def.id);
    // family behaviours
    let speedMul = 1;
    if (h.def.family === 3 && inCone) speedMul = 0;              // Sister Static freezes watched
    if (h.def.family === 1 && !p.dim) speedMul = 1.35;           // Mother Moth loves bright light
    if (h.def.family === 1 && p.dim) speedMul = 0.45;
    const hearing = (p.sprinting ? 640 : 430) * Math.pow(0.86, G.upgradeRanks[2]) * (h.def.family === 2 ? 1.45 : 1);
    const hunting = d < hearing || h.state === "hunt" && d < 760;
    h.state = hunting ? "hunt" : "stalk";
    let tx, ty;
    if (hunting) { tx = p.x; ty = p.y; }
    else {
      h.wanderT -= dt;
      if (h.wanderT <= 0) {
        const room = G.world.rooms[Math.floor(Math.random() * G.world.rooms.length)];
        h.tx = room.x + room.w / 2; h.ty = room.y + room.h / 2; h.wanderT = 6 + Math.random() * 5;
      }
      tx = h.tx; ty = h.ty;
    }
    // salt rings and candlelight repel
    let repelX = 0, repelY = 0;
    for (const s of G.saltLines) {
      const sd = Math.hypot(h.x - s.x, h.y - s.y);
      if (sd < 120) { repelX += (h.x - s.x) / (sd || 1) * 2.2; repelY += (h.y - s.y) / (sd || 1) * 2.2; }
    }
    for (const c of G.world.candles) {
      if (!c.lit) continue;
      const cd = Math.hypot(h.x - c.x, h.y - c.y);
      if (cd < 105) {
        repelX += (h.x - c.x) / (cd || 1) * 1.4; repelY += (h.y - c.y) / (cd || 1) * 1.4;
        if (h.def.family === 9 && cd < 60) c.lit = false;      // Auntie Vesper snuffs candles
      }
    }
    const ang = Math.atan2(ty - h.y, tx - h.x);
    h.angle = ang;
    const sp = 118 * h.def.speed * speedMul * (G.mode.id === "nightmare" ? 1.22 : 1) * (hunting ? 1 : 0.55);
    moveActor(h, (Math.cos(ang) * sp + repelX * 90) * dt, (Math.sin(ang) * sp + repelY * 90) * dt, 16);
    if (d < 44 && p.invuln <= 0) {
      p.hp -= 13 + h.def.dread * 0.7;
      p.sanity -= 12; p.hurtFlash = 1; p.invuln = 1.1; G.killer = h.def;
      moveActor(p, Math.cos(toPlayer) * 66, Math.sin(toPlayer) * 66);
      sfx.hurt();
      say(`${h.def.name} touched you. It was cold, and almost polite.`, 3.5);
      if (p.hp <= 0) endRun(false, "tenant");
    }
  }
}

function updateItems() {
  const p = G.player;
  for (const it of G.world.items) {
    if (it.taken) continue;
    if (Math.hypot(it.x - p.x, it.y - p.y) > 38) continue;
    it.taken = true;
    if (it.kind === "sigil") {
      p.sigils++; p.score += Math.round(250 * G.mode.score); sfx.sigil();
      say(p.sigils >= 3 ? "Third sigil. Somewhere, a stair unlocks itself." : `Moon Sigil ${p.sigils}/3. The dark notices.`, 4);
    } else if (it.kind === "relic") {
      G.foundRelics.add(it.relic.id); p.shards += it.relic.value;
      p.score += Math.round(it.relic.value * G.mode.score); sfx.pickup();
      say(`${it.relic.name} — melts into ✦${it.relic.value} shards.`, 3.5);
    } else if (it.kind === "battery") {
      p.battery = Math.min(p.maxBattery, p.battery + 42); sfx.pickup(); say("Battery +42. Courage, refilled.", 2.5);
    } else if (it.kind === "salt") {
      p.salt++; sfx.salt(); say("Salt. Press Q to draw a ring they cannot cross.", 3);
    } else if (it.kind === "tonic") {
      p.hp = Math.min(100, p.hp + 30); p.sanity = Math.min(p.maxSanity, p.sanity + 24); sfx.pickup();
      say("Laudanum tonic. The walls stop whispering, briefly.", 3);
    } else if (it.kind === "note") {
      G.readNotes.add(it.note.id); p.score += Math.round(60 * G.mode.score); sfx.pickup();
      say(it.note.text, 6);
    }
  }
}

function interact() {
  const p = G.player;
  if (Math.hypot(G.world.exit.x - p.x, G.world.exit.y - p.y) < 86) {
    if (p.sigils < 3) { say(`Sealed. ${3 - p.sigils} more Moon Sigil${3 - p.sigils > 1 ? "s" : ""}.`, 3); return; }
    sfx.door(); G.wingsCleared++;
    p.score += Math.round(600 * G.mode.score);
    if (G.wingsCleared >= 12 && G.mode.id !== "endless") return endRun(true, G.foundRelics.size >= 40 ? "heart" : "dawn");
    G.screen = "stair";
  }
}

function buyUpgrade(track) {
  const rank = G.upgradeRanks[track];
  if (rank >= 6) { say("That track is complete.", 2); return; }
  const cost = 60 + rank * 55;
  if (G.player.shards < cost) { say(`Need ✦${cost} shards.`, 2); return; }
  G.player.shards -= cost; G.upgradeRanks[track]++;
  applyUpgrades(); sfx.sigil();
}

function descend() {
  applyUpgrades();
  G.player.hp = Math.min(100, G.player.hp + 22);
  loadWing(G.wingsCleared);
  G.screen = "play";
}

// ---------- input ----------
addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
  G.keys.add(key === " " ? "space" : key);
  initAudio();
  if (key === "m" && (G.screen === "play" || G.screen === "map")) G.screen = G.screen === "map" ? "play" : "map";
  else if (key === "escape") {
    if (G.screen === "codex") G.screen = G.codexReturn;
    else if (G.screen === "map") G.screen = "play";
    else if (G.screen === "death" || G.screen === "escape") G.screen = "title";
    else if (G.screen === "play") G.paused = !G.paused;
  } else if (key === "p" && G.screen === "play") G.paused = !G.paused;
  else if (key === "c" && (G.screen === "title" || G.screen === "play")) {
    G.codexReturn = G.screen; G.screen = "codex";
  } else if (G.screen === "codex" && (key === "tab" || key === "arrowright" || key === "arrowleft")) {
    e.preventDefault();
    const tabs = ["haunts", "relics", "notes", "upgrades"];
    const i = tabs.indexOf(G.codexTab);
    G.codexTab = tabs[(i + (key === "arrowleft" ? 3 : 1)) % 4];
  } else if (G.screen === "title") {
    if (key >= "1" && key <= "6") G.modeIndex = Number(key) - 1;
    if (key === "enter") startRun();
  } else if (G.screen === "play" && !G.paused) {
    if (key === "e" || key === "space") interact();
    if (key === "q" && G.player.salt > 0) {
      G.player.salt--; G.saltLines.push({ x: G.player.x, y: G.player.y }); sfx.salt();
      say("Salt ring drawn. They will not cross it.", 2.5);
    }
    if (key === "f") { G.player.dim = !G.player.dim; say(G.player.dim ? "Torch dimmed. Harder to see, harder to be seen." : "Torch bright. Mother Moth approves.", 2.5); }
  } else if (G.screen === "stair") {
    if (key >= "1" && key <= "6") buyUpgrade(Number(key) - 1);
    if (key === "enter") descend();
  } else if ((G.screen === "death" || G.screen === "escape") && key === "enter") startRun();
  if (key === "n") setMuted(!muted);
});
addEventListener("keyup", (e) => G.keys.delete(e.key.toLowerCase() === " " ? "space" : e.key.toLowerCase()));
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  G.mouse.x = (e.clientX - r.left) * W / r.width;
  G.mouse.y = (e.clientY - r.top) * H / r.height;
});
canvas.addEventListener("mousedown", () => {
  initAudio();
  if (G.screen === "title") {
    for (let i = 0; i < MODES.length; i++) {
      const r = modeRect(i);
      if (G.mouse.x >= r.x && G.mouse.x <= r.x + r.w && G.mouse.y >= r.y && G.mouse.y <= r.y + r.h) {
        if (G.modeIndex === i) startRun(); else G.modeIndex = i;
        return;
      }
    }
  }
  if (G.screen === "play" && !G.paused) interact();
});

// ---------- screenshot staging (real renders of staged save states) ----------
function stageShot() {
  startRun();
  if (shot === "title") { G.screen = "title"; G.modeIndex = 0; G.best = [
    { name: "Story Escape · wing 12", score: 18420 }, { name: "Nightmare · wing 9", score: 15210 },
    { name: "Relic Hunt · wing 11", score: 13980 }, { name: "Blackout · wing 7", score: 11040 },
    { name: "Dawn Rush · wing 10", score: 9870 },
  ]; return; }
  // a deep, honest mid-run state for play / codex / map / escape shots
  G.wingsCleared = 7; G.roomsEntered = 91; G.runTime = 1934;
  G.upgradeRanks = [3, 2, 2, 3, 2, 1];
  for (let i = 0; i < 58; i++) G.seenHaunts.add(i);
  for (let i = 0; i < 63; i++) G.foundRelics.add((i * 5) % 96);
  for (let i = 0; i < 41; i++) G.readNotes.add(i);
  loadWing(7);
  const p = G.player;
  applyUpgrades();
  p.hp = 72; p.sanity = 64; p.battery = 58; p.sigils = 2; p.salt = 3;
  p.score = 12480; p.shards = 845;
  const room = G.world.rooms[5];
  p.x = room.x + 150; p.y = room.y + 190; p.angle = -0.32;
  G.mouse = { x: W * 0.78, y: H * 0.34 };
  for (const r of G.world.rooms) r.seen = r.i <= 8;
  // one haunt at the cone's edge (half-seen), one pair of eyes in the dark
  G.haunts[0].x = p.x + 262; G.haunts[0].y = p.y - 104; G.haunts[0].def = HAUNTS[3 * 6 + 3]; // Sister Static, the Half-Seen
  G.objective = "Find Moon Sigils 2/3 — Bathhouse of Mirrors";
  if (G.haunts[1]) { G.haunts[1].x = p.x - 330; G.haunts[1].y = p.y + 210; G.haunts[1].def = G.world.hauntPool[0]; }
  G.saltLines = [{ x: p.x - 90, y: p.y + 80 }];
  say("Sister Static only moves while unobserved. Keep her in the light.", 30);
  updateRoom(true);
  G.cam.x = clamp(p.x - W / 2, -80, G.world.width - W + 80);
  G.cam.y = clamp(p.y - H / 2, -80, G.world.height - H + 80);
  if (shot === "codex") { G.screen = "codex"; G.codexTab = "haunts"; G.codexReturn = "play"; }
  else if (shot === "map") G.screen = "map";
  else if (shot === "escape") {
    G.wingsCleared = 12; G.roomsEntered = 144; p.score = 18960;
    G.ending = ENDINGS[0]; G.screen = "escape";
    G.best = [{ name: "Story Escape · wing 12", score: 18960 }, { name: "Nightmare · wing 9", score: 15210 },
      { name: "Relic Hunt · wing 11", score: 13980 }, { name: "Blackout · wing 7", score: 11040 }];
  } else if (shot === "death") {
    G.killer = G.haunts[0].def; G.ending = ENDINGS[1]; G.screen = "death";
  } else G.screen = "play";
}

// ---------- main loop ----------
let last = performance.now(), frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  G.time += dt;
  if (!shot) update(dt);
  else if (G.screen === "play") { // keep the staged shot alive but still
    G.dread = 0.45;
    const p = G.player;
    p.angle = Math.atan2(G.mouse.y - (p.y - G.cam.y), G.mouse.x - (p.x - G.cam.x));
  }
  if (G.screen === "title") drawTitle(ctx, G);
  else if (G.screen === "codex") drawCodex(ctx, G);
  else if (G.screen === "map") { drawGame(ctx, G); drawMap(ctx, G); }
  else if (G.screen === "stair") { drawGame(ctx, G); drawStair(ctx, G); }
  else if (G.screen === "death" || G.screen === "escape") drawEnd(ctx, G);
  else {
    drawGame(ctx, G);
    if (G.paused) {
      ctx.fillStyle = "rgba(3,5,9,0.72)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f2ead8"; ctx.textAlign = "center"; ctx.font = "bold 44px Georgia, serif";
      ctx.fillText("HELD BREATH — PAUSED", W / 2, H / 2 - 20);
      ctx.font = "18px Georgia, serif"; ctx.fillStyle = "#cbbfa5";
      ctx.fillText("P or Esc to breathe again · C codex · M atlas · N mute", W / 2, H / 2 + 26);
    }
  }
  frames++;
  if (frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shot) stageShot();
else { G.player = newPlayer(); loadWing(0); G.screen = "title"; }
window.__game = G;
window.__counts = COUNTS;
status.textContent = `Hollowmere: ${COUNTS.rooms} rooms, ${COUNTS.haunts} haunts, ${COUNTS.relics} relics. Press Enter to begin.`;
requestAnimationFrame(frame);
