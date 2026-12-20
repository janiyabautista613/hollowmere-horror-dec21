// All drawing for Hollowmere: torch-cone darkness over furnished rooms,
// half-seen haunts whose eyes outlast the light, HUD, title, codex, atlas
// map and the death / escape screens. Palette: near-black blue, candle
// amber, and one accent colour per wing.
import { WINGS, HAUNTS, RELICS, NOTES, UPGRADES, MODES, COUNTS, clamp, mulberry, angleDiff } from "./data.js";

export const W = 1280, H = 800;
const dark = document.createElement("canvas"); dark.width = W; dark.height = H;
const dctx = dark.getContext("2d");

export function modeRect(i) { return { x: 72, y: 356 + i * 58, w: 560, h: 50 }; }

function text(ctx, s, x, y, size, color, align = "left", font = "Georgia, serif", weight = "") {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.fillText(s, x, y);
}
function panel(ctx, x, y, w, h, fill = "rgba(8,12,18,0.82)", stroke = "rgba(190,170,130,0.35)") {
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
function bar(ctx, x, y, w, frac, color, label, value) {
  text(ctx, label, x, y - 1, 12, "#cbbfa5", "left", "Verdana, sans-serif", "bold");
  ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fillRect(x + 74, y - 6, w, 11);
  ctx.fillStyle = color; ctx.fillRect(x + 74, y - 6, w * clamp(frac, 0, 1), 11);
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.strokeRect(x + 74, y - 6, w, 11);
  text(ctx, value, x + 82 + w, y - 1, 12, "#e8ddc4", "left", "Verdana, sans-serif");
}

// ---------- world ----------
function drawRoom(ctx, G, room) {
  const { cam } = G, x = room.x - cam.x, y = room.y - cam.y;
  if (x + room.w < -60 || y + room.h < -60 || x > W + 60 || y > H + 60) return;
  const hue = G.world.wing.hue;
  ctx.fillStyle = `hsl(${hue} 22% 13%)`; ctx.fillRect(x, y, room.w, room.h);
  // floorboards
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * room.h / 10); ctx.lineTo(x + room.w, y + i * room.h / 10); ctx.stroke(); }
  for (let i = 1; i < 13; i++) { ctx.beginPath(); ctx.moveTo(x + i * room.w / 13, y); ctx.lineTo(x + i * room.w / 13, y + room.h); ctx.stroke(); }
  // rug
  ctx.fillStyle = `hsla(${room.rugHue} 45% 26% / 0.85)`;
  ctx.beginPath(); ctx.roundRect(x + 70, y + 58, room.w - 140, room.h - 116, 14); ctx.fill();
  ctx.strokeStyle = `hsla(${room.rugHue} 60% 55% / 0.7)`; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x + 84, y + 72, room.w - 168, room.h - 144, 10); ctx.stroke();
  ctx.strokeStyle = "rgba(232,221,196,0.25)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(x + room.w / 2, y + room.h / 2, 74, 46, 0, 0, Math.PI * 2); ctx.stroke();
  // walls
  ctx.strokeStyle = `hsl(${hue} 30% 34%)`; ctx.lineWidth = 10; ctx.strokeRect(x + 5, y + 5, room.w - 10, room.h - 10);
  ctx.strokeStyle = "rgba(232,221,196,0.35)"; ctx.lineWidth = 2; ctx.strokeRect(x + 12, y + 12, room.w - 24, room.h - 24);
  // moon window on the north wall
  const wx = x + room.w / 2 - 42;
  ctx.fillStyle = "#b9d4e8"; ctx.fillRect(wx, y + 2, 84, 26);
  ctx.fillStyle = "#eaf4ff"; ctx.beginPath(); ctx.arc(wx + 58, y + 14, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#2a2118"; ctx.lineWidth = 3; ctx.strokeRect(wx, y + 2, 84, 26);
  ctx.beginPath(); ctx.moveTo(wx + 28, y + 2); ctx.lineTo(wx + 28, y + 28); ctx.moveTo(wx + 56, y + 2); ctx.lineTo(wx + 56, y + 28); ctx.stroke();
  const grad = ctx.createLinearGradient(0, y + 28, 0, y + 170);
  grad.addColorStop(0, "rgba(160,195,230,0.20)"); grad.addColorStop(1, "rgba(160,195,230,0)");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(wx, y + 28); ctx.lineTo(wx + 84, y + 28); ctx.lineTo(wx + 130, y + 180); ctx.lineTo(wx - 46, y + 180); ctx.closePath(); ctx.fill();
  text(ctx, room.name.toUpperCase(), x + room.w / 2, y + room.h - 24, 13, "rgba(232,221,196,0.55)", "center", "Verdana, sans-serif", "bold");
}

function drawFurniture(ctx, G, f) {
  const x = f.x - G.cam.x, y = f.y - G.cam.y;
  if (x + f.w < -40 || y + f.h < -40 || x > W + 40 || y > H + 40) return;
  ctx.save(); ctx.translate(x + f.w / 2, y + f.h / 2); ctx.rotate(f.rot);
  const w = f.w, h = f.h;
  ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.ellipse(4, h / 2 + 4, w / 2, 10, 0, 0, Math.PI * 2); ctx.fill();
  const wood = "#4a3520", wood2 = "#5d4227", cloth = "#6e2f3a";
  ctx.lineWidth = 2;
  if (f.kind === "bed") {
    ctx.fillStyle = wood; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = "#cfc4ae"; ctx.fillRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
    ctx.fillStyle = cloth; ctx.fillRect(-w / 2 + 34, -h / 2 + 6, w - 40, h - 12);
    ctx.fillStyle = "#efe8d8"; ctx.fillRect(-w / 2 + 10, -h / 2 + 12, 24, h - 24);
  } else if (f.kind === "shelf" || f.kind === "wardrobe") {
    ctx.fillStyle = wood; ctx.fillRect(-w / 2, -h / 2, w, h);
    const rng = mulberry(Math.floor(f.seed * 1e6));
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `hsl(${Math.floor(rng() * 360)} 35% ${28 + rng() * 25}%)`;
      ctx.fillRect(-w / 2 + 6 + i * (w - 12) / 14, -h / 2 + 6 + rng() * 6, (w - 12) / 14 - 2, h - 14 - rng() * 8);
    }
  } else if (f.kind === "piano") {
    ctx.fillStyle = "#17130f"; ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 4);
    ctx.quadraticCurveTo(0, h / 2 + 14, -w / 2, h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#efe8d8"; ctx.fillRect(-w / 2 + 8, -h / 2 + 6, w - 16, 14);
    ctx.fillStyle = "#111"; for (let i = 0; i < 18; i++) ctx.fillRect(-w / 2 + 12 + i * (w - 24) / 18, -h / 2 + 6, 3, 9);
  } else if (f.kind === "mirror") {
    ctx.fillStyle = wood2; ctx.fillRect(-w / 2, -h / 2, w, h);
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, "#9fc4d8"); g.addColorStop(0.5, "#3d5a6b"); g.addColorStop(1, "#7fa8bd");
    ctx.fillStyle = g; ctx.fillRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14);
    ctx.fillStyle = "rgba(10,12,16,0.55)";
    ctx.beginPath(); ctx.ellipse(6, -2, 10, 16, 0, 0, Math.PI * 2); ctx.fill();
  } else if (f.kind === "bathtub") {
    ctx.fillStyle = "#b9c4c2"; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 22); ctx.fill();
    ctx.fillStyle = "#274b57"; ctx.beginPath(); ctx.roundRect(-w / 2 + 10, -h / 2 + 9, w - 20, h - 18, 16); ctx.fill();
    ctx.fillStyle = "rgba(200,230,240,0.5)";
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-w / 3 + i * w / 8, Math.sin(i * 2.4) * 8, 4, 0, Math.PI * 2); ctx.fill(); }
  } else if (f.kind === "clock") {
    ctx.fillStyle = wood; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = "#efe3c2"; ctx.beginPath(); ctx.arc(0, 0, Math.min(w, h) / 2 - 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#221a10"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h / 3); ctx.moveTo(0, 0); ctx.lineTo(w / 4, h / 6); ctx.stroke();
  } else if (f.kind === "sofa" || f.kind === "cradle") {
    ctx.fillStyle = cloth; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 12); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(-w / 2 + 8, -h / 2 + 8, w - 16, 12);
    ctx.fillStyle = "#8a4350"; ctx.fillRect(-w / 2 + 10, -6, w / 2 - 14, h / 2 - 4); ctx.fillRect(4, -6, w / 2 - 14, h / 2 - 4);
  } else {
    ctx.fillStyle = f.kind === "altar" ? "#5a5148" : wood2;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.stroke();
    ctx.fillStyle = "rgba(239,232,216,0.85)";
    ctx.fillRect(-w / 4, -h / 4, w / 3, h / 2);
    ctx.fillStyle = "#8a2f35"; ctx.fillRect(w / 8, -h / 5, w / 5, h / 2.4);
  }
  ctx.restore();
}

function drawItem(ctx, G, it) {
  if (it.taken) return;
  const x = it.x - G.cam.x, y = it.y - G.cam.y + Math.sin(G.time * 2.4 + it.bob) * 3;
  if (x < -50 || y < -50 || x > W + 50 || y > H + 50) return;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
  const colors = { sigil: "#ffd97a", relic: "#b79ce0", battery: "#7fd6a4", salt: "#f2ead8", tonic: "#e08bb0", note: "#d8c9a3" };
  glow.addColorStop(0, (colors[it.kind] || "#fff") + "cc"); glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(x, y);
  if (it.kind === "sigil") {
    ctx.strokeStyle = "#ffd97a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(11, 9); ctx.lineTo(-11, 9); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (it.kind === "battery") {
    ctx.fillStyle = "#22392b"; ctx.fillRect(-8, -13, 16, 26);
    ctx.fillStyle = "#7fd6a4"; ctx.fillRect(-5, -8, 10, 16);
    ctx.fillStyle = "#c9c9c9"; ctx.fillRect(-4, -17, 8, 4);
  } else if (it.kind === "note") {
    ctx.rotate(-0.18); ctx.fillStyle = "#e8ddc4"; ctx.fillRect(-13, -16, 26, 32);
    ctx.strokeStyle = "#6b5b3e"; ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-8, -9 + i * 6); ctx.lineTo(8 - (i % 2) * 5, -9 + i * 6); ctx.stroke(); }
  } else if (it.kind === "salt") {
    ctx.fillStyle = "#e9e2d0"; ctx.beginPath(); ctx.moveTo(-9, 13); ctx.lineTo(0, -14); ctx.lineTo(9, 13); ctx.closePath(); ctx.fill();
  } else if (it.kind === "tonic") {
    ctx.fillStyle = "#5e2438"; ctx.fillRect(-7, -6, 14, 20);
    ctx.fillStyle = "#e08bb0"; ctx.fillRect(-5, -2, 10, 13); ctx.fillRect(-3, -14, 6, 8);
  } else {
    ctx.rotate(G.time * 1.2 + it.bob);
    ctx.fillStyle = "#b79ce0";
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 0); ctx.lineTo(0, 14); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#efe6ff"; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, G) {
  const p = G.player, x = p.x - G.cam.x, y = p.y - G.cam.y;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.beginPath(); ctx.ellipse(3, 18, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  const step = Math.sin(G.time * (p.moving ? 11 : 2)) * (p.moving ? 5 : 1);
  ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(-8 + step, 22); ctx.moveTo(6, 8); ctx.lineTo(8 - step, 22); ctx.stroke();
  const grad = ctx.createLinearGradient(0, -26, 0, 20);
  grad.addColorStop(0, "#3d5a6b"); grad.addColorStop(1, "#16202b");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(-16, 16); ctx.quadraticCurveTo(-19, -14, 0, -24);
  ctx.quadraticCurveTo(19, -14, 16, 16); ctx.quadraticCurveTo(0, 22, -16, 16); ctx.fill();
  ctx.strokeStyle = "#d8b25e"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-13, 12); ctx.quadraticCurveTo(0, 18, 13, 12); ctx.stroke();
  // hood + face turned toward the mouse
  const fx = Math.cos(p.angle) * 5, fy = Math.sin(p.angle) * 4;
  ctx.fillStyle = "#24384a"; ctx.beginPath(); ctx.arc(fx * 0.4, -16, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8c9a8"; ctx.beginPath(); ctx.arc(fx, -15 + fy, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2a1c12";
  ctx.beginPath(); ctx.arc(fx - 3, -16 + fy, 1.5, 0, Math.PI * 2); ctx.arc(fx + 3, -16 + fy, 1.5, 0, Math.PI * 2); ctx.fill();
  // torch arm
  const tx = Math.cos(p.angle) * 24, ty = Math.sin(p.angle) * 20 - 4;
  ctx.strokeStyle = "#2c4356"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.fillStyle = "#111"; ctx.save(); ctx.translate(tx, ty); ctx.rotate(p.angle);
  ctx.fillRect(-4, -5, 16, 10); ctx.fillStyle = "#ffd97a"; ctx.fillRect(11, -4, 4, 8); ctx.restore();
  ctx.restore();
}

function drawHauntFigure(ctx, x, y, def, scale, alpha, time, facing) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.ellipse(2, 34, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  const sway = Math.sin(time * 1.7 + x * 0.01) * 3;
  const grad = ctx.createLinearGradient(0, -52, 0, 38);
  grad.addColorStop(0, "#232a36"); grad.addColorStop(0.6, "#0c1017"); grad.addColorStop(1, "rgba(5,7,11,0.15)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-17 + sway, 36); ctx.quadraticCurveTo(-21, -20, -8, -44);
  ctx.quadraticCurveTo(0, -54, 9, -44); ctx.quadraticCurveTo(21, -18, 17 - sway, 36);
  ctx.quadraticCurveTo(8, 28, 3, 38); ctx.quadraticCurveTo(-4, 28, -9, 38);
  ctx.quadraticCurveTo(-14, 29, -17 + sway, 36); ctx.fill();
  // long arms
  ctx.strokeStyle = "#141a24"; ctx.lineWidth = 7; ctx.lineCap = "round";
  const reach = Math.cos(facing) * 8;
  ctx.beginPath(); ctx.moveTo(-13, -22); ctx.quadraticCurveTo(-24, 4, -19 + sway, 26 + reach);
  ctx.moveTo(13, -22); ctx.quadraticCurveTo(24, 4, 19 - sway, 26 - reach); ctx.stroke();
  ctx.strokeStyle = "rgba(210,205,190,0.75)"; ctx.lineWidth = 1.3;
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(s * 19, 26); ctx.lineTo(s * 19 + i * 3, 33); ctx.stroke();
  }
  // pale mask, half in shadow
  ctx.fillStyle = def.color;
  ctx.beginPath(); ctx.ellipse(sway * 0.4, -40, 10.5, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(5,7,11,0.72)";
  ctx.beginPath(); ctx.ellipse(sway * 0.4 + 6, -40, 7, 14, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
  ctx.fillStyle = "#05070b";
  ctx.beginPath(); ctx.ellipse(sway * 0.4 - 4, -43, 2.4, 4.2, 0, 0, Math.PI * 2);
  ctx.ellipse(sway * 0.4 + 4.5, -43, 2.4, 4.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(sway * 0.4, -31, 2.6, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawGame(ctx, G) {
  const { world, player: p, cam } = G;
  ctx.fillStyle = "#05070b"; ctx.fillRect(0, 0, W, H);
  for (const d of world.doors) {
    const r = d.rect;
    ctx.fillStyle = "#2c2117"; ctx.fillRect(r.x - cam.x, r.y - cam.y, r.w, r.h);
    ctx.strokeStyle = "rgba(216,178,94,0.4)"; ctx.lineWidth = 2;
    ctx.strokeRect(r.x - cam.x + 3, r.y - cam.y + 3, r.w - 6, r.h - 6);
  }
  for (const room of world.rooms) drawRoom(ctx, G, room);
  // exit stair
  const ex = world.exit.x - cam.x, ey = world.exit.y - cam.y;
  ctx.save(); ctx.translate(ex, ey);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = `hsl(42 30% ${16 + i * 5}%)`; ctx.fillRect(-52 + i * 6, -34 + i * 12, 104 - i * 12, 12); }
  ctx.strokeStyle = p.sigils >= 3 ? "#ffd97a" : "rgba(232,221,196,0.4)"; ctx.lineWidth = 3;
  ctx.strokeRect(-56, -42, 112, 84);
  text(ctx, p.sigils >= 3 ? "STAIR OPEN — E" : `SEALED ${p.sigils}/3 SIGILS`, 0, -58, 14, p.sigils >= 3 ? "#ffd97a" : "#cbbfa5", "center", "Verdana, sans-serif", "bold");
  ctx.restore();
  for (const f of world.furniture) drawFurniture(ctx, G, f);
  for (const c of world.candles) {
    if (!c.lit) continue;
    const x = c.x - cam.x, y = c.y - cam.y;
    ctx.fillStyle = "#e8ddc4"; ctx.fillRect(x - 3, y - 4, 6, 14);
    const fl = 1 + Math.sin(G.time * 9 + c.flick) * 0.25;
    ctx.fillStyle = "#ffb84d"; ctx.beginPath(); ctx.ellipse(x, y - 10, 4, 8 * fl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.ellipse(x, y - 8, 2, 4 * fl, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const it of world.items) drawItem(ctx, G, it);
  // salt lines
  for (const s of G.saltLines) {
    ctx.strokeStyle = "rgba(242,234,216,0.9)"; ctx.lineWidth = 4; ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(s.x - cam.x, s.y - cam.y, 46, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const h of G.haunts) drawHauntFigure(ctx, h.x - cam.x, h.y - cam.y, h.def, 1.15, 0.96, G.time, h.angle);
  drawPlayer(ctx, G);

  // ---- darkness with torch cone cut out ----
  const px = p.x - cam.x, py = p.y - cam.y;
  dctx.clearRect(0, 0, W, H);
  dctx.globalCompositeOperation = "source-over";
  const dreadPulse = 0.90 + Math.sin(G.time * 2.2) * 0.015 + G.dread * 0.05;
  dctx.fillStyle = `rgba(2,4,9,${G.mode.id === "blackout" ? 0.97 : dreadPulse})`;
  dctx.fillRect(0, 0, W, H);
  dctx.globalCompositeOperation = "destination-out";
  const cut = (x, y, r, a) => {
    const g = dctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.65, `rgba(0,0,0,${a * 0.55})`); g.addColorStop(1, "rgba(0,0,0,0)");
    dctx.fillStyle = g; dctx.beginPath(); dctx.arc(x, y, r, 0, Math.PI * 2); dctx.fill();
  };
  if (G.mode.id !== "blackout") cut(px, py, 195, 0.62);
  for (const c of world.candles) if (c.lit) cut(c.x - cam.x, c.y - cam.y, 120, 0.75);
  for (const it of world.items) if (!it.taken && it.kind === "sigil") cut(it.x - cam.x, it.y - cam.y, 90, 0.6);
  cut(ex, ey, 130, p.sigils >= 3 ? 0.8 : 0.4);
  // the cone itself
  const flicker = 1 + Math.sin(G.time * 23) * 0.012 + (p.battery < 18 ? Math.sin(G.time * 31) * 0.05 : 0);
  const coneLen = (330 + G.upgradeRanks[0] * 14) * (0.45 + 0.55 * clamp(p.battery / 60, 0, 1)) * flicker * (p.dim ? 0.58 : 1);
  const half = (0.46 + G.upgradeRanks[1] * 0.035) * (p.dim ? 0.72 : 1);
  const cg = dctx.createRadialGradient(px, py, 10, px, py, coneLen);
  cg.addColorStop(0, "rgba(0,0,0,0.98)"); cg.addColorStop(0.55, "rgba(0,0,0,0.88)"); cg.addColorStop(1, "rgba(0,0,0,0)");
  dctx.fillStyle = cg;
  dctx.beginPath(); dctx.moveTo(px, py);
  dctx.arc(px, py, coneLen, p.angle - half, p.angle + half); dctx.closePath(); dctx.fill();
  ctx.drawImage(dark, 0, 0);
  // warm tint inside the cone
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  const wg = ctx.createRadialGradient(px, py, 10, px, py, coneLen);
  wg.addColorStop(0, "rgba(255,190,90,0.55)"); wg.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, coneLen, p.angle - half, p.angle + half); ctx.closePath(); ctx.fill();
  ctx.restore();

  // half-seen: eyes + faint silhouette beyond the light
  for (const h of G.haunts) {
    const hx = h.x - cam.x, hy = h.y - cam.y;
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    const inCone = Math.abs(angleDiff(Math.atan2(h.y - p.y, h.x - p.x), p.angle)) < half && d < coneLen;
    if (!inCone && d < 560) {
      drawHauntFigure(ctx, hx, hy, h.def, 1.15, clamp(0.34 - d / 2200, 0.08, 0.3), G.time, h.angle);
      ctx.fillStyle = h.def.color;
      const ey2 = hy - 49;
      ctx.globalAlpha = clamp(1.1 - d / 520, 0.25, 0.95);
      ctx.beginPath(); ctx.arc(hx - 4, ey2, 2.2, 0, Math.PI * 2); ctx.arc(hx + 4.5, ey2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (d < 300) text(ctx, h.def.name, hx, hy - 86, 13, "rgba(232,221,196,0.75)", "center", "Georgia, serif", "italic");
  }
  // relic glints through walls (upgrade)
  if (G.upgradeRanks[5] > 0) {
    for (const it of world.items) {
      if (it.taken || it.kind !== "relic") continue;
      text(ctx, "✦", it.x - cam.x, it.y - cam.y, 16, "rgba(183,156,224,0.8)", "center");
    }
  }
  // vignette + grain
  const vg = ctx.createRadialGradient(W / 2, H / 2, 320, W / 2, H / 2, 780);
  vg.addColorStop(0, "transparent"); vg.addColorStop(1, `rgba(0,0,0,${0.55 + G.dread * 0.3})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  const gr = mulberry(Math.floor(G.time * 12));
  for (let i = 0; i < 90; i++) ctx.fillRect(gr() * W, gr() * H, 1.4, 1.4);
  if (p.hurtFlash > 0) { ctx.fillStyle = `rgba(140,20,30,${p.hurtFlash * 0.35})`; ctx.fillRect(0, 0, W, H); }

  drawHud(ctx, G);
}

function drawHud(ctx, G) {
  const p = G.player;
  panel(ctx, 18, 16, 392, 118);
  text(ctx, `WING ${G.wingIdx + 1}/12 · ${G.world.wing.name.toUpperCase()}`, 34, 38, 15, G.world.wing.accent, "left", "Verdana, sans-serif", "bold");
  bar(ctx, 34, 64, 118, p.hp / 100, "#c94f5e", "HEALTH", Math.ceil(p.hp));
  bar(ctx, 34, 88, 118, p.sanity / p.maxSanity, "#b79ce0", "SANITY", Math.ceil(p.sanity));
  bar(ctx, 34, 112, 118, p.battery / p.maxBattery, p.battery < 18 ? "#e87f7f" : "#ffd97a", "TORCH", `${Math.ceil(p.battery)}%`);
  text(ctx, `SCORE ${p.score}`, 394, 64, 15, "#ffd97a", "right", "Verdana, sans-serif", "bold");
  text(ctx, `SHARDS ✦ ${p.shards}`, 394, 88, 12.5, "#b79ce0", "right", "Verdana, sans-serif");
  text(ctx, `SALT ${p.salt} · Q`, 394, 112, 12.5, "#f2ead8", "right", "Verdana, sans-serif");
  // sigils
  for (let i = 0; i < 3; i++) {
    const x = 452 + i * 40, y = 44;
    ctx.strokeStyle = i < p.sigils ? "#ffd97a" : "rgba(255,255,255,0.3)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke();
    if (i < p.sigils) { ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
  }
  text(ctx, "MOON SIGILS", 492, 74, 11, "#cbbfa5", "center", "Verdana, sans-serif", "bold");
  const room = G.currentRoom;
  text(ctx, room ? room.name : "— the walls between —", 760, 36, 17, "rgba(232,221,196,0.9)", "center", "Georgia, serif", "italic");
  text(ctx, G.objective, 760, 62, 13, "#ffd97a", "center", "Verdana, sans-serif", "bold");
  // minimap
  const mx = W - 218, my = 16, cw = 46, ch = 34;
  panel(ctx, mx - 10, my - 6, cw * 4 + 20, ch * 3 + 44);
  text(ctx, "ATLAS · M", mx + cw * 2, my + 8, 11, "#cbbfa5", "center", "Verdana, sans-serif", "bold");
  for (const r of G.world.rooms) {
    const x = mx + r.c * cw, y = my + 20 + r.r * ch;
    ctx.fillStyle = r.seen ? `hsla(${G.world.wing.hue} 40% 32% / 0.9)` : "rgba(255,255,255,0.06)";
    ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
    if (r.i === G.world.exit.room && r.seen) text(ctx, "STAIR", x + cw / 2, y + ch / 2, 9, "#ffd97a", "center", "Verdana, sans-serif", "bold");
  }
  const pr = G.currentRoom;
  if (pr) { ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.arc(mx + pr.c * cw + cw / 2, my + 20 + pr.r * ch + ch / 2, 5, 0, Math.PI * 2); ctx.fill(); }
  for (const h of G.haunts) {
    if (Math.hypot(h.x - p.x, h.y - p.y) < 260) {
      ctx.fillStyle = "#e87f7f";
      ctx.beginPath(); ctx.arc(mx + (h.x / G.world.width) * cw * 4, my + 20 + (h.y / G.world.height) * ch * 3, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (G.message && G.time < G.messageUntil) {
    panel(ctx, W / 2 - 360, H - 108, 720, 54, "rgba(8,12,18,0.88)");
    text(ctx, G.message, W / 2, H - 81, 16, "#e8ddc4", "center", "Georgia, serif", "italic");
  }
  text(ctx, "WASD move · mouse torch · Shift sprint · E interact · Q salt · F dim/bright · C codex · M atlas · P pause", W / 2, H - 22, 12.5, "rgba(203,191,165,0.75)", "center", "Verdana, sans-serif");
  if (G.mode.id === "speedrun") text(ctx, `DAWN IN ${Math.max(0, Math.ceil(G.dawnTimer))}s`, W / 2, 88, 16, "#e87f7f", "center", "Verdana, sans-serif", "bold");
}

// ---------- screens ----------
function backdrop(ctx, G, wingIdx = 0) {
  const hue = WINGS[wingIdx % 12].hue;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `hsl(${hue} 35% 7%)`); g.addColorStop(0.6, "#05070b"); g.addColorStop(1, "#02030a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // manor silhouette with lit windows
  ctx.fillStyle = "#0a0e16";
  ctx.beginPath();
  ctx.moveTo(760, 800); ctx.lineTo(760, 330); ctx.lineTo(820, 250); ctx.lineTo(880, 330);
  ctx.lineTo(880, 210); ctx.lineTo(950, 120); ctx.lineTo(1020, 210); ctx.lineTo(1020, 300);
  ctx.lineTo(1090, 230); ctx.lineTo(1160, 300); ctx.lineTo(1160, 800); ctx.closePath(); ctx.fill();
  const rng = mulberry(42);
  for (let i = 0; i < 46; i++) {
    const x = 785 + rng() * 350, y = 240 + rng() * 500, lit = rng() > 0.55;
    ctx.fillStyle = lit ? "rgba(255,196,92,0.9)" : "rgba(120,150,180,0.18)";
    ctx.fillRect(x, y, 13, 19);
  }
  ctx.fillStyle = "#eaf4ff"; ctx.beginPath(); ctx.arc(1152, 108, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `hsl(${hue} 35% 7%)`; ctx.beginPath(); ctx.arc(1132, 96, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 90; i++) ctx.fillRect(rng() * W, rng() * 340, 1.6, 1.6);
  // fog
  for (let i = 0; i < 7; i++) {
    const y = 620 + i * 26 + Math.sin(G.time * 0.4 + i) * 8;
    const fg = ctx.createLinearGradient(0, y - 30, 0, y + 30);
    fg.addColorStop(0, "transparent"); fg.addColorStop(0.5, "rgba(170,195,220,0.10)"); fg.addColorStop(1, "transparent");
    ctx.fillStyle = fg; ctx.fillRect(0, y - 30, W, 60);
  }
}

export function drawTitle(ctx, G) {
  backdrop(ctx, G, 11);
  drawHauntFigure(ctx, 1010, 560, HAUNTS[66], 2.6, 0.92, G.time, 0);
  drawHauntFigure(ctx, 880, 640, HAUNTS[18], 1.7, 0.55, G.time, 0);
  text(ctx, "H O L L O W M E R E", 72, 86, 64, "#f2ead8", "left", "Georgia, serif", "bold");
  text(ctx, "The house has 144 rooms. Something is standing in most of them.", 74, 132, 19, "#cbbfa5", "left", "Georgia, serif", "italic");
  const stats = [
    [`${COUNTS.rooms}`, "ROOMS"], [`${COUNTS.haunts}`, "HAUNTS"], [`${COUNTS.relics}`, "RELICS"],
    [`${COUNTS.notes}`, "LORE NOTES"], [`${COUNTS.upgrades}`, "UPGRADES"], [`${COUNTS.modes}`, "MODES"], [`${COUNTS.endings}`, "ENDINGS"],
  ];
  stats.forEach(([n, label], i) => {
    const x = 72 + i * 92;
    panel(ctx, x, 168, 84, 64);
    text(ctx, n, x + 42, 192, 27, "#ffd97a", "center", "Georgia, serif", "bold");
    text(ctx, label, x + 42, 218, 9.5, "#cbbfa5", "center", "Verdana, sans-serif", "bold");
  });
  text(ctx, "HOW TO SURVIVE", 72, 262, 15, "#ffd97a", "left", "Verdana, sans-serif", "bold");
  const how = [
    "WASD move · mouse aims the torch cone · Shift sprints (loud)",
    "Collect 3 Moon Sigils per wing, take the stair — 12 wings to dawn.",
    "Dim with F, drop salt with Q, rest by candles. Battery is courage.",
  ];
  how.forEach((s, i) => text(ctx, s, 72, 286 + i * 20, 14.5, "#e8ddc4"));
  text(ctx, "CHOOSE A MODE — CLICK OR PRESS 1–6, ENTER TO BEGIN", 72, 340, 13, "#cbbfa5", "left", "Verdana, sans-serif", "bold");
  MODES.forEach((m, i) => {
    const r = modeRect(i), sel = G.modeIndex === i;
    panel(ctx, r.x, r.y, r.w, r.h, sel ? "rgba(64,48,20,0.9)" : "rgba(8,12,18,0.78)", sel ? "#ffd97a" : "rgba(190,170,130,0.3)");
    text(ctx, `${i + 1}`, r.x + 26, r.y + 25, 20, sel ? "#ffd97a" : "#8a7c5f", "center", "Georgia, serif", "bold");
    text(ctx, m.name, r.x + 52, r.y + 17, 18, sel ? "#fff3cf" : "#e8ddc4", "left", "Georgia, serif", "bold");
    text(ctx, m.desc, r.x + 52, r.y + 37, 12.5, "#b6a888");
    text(ctx, `×${m.score}`, r.x + r.w - 18, r.y + 25, 15, "#ffd97a", "right", "Verdana, sans-serif", "bold");
  });
  // best table
  panel(ctx, 676, 356, 250, 348);
  text(ctx, "HOUSE LEDGER", 801, 384, 15, "#ffd97a", "center", "Verdana, sans-serif", "bold");
  text(ctx, "best escapes & tenants", 801, 406, 12, "#b6a888", "center", "Georgia, serif", "italic");
  const rows = G.best.length ? G.best : [{ name: "— no one yet —", score: 0, wing: 0 }];
  rows.slice(0, 8).forEach((b, i) => {
    text(ctx, `${i + 1}. ${b.name}`, 694, 438 + i * 30, 13.5, "#e8ddc4");
    text(ctx, `${b.score}`, 908, 438 + i * 30, 13.5, "#ffd97a", "right", "Verdana, sans-serif", "bold");
  });
  text(ctx, "C codex · 72 haunts, 96 relics", 801, 684, 12.5, "#b6a888", "center", "Verdana, sans-serif");
  text(ctx, "ENTER — step inside", 352, 756, 20, "#ffd97a", "center", "Georgia, serif", "bold");
}

export function drawCodex(ctx, G) {
  backdrop(ctx, G, 1);
  text(ctx, "THE HOLLOWMERE CODEX", 64, 52, 34, "#f2ead8", "left", "Georgia, serif", "bold");
  const tabs = [
    ["haunts", `HAUNTS ${G.seenHaunts.size}/${COUNTS.haunts}`],
    ["relics", `RELICS ${G.foundRelics.size}/${COUNTS.relics}`],
    ["notes", `NOTES ${G.readNotes.size}/${COUNTS.notes}`],
    ["upgrades", `UPGRADES ${G.upgradeRanks.reduce((a, b) => a + b, 0)}/${COUNTS.upgrades}`],
  ];
  tabs.forEach(([id, label], i) => {
    const x = 64 + i * 238, sel = G.codexTab === id;
    panel(ctx, x, 84, 224, 42, sel ? "rgba(64,48,20,0.92)" : "rgba(8,12,18,0.8)", sel ? "#ffd97a" : "rgba(190,170,130,0.3)");
    text(ctx, label, x + 112, 105, 14, sel ? "#fff3cf" : "#cbbfa5", "center", "Verdana, sans-serif", "bold");
  });
  if (G.codexTab === "haunts") {
    HAUNTS.forEach((h, i) => {
      const col = i % 12, row = Math.floor(i / 12);
      const x = 64 + col * 96, y = 146 + row * 78;
      const seen = G.seenHaunts.has(h.id) || G.shotMode;
      panel(ctx, x, y, 88, 70, seen ? "rgba(20,16,28,0.92)" : "rgba(8,10,14,0.7)");
      drawHauntFigure(ctx, x + 44, y + 40, h, 0.52, seen ? 0.95 : 0.22, G.time + i, 0);
      text(ctx, seen ? h.name.split(",")[0].replace("The ", "") : "???", x + 44, y + 62, 8.5, seen ? "#e8ddc4" : "#5c5546", "center", "Verdana, sans-serif", "bold");
    });
    text(ctx, "12 families × 6 epithets = 72 haunts. Sister Static only moves unobserved. Mother Moth loves a bright torch.", W / 2, 640, 14.5, "#cbbfa5", "center", "Georgia, serif", "italic");
  } else if (G.codexTab === "relics") {
    RELICS.forEach((r, i) => {
      const col = i % 16, row = Math.floor(i / 16);
      const x = 64 + col * 72, y = 146 + row * 78;
      const found = G.foundRelics.has(r.id) || G.shotMode;
      panel(ctx, x, y, 64, 70, found ? "rgba(28,20,44,0.92)" : "rgba(8,10,14,0.7)");
      ctx.save(); ctx.translate(x + 32, y + 26); ctx.rotate(0.6);
      ctx.fillStyle = found ? "#b79ce0" : "#333a44";
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 0); ctx.lineTo(0, 13); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill(); ctx.restore();
      text(ctx, found ? r.name.split(" ").slice(1).join(" ") : "???", x + 32, y + 54, 8, found ? "#e8ddc4" : "#5c5546", "center", "Verdana, sans-serif", "bold");
      if (found) text(ctx, `✦${r.value}`, x + 32, y + 65, 8.5, "#ffd97a", "center", "Verdana, sans-serif");
    });
    text(ctx, "16 kinds × 6 materials = 96 relics. Each one melts into upgrade shards.", W / 2, 640, 14.5, "#cbbfa5", "center", "Georgia, serif", "italic");
  } else if (G.codexTab === "notes") {
    NOTES.forEach((n, i) => {
      const col = i % 10, row = Math.floor(i / 10);
      const x = 64 + col * 116, y = 146 + row * 78;
      const read = G.readNotes.has(n.id) || G.shotMode;
      panel(ctx, x, y, 108, 70, read ? "rgba(44,36,20,0.92)" : "rgba(8,10,14,0.7)");
      text(ctx, read ? `NOTE ${n.id + 1}` : "???", x + 54, y + 22, 12, read ? "#ffd97a" : "#5c5546", "center", "Verdana, sans-serif", "bold");
      text(ctx, read ? WINGS[n.wing].name.split(" ").slice(0, 2).join(" ") : "unread", x + 54, y + 44, 10, "#cbbfa5", "center");
    });
    text(ctx, "60 notes, five per wing. The last tenants wrote them. Some are still writing.", W / 2, 640, 14.5, "#cbbfa5", "center", "Georgia, serif", "italic");
  } else {
    UPGRADES.forEach((u, i) => {
      const col = i % 6, row = Math.floor(i / 6);
      const x = 64 + col * 192, y = 146 + row * 78;
      const owned = G.upgradeRanks[u.track] >= u.rank || G.shotMode;
      panel(ctx, x, y, 182, 70, owned ? "rgba(20,40,32,0.92)" : "rgba(8,10,14,0.75)");
      text(ctx, `${u.icon} ${u.name} ${"I".repeat(u.rank)}`, x + 91, y + 22, 13, owned ? "#9fd6c0" : "#cbbfa5", "center", "Verdana, sans-serif", "bold");
      text(ctx, u.desc, x + 91, y + 44, 11, "#b6a888", "center");
      text(ctx, `✦ ${u.cost}`, x + 91, y + 60, 11, "#ffd97a", "center", "Verdana, sans-serif");
    });
    text(ctx, "6 tracks × 6 ranks = 36 upgrades. Buy them on the stair between wings (keys 1–6).", W / 2, 640, 14.5, "#cbbfa5", "center", "Georgia, serif", "italic");
  }
  // wing atlas strip: 12 wings x 12 rooms = 144
  text(ctx, "ATLAS — 12 WINGS × 12 ROOMS = 144 ROOMS", 64, 682, 12, "#cbbfa5", "left", "Verdana, sans-serif", "bold");
  WINGS.forEach((w, wi) => {
    for (let r = 0; r < 12; r++) {
      const x = 64 + wi * 96 + (r % 4) * 21, y = 700 + Math.floor(r / 4) * 21;
      ctx.fillStyle = wi < G.wingIdx || G.shotMode ? w.accent : wi === G.wingIdx ? "#ffd97a" : "rgba(255,255,255,0.14)";
      ctx.fillRect(x, y, 17, 17);
    }
    text(ctx, `${wi + 1}`, 64 + wi * 96 + 40, 772, 11, "#b6a888", "center", "Verdana, sans-serif", "bold");
  });
  text(ctx, "Tab / ← → switch · Esc back", W - 64, 52, 13, "#b6a888", "right", "Verdana, sans-serif");
}

export function drawMap(ctx, G) {
  ctx.fillStyle = "rgba(3,5,9,0.88)"; ctx.fillRect(0, 0, W, H);
  text(ctx, `ATLAS — WING ${G.wingIdx + 1}: ${G.world.wing.name.toUpperCase()}`, W / 2, 64, 28, "#f2ead8", "center", "Georgia, serif", "bold");
  text(ctx, G.world.wing.mood, W / 2, 98, 16, "#cbbfa5", "center", "Georgia, serif", "italic");
  const cw = 268, ch = 168, ox = (W - cw * 4) / 2, oy = 130;
  for (const d of G.world.doors) {
    const A = G.world.rooms[d.a], B = G.world.rooms[d.b];
    if (!A.seen && !B.seen && !G.shotMode) continue;
    ctx.strokeStyle = "rgba(216,178,94,0.55)"; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(ox + A.c * cw + cw / 2, oy + A.r * ch + ch / 2);
    ctx.lineTo(ox + B.c * cw + cw / 2, oy + B.r * ch + ch / 2); ctx.stroke();
  }
  for (const r of G.world.rooms) {
    const x = ox + r.c * cw + 8, y = oy + r.r * ch + 8;
    const seen = r.seen || G.shotMode;
    panel(ctx, x, y, cw - 16, ch - 16, seen ? `hsla(${G.world.wing.hue} 35% 16% / 0.95)` : "rgba(10,12,16,0.9)");
    if (seen) {
      text(ctx, r.kind.toUpperCase(), x + (cw - 16) / 2, y + 44, 16, "#e8ddc4", "center", "Verdana, sans-serif", "bold");
      text(ctx, r.name.replace(r.kind, "").trim(), x + (cw - 16) / 2, y + 70, 13, "#b6a888", "center", "Georgia, serif", "italic");
      const sig = G.world.items.some((it) => it.kind === "sigil" && !it.taken && it.room === r.i);
      if (sig) text(ctx, "◉ sigil", x + (cw - 16) / 2, y + 102, 13, "#ffd97a", "center", "Verdana, sans-serif", "bold");
      if (r.i === G.world.exit.room) text(ctx, "STAIR ↑", x + (cw - 16) / 2, y + 102, 15, "#ffd97a", "center", "Verdana, sans-serif", "bold");
      if (G.currentRoom && r.i === G.currentRoom.i) text(ctx, "YOU ARE HERE", x + (cw - 16) / 2, y + 128, 12, "#7fd6a4", "center", "Verdana, sans-serif", "bold");
    } else {
      text(ctx, "?", x + (cw - 16) / 2, y + (ch - 16) / 2, 34, "#3d4450", "center", "Georgia, serif", "bold");
    }
  }
  text(ctx, "144 rooms in the house · this wing holds 12 · M or Esc to close", W / 2, H - 42, 14, "#b6a888", "center", "Verdana, sans-serif");
}

export function drawEnd(ctx, G) {
  const won = G.screen === "escape";
  backdrop(ctx, G, won ? 5 : 11);
  if (!won) drawHauntFigure(ctx, W / 2, 470, G.killer || HAUNTS[66], 3.4, 0.95, G.time, 0);
  else {
    const g = ctx.createRadialGradient(W / 2, 552, 20, W / 2, 552, 420);
    g.addColorStop(0, "rgba(255,214,140,0.85)"); g.addColorStop(1, "transparent");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(W / 2, 552, 46, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, won ? "YOU ESCAPED HOLLOWMERE" : "THE HOUSE KEEPS YOU", W / 2, 96, 46, won ? "#ffd97a" : "#e87f7f", "center", "Georgia, serif", "bold");
  text(ctx, G.ending.name.toUpperCase() + " ENDING", W / 2, 140, 17, "#cbbfa5", "center", "Verdana, sans-serif", "bold");
  text(ctx, G.ending.text, W / 2, 172, 18, "#e8ddc4", "center", "Georgia, serif", "italic");
  const p = G.player;
  const rows = [
    ["Final score", p.score], ["Mode", G.mode.name],
    ["Wings cleared", `${G.wingsCleared} / 12`], ["Rooms entered", `${G.roomsEntered} / ${COUNTS.rooms}`],
    ["Haunts seen", `${G.seenHaunts.size} / ${COUNTS.haunts}`], ["Relics found", `${G.foundRelics.size} / ${COUNTS.relics}`],
    ["Notes read", `${G.readNotes.size} / ${COUNTS.notes}`], ["Time in the dark", `${Math.floor(G.runTime / 60)}:${String(Math.floor(G.runTime % 60)).padStart(2, "0")}`],
  ];
  panel(ctx, W / 2 - 300, 206, 600, 252);
  rows.forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = W / 2 - 272 + col * 292, y = 240 + row * 52;
    text(ctx, k.toUpperCase(), x, y - 10, 11, "#b6a888", "left", "Verdana, sans-serif", "bold");
    text(ctx, String(v), x, y + 14, 21, "#ffd97a", "left", "Georgia, serif", "bold");
  });
  text(ctx, "HOUSE LEDGER — BEST RUNS", W / 2, 640, 14, "#ffd97a", "center", "Verdana, sans-serif", "bold");
  (G.best.length ? G.best : [{ name: "—", score: 0 }]).slice(0, 5).forEach((b, i) => {
    text(ctx, `${i + 1}. ${b.name}`, W / 2 - 220, 670 + i * 24, 14, "#e8ddc4");
    text(ctx, String(b.score), W / 2 + 220, 670 + i * 24, 14, "#ffd97a", "right", "Verdana, sans-serif", "bold");
  });
  text(ctx, "ENTER — knock again · Esc — title", W / 2, 772, 17, "#f2ead8", "center", "Georgia, serif", "bold");
}

export function drawStair(ctx, G) {
  ctx.fillStyle = "rgba(3,5,9,0.82)"; ctx.fillRect(0, 0, W, H);
  text(ctx, `WING ${G.wingIdx + 1} CLEARED`, W / 2, 92, 38, "#ffd97a", "center", "Georgia, serif", "bold");
  text(ctx, `The stair breathes. Spend shards (✦ ${G.player.shards}) before wing ${G.wingIdx + 2}: ${WINGS[(G.wingIdx + 1) % 12].name}`, W / 2, 134, 17, "#e8ddc4", "center", "Georgia, serif", "italic");
  UPGRADES.filter((u) => u.rank === G.upgradeRanks[u.track] + 1).forEach((u, i) => {
    const x = 92 + (i % 3) * 376, y = 190 + Math.floor(i / 3) * 190;
    const afford = G.player.shards >= u.cost;
    panel(ctx, x, y, 352, 164, afford ? "rgba(20,40,32,0.94)" : "rgba(10,12,16,0.9)", afford ? "#7fd6a4" : "rgba(190,170,130,0.3)");
    text(ctx, `${i + 1}`, x + 30, y + 36, 24, "#ffd97a", "center", "Georgia, serif", "bold");
    text(ctx, `${u.icon} ${u.name}`, x + 62, y + 32, 20, "#f2ead8", "left", "Georgia, serif", "bold");
    text(ctx, `Rank ${u.rank} of 6 · ${u.desc}`, x + 62, y + 62, 14, "#b6a888");
    text(ctx, `✦ ${u.cost} shards`, x + 62, y + 96, 16, afford ? "#ffd97a" : "#e87f7f", "left", "Verdana, sans-serif", "bold");
    text(ctx, "●".repeat(u.rank) + "○".repeat(6 - u.rank), x + 62, y + 128, 16, "#7fd6a4");
  });
  text(ctx, "Press 1–6 to buy · ENTER to descend", W / 2, H - 64, 19, "#ffd97a", "center", "Georgia, serif", "bold");
}
