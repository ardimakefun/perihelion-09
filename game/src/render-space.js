// High-craft space sector renderer: painted nebulae, procedural shaded planets, drift arc, hero ship, and spectro-scan.

import { BIOME_TYPES } from './catalog.js';
import { HUD_LAYOUT, PALETTE } from './config.js';
import { createRng, fbm2d } from './rng.js';
import { drawCard, drawGrid, drawPoly, fillCircle, uiFont } from './ui-kit.js';

const planetSpriteCache = new Map();
const nebulaCache = new Map();

function getNebulaCanvas(world) {
  const key = `${world.node.id}_${world.node.seed}`;
  if (nebulaCache.has(key)) return nebulaCache.get(key);

  const c = document.createElement('canvas');
  c.width = HUD_LAYOUT.viewport.w;
  c.height = HUD_LAYOUT.viewport.h;
  const g = c.getContext('2d');
  const rng = createRng(world.node.seed ^ 0x1337);

  const bg = g.createLinearGradient(0, 0, c.width, c.height);
  bg.addColorStop(0, '#0c1226'); bg.addColorStop(0.55, '#131b38'); bg.addColorStop(1, '#090e1d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);

  for (const cl of [
    { x: c.width * 0.28, y: c.height * 0.34, r: 340, col: world.node.nebulaA },
    { x: c.width * 0.72, y: c.height * 0.62, r: 360, col: world.node.nebulaB },
    { x: c.width * 0.52, y: c.height * 0.25, r: 240, col: 'rgba(255, 209, 102, 0.11)' },
  ]) {
    const grad = g.createRadialGradient(cl.x, cl.y, 12, cl.x, cl.y, cl.r);
    grad.addColorStop(0, cl.col); grad.addColorStop(0.55, cl.col.replace(/[\d.]+\)$/, '0.07)')); grad.addColorStop(1, 'rgba(0,0,0,0)');
    fillCircle(g, cl.x, cl.y, cl.r, grad, null);
  }

  g.strokeStyle = 'rgba(228, 168, 83, 0.08)'; g.lineWidth = 1.2;
  for (const ar of [190, 330, 490]) { g.beginPath(); g.arc(c.width * 0.78, c.height * 0.42, ar, 0, Math.PI * 2); g.stroke(); }

  for (let i = 0; i < 160; i += 1) {
    const sx = rng.range(0, c.width); const sy = rng.range(0, c.height); const sr = rng.range(0.6, 2.0);
    g.fillStyle = rng.chance(0.32) ? 'rgba(255, 224, 165, 0.85)' : 'rgba(220, 232, 255, 0.72)';
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
    if (sr > 1.75) {
      g.strokeStyle = 'rgba(255, 235, 190, 0.45)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(sx - 6, sy); g.lineTo(sx + 6, sy); g.moveTo(sx, sy - 6); g.lineTo(sx, sy + 6); g.stroke();
    }
  }

  nebulaCache.set(key, c);
  return c;
}

function getPlanetSprite(body) {
  const key = `${body.id}_${body.seed}`;
  if (planetSpriteCache.has(key)) return planetSpriteCache.get(key);

  const r = Math.round(body.radius);
  const pad = 16;
  const size = (r + pad) * 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const biome = BIOME_TYPES[body.biomeKey] || BIOME_TYPES.CANYON_WORLD;
  const [c1, c2, c3, glow] = biome.palette;

  const halo = g.createRadialGradient(cx, cy, r * 0.78, cx, cy, r + pad);
  halo.addColorStop(0, `${glow}55`); halo.addColorStop(0.65, `${c1}26`); halo.addColorStop(1, 'rgba(0,0,0,0)');
  fillCircle(g, cx, cy, r + pad, halo, null);

  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  const img = g.createImageData(r * 2, r * 2); const data = img.data;
  const parseHex = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const [rgb1, rgb2, rgb3] = [parseHex(c1), parseHex(c2), parseHex(c3)];

  for (let py = 0; py < r * 2; py += 1) {
    for (let px = 0; px < r * 2; px += 1) {
      const nx = (px - r) / r; const ny = (py - r) / r; const dist = nx * nx + ny * ny;
      if (dist > 1) continue;
      const z = Math.sqrt(Math.max(0, 1 - dist));
      const warp = body.biomeKey === 'AMBER_GIANT' ? fbm2d(nx * 1.4, ny * 6.5, body.seed, 3) : fbm2d(nx * 3.1 + 1.7, ny * 3.1 + 2.3, body.seed, 4);
      const mixA = warp < 0.48 ? warp / 0.48 : 1; const mixB = warp > 0.58 ? (warp - 0.58) / 0.42 : 0;
      let rr = rgb3[0] * (1 - mixA) + rgb1[0] * mixA; let gg = rgb3[1] * (1 - mixA) + rgb1[1] * mixA; let bb = rgb3[2] * (1 - mixA) + rgb1[2] * mixA;
      rr = rr * (1 - mixB) + rgb2[0] * mixB; gg = gg * (1 - mixB) + rgb2[1] * mixB; bb = bb * (1 - mixB) + rgb2[2] * mixB;
      const light = Math.max(0.14, Math.min(1.18, (-nx * 0.58 - ny * 0.52 + z * 0.62) * 0.92 + 0.34));
      const rim = Math.pow(1 - z, 2.6) * 0.42; const idx = (py * r * 2 + px) * 4;
      data[idx] = Math.min(255, rr * light + 115 * rim); data[idx + 1] = Math.min(255, gg * light + 86 * rim); data[idx + 2] = Math.min(255, bb * light + 56 * rim); data[idx + 3] = 255;
    }
  }
  g.putImageData(img, cx - r, cy - r);
  g.strokeStyle = 'rgba(253, 246, 227, 0.36)'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, r - 1, Math.PI * 0.92, Math.PI * 1.62); g.stroke();
  g.restore();
  planetSpriteCache.set(key, c); return c;
}

function drawPlanetaryRings(ctx, x, y, body, frontHalf) {
  if (!body.rings) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(body.ringTilt);
  ctx.beginPath();
  ctx.rect(-body.radius * 2.5, frontHalf ? 0 : -body.radius * 2.2, body.radius * 5, body.radius * 2.2);
  ctx.clip();
  for (const [rx, ry, w, col] of [
    [body.radius * 1.95, body.radius * 0.52, 8, 'rgba(255, 209, 102, 0.42)'],
    [body.radius * 1.68, body.radius * 0.44, 6, 'rgba(235, 134, 52, 0.45)'],
    [body.radius * 1.44, body.radius * 0.38, 4, 'rgba(253, 246, 227, 0.30)'],
  ]) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawHeroShip(ctx, x, y, angle, hullSpec, thrusting, boosting, elapsed) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(1.18, 1.18);
  if (thrusting) {
    const len = (boosting ? 46 : 30) + Math.sin(elapsed * 42) * 5;
    const plumeCol = boosting ? '#2dd4bf' : '#ffd166';
    for (const ey of [-8, 8]) {
      const grad = ctx.createLinearGradient(-14, ey, -14 - len, ey);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.32, plumeCol); grad.addColorStop(1, 'rgba(235, 134, 52, 0)');
      drawPoly(ctx, [[-14, ey - 5], [-14 - len, ey], [-14, ey + 5]], grad, null);
    }
  }
  drawPoly(ctx, [[10, 0], [-10, -21], [-18, -17], [-12, -5], [-12, 5], [-18, 17], [-10, 21]], hullSpec.trimColor, null);
  drawPoly(ctx, [[27, 0], [4, -9], [-16, -10], [-13, 0], [-16, 10], [4, 9]], hullSpec.primaryColor, '#1b2440', 1.5);
  ctx.fillStyle = '#334155'; ctx.fillRect(-19, -11, 7, 6); ctx.fillRect(-19, 5, 7, 6);
  ctx.fillStyle = hullSpec.accentColor; ctx.beginPath(); ctx.ellipse(8, 0, 7, 3.8, 0, 0, Math.PI * 2); ctx.fill();
  fillCircle(ctx, -4, 0, 4.5, null, '#ffd166', 1.4);
  ctx.restore();
}

export function renderSpaceViewport(ctx, world, runState) {
  const vp = HUD_LAYOUT.viewport;
  ctx.save();
  ctx.beginPath();
  ctx.rect(vp.x, vp.y, vp.w, vp.h);
  ctx.clip();
  ctx.translate(vp.x, vp.y);

  // 1. Cached painted nebula + stars.
  ctx.drawImage(getNebulaCanvas(world), 0, 0);

  const camX = world.camera.x;
  const camY = world.camera.y;

  // 2. Cartographic astrolabe coordinate grid in world space.
  drawGrid(ctx, camX, camY, vp.w, vp.h, 220, PALETTE.gridLine);

  // World-space dust parallax.
  for (const d of world.dust) {
    const sx = d.x - camX * 0.72;
    const sy = d.y - camY * 0.72;
    if (sx < -10 || sx > vp.w + 10 || sy < -10 || sy > vp.h + 10) continue;
    ctx.fillStyle = d.warm ? `rgba(255, 209, 102, ${d.alpha})` : `rgba(180, 210, 255, ${d.alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, d.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Approaching Perihelion Solar Wave coronal plasma arc.
  const waveScreenX = world.waveX - camX;
  if (waveScreenX > -180 && waveScreenX < vp.w + 60) {
    const wg = ctx.createLinearGradient(waveScreenX - 240, 0, waveScreenX + 54, 0);
    wg.addColorStop(0, 'rgba(239, 91, 91, 0.44)');
    wg.addColorStop(0.65, 'rgba(235, 134, 52, 0.30)');
    wg.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, Math.max(0, waveScreenX + 54), vp.h);

    const wavePt = (wy) => waveScreenX + Math.sin(wy * 0.024 + world.elapsed * 3.5) * 9;
    ctx.save();
    for (const [lw, col] of [[9, 'rgba(235, 134, 52, 0.32)'], [3, 'rgba(255, 214, 118, 0.92)']]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let wy = 0; wy <= vp.h; wy += 16) {
        const wx = wavePt(wy);
        if (wy === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
    for (let ey = 28; ey < vp.h; ey += 68) {
      fillCircle(ctx, wavePt(ey) + 7 + (ey % 5), ey, 2.2, '#ffd166', null);
    }
    if (waveScreenX > 36) {
      drawCard(ctx, Math.max(8, waveScreenX - 84), 12, 76, 19, 5, 'rgba(13,19,36,0.88)', '#ef5b5b', 1.1);
      ctx.font = '800 10px system-ui,sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SOLAR WAVE', Math.max(46, waveScreenX - 46), 21.5);
    }
    ctx.restore();
  }

  // 4. Planets & celestial bodies (slingshot rings, sprites, labels).
  for (const b of world.bodies) {
    const sx = b.x - camX; const sy = b.y - camY;
    if (sx < -260 || sx > vp.w + 260 || sy < -260 || sy > vp.h + 260) continue;
    if (b.slingshotReady) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.26)'; ctx.lineWidth = 1.5; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.arc(sx, sy, b.slingshotOuter, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (b.skimmable) { ctx.strokeStyle = 'rgba(235, 134, 52, 0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, b.skimRadius, 0, Math.PI * 2); ctx.stroke(); }

    drawPlanetaryRings(ctx, sx, sy, b, false);
    const sprite = getPlanetSprite(b);
    ctx.drawImage(sprite, sx - sprite.width / 2, sy - sprite.height / 2);
    drawPlanetaryRings(ctx, sx, sy, b, true);

    if (b.skimmable) {
      ctx.strokeStyle = 'rgba(255, 224, 165, 0.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(sx, sy, b.radius * 1.48, 0, Math.PI * 2); ctx.stroke();
      const ma = world.elapsed * 0.35 - 3.6 + (b.seed % 3) * 0.08;
      const mx = sx + Math.cos(ma) * b.radius * 1.48; const my = sy + Math.sin(ma) * b.radius * 1.48 * 0.52;
      fillCircle(ctx, mx, my, 7, '#e2e8f0', '#94a3b8', 1); fillCircle(ctx, mx - 2, my - 2, 2.2, '#ffffff', null);
    }

    const dist = Math.round(Math.hypot(b.x - world.ship.x, b.y - world.ship.y));
    const tag = b.explored ? 'SURVEYED' : b.landable ? (dist < b.radius + 95 ? 'LAND [E]' : 'LANDABLE') : b.skimmable ? 'FUEL SKIM' : 'ORBIT';
    const label = `${b.name} · ${tag}`;
    ctx.font = uiFont(700, 12);
    const tw = ctx.measureText(label).width + 18; const ly = sy + b.radius + 18;
    drawCard(ctx, sx - tw / 2, ly - 11, tw, 22, 6, 'rgba(13, 19, 36, 0.9)', b.scanned ? '#2dd4bf' : 'rgba(228, 168, 83, 0.65)', 1.2);
    ctx.fillStyle = PALETTE.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, sx, ly);
  }

  // 5. Derelict Relays, Comets, and Hidden Vaults.
  for (const s of world.sites) {
    if (!s.revealed) continue;
    const sx = s.x - camX;
    const sy = s.y - camY;
    if (sx < -120 || sx > vp.w + 120 || sy < -120 || sy > vp.h + 120) continue;

    ctx.save();
    ctx.translate(sx, sy);
    if (s.kind === 'relay') {
      ctx.rotate(world.elapsed * 0.25);
      ctx.fillStyle = '#1e3a5f'; ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.6;
      ctx.fillRect(-34, -6, 68, 12); ctx.strokeRect(-34, -6, 68, 12);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)';
      for (let gx = -26; gx <= 26; gx += 13) { ctx.beginPath(); ctx.moveTo(gx, -6); ctx.lineTo(gx, 6); ctx.stroke(); }
      fillCircle(ctx, 0, 0, 14, '#1e293b', PALETTE.gold, 2);
      fillCircle(ctx, 0, 0, 5.5, s.scanned ? '#2dd4bf' : '#ffd166', null);
    } else if (s.kind === 'comet') {
      const dustGrad = ctx.createLinearGradient(0, 0, 86, -42);
      dustGrad.addColorStop(0, 'rgba(255, 209, 102, 0.78)'); dustGrad.addColorStop(1, 'rgba(235, 134, 52, 0)');
      drawPoly(ctx, [[-4, -10], [88, -50], [74, -18], [5, 11]], dustGrad, null);
      const ionGrad = ctx.createLinearGradient(0, 0, 66, -60);
      ionGrad.addColorStop(0, 'rgba(45, 212, 191, 0.65)'); ionGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
      drawPoly(ctx, [[-5, -5], [68, -64], [58, -46], [3, 6]], ionGrad, null);
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
      glow.addColorStop(0, '#fff7ed'); glow.addColorStop(0.5, 'rgba(255,209,102,0.45)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      fillCircle(ctx, 0, 0, 22, glow, null);
      fillCircle(ctx, 0, 0, 10.5, '#ffd166', '#fdf6e3', 1.6);
      fillCircle(ctx, 24, -14, 2, '#ffd166', null); fillCircle(ctx, 38, -26, 1.8, '#99f6e4', null);
    } else {
      ctx.rotate(-world.elapsed * 0.6);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(-15, -15, 30, 30);
      ctx.rotate(Math.PI / 4); ctx.strokeStyle = '#a78bfa'; ctx.strokeRect(-14, -14, 28, 28);
    }
    ctx.restore();

    ctx.font = '700 11px system-ui,sans-serif';
    const sw = ctx.measureText(s.name).width + 14;
    const sly = sy + (s.kind === 'relay' ? 50 : 38);
    drawCard(ctx, sx - sw / 2, sly - 9, sw, 18, 5, 'rgba(13, 19, 36, 0.88)', null);
    ctx.fillStyle = s.scanned ? '#2dd4bf' : '#ffd166';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.name, sx, sly);
  }

  const jx = world.jumpGate.x - camX; const jy = world.jumpGate.y - camY;
  if (jx > -140 && jx < vp.w + 140 && jy > -140 && jy < vp.h + 140) {
    ctx.save(); ctx.translate(jx, jy);
    const pulseR = 46 + Math.sin(world.jumpGate.pulse) * 5;
    const gg = ctx.createRadialGradient(0, 0, 8, 0, 0, pulseR + 18);
    gg.addColorStop(0, 'rgba(45, 212, 191, 0.85)'); gg.addColorStop(0.6, 'rgba(255, 209, 102, 0.25)'); gg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fillCircle(ctx, 0, 0, pulseR + 18, gg, null);
    fillCircle(ctx, 0, 0, 40, null, PALETTE.brass, 3.5);
    ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.arc(0, 0, 30, world.elapsed, world.elapsed + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.font = uiFont(700, 12); ctx.fillStyle = '#2dd4bf'; ctx.textAlign = 'center';
    const crownHint = world.node.depth === runState.galaxy.maxDepth && world.objectives.scannedCount < 1;
    ctx.fillText(world.atJumpGate ? (crownHint ? 'SURVEY 1 SITE FOR CROWN' : 'JUMP GATE READY [TAB]') : 'SECTOR JUMP GATE', jx, jy + 58);
  }

  for (let i = 0; i < world.predictedPath.length; i += 2) {
    const pt = world.predictedPath[i];
    fillCircle(ctx, pt.x - camX, pt.y - camY, 2.2, `rgba(253, 246, 227, ${0.72 * (1 - i / world.predictedPath.length)})`, null);
  }

  const drawRibbon = (pts, col) => {
    for (let i = 1; i < pts.length; i += 1) {
      ctx.strokeStyle = `rgba(${col}, ${(i / pts.length) * 0.65})`; ctx.lineWidth = 3.6 * (i / pts.length);
      ctx.beginPath(); ctx.moveTo(pts[i - 1].x - camX, pts[i - 1].y - camY); ctx.lineTo(pts[i].x - camX, pts[i].y - camY); ctx.stroke();
    }
  };
  drawRibbon(world.ship.ionTrailLeft, '45, 212, 191');
  drawRibbon(world.ship.ionTrailRight, '255, 209, 102');

  for (const p of world.probes) {
    if (p.trail.length > 1) {
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(p.trail[0].x - camX, p.trail[0].y - camY);
      for (let i = 1; i < p.trail.length; i += 1) ctx.lineTo(p.trail[i].x - camX, p.trail[i].y - camY);
      ctx.stroke(); ctx.setLineDash([]);
    }
    fillCircle(ctx, p.x - camX, p.y - camY, 4.5, '#2dd4bf', null);
  }

  const shipSx = world.ship.x - camX; const shipSy = world.ship.y - camY;
  for (const w of world.scanWaves) {
    const wx = w.x - camX; const wy = w.y - camY;
    ctx.strokeStyle = `rgba(45, 212, 191, ${w.alpha * 0.9})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(wx, wy, w.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255, 209, 102, ${w.alpha * 0.45})`; ctx.lineWidth = 1.4; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.arc(wx, wy, Math.max(8, w.radius - 14), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }

  for (const beam of world.activeBeams) {
    const tx = beam.target.x - camX; const ty = beam.target.y - camY;
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.78)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(shipSx, shipSy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
    const lockR = beam.target.radius + 13;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(tx, ty, lockR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * beam.progress); ctx.stroke();
    ctx.font = uiFont(700, 12); ctx.fillStyle = '#2dd4bf'; ctx.textAlign = 'center';
    ctx.fillText(`SCAN LOCK ${Math.round(beam.progress * 100)}%`, tx, ty - lockR - 8);
  }

  for (const pt of world.particles) { ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); fillCircle(ctx, pt.x - camX, pt.y - camY, pt.size, pt.color, null); }
  ctx.globalAlpha = 1;
  drawHeroShip(ctx, shipSx, shipSy, world.ship.angle, runState.hullSpec, world.ship.thrusting, world.ship.boosting, world.elapsed);

  for (const c of world.callouts) {
    ctx.globalAlpha = Math.min(1, c.life / 0.5); ctx.font = uiFont(800, 13); ctx.textAlign = 'center';
    ctx.fillStyle = '#090e1d'; ctx.fillText(c.text, c.x - camX + 1, c.y - camY + 1);
    ctx.fillStyle = c.color; ctx.fillText(c.text, c.x - camX, c.y - camY);
  }
  ctx.globalAlpha = 1;

  if (jx < 20 || jx > vp.w - 20 || jy < 20 || jy > vp.h - 20) {
    const cx = vp.w * 0.5; const cy = vp.h * 0.5;
    const dx = world.jumpGate.x - world.ship.x; const dy = world.jumpGate.y - world.ship.y;
    const ang = Math.atan2(dy, dx); const cosA = Math.cos(ang); const sinA = Math.sin(ang);
    const tMax = Math.min(cosA > 0.01 ? (vp.w - 58 - cx) / cosA : cosA < -0.01 ? (54 - cx) / cosA : 1e5, sinA > 0.01 ? (vp.h - 46 - cy) / sinA : sinA < -0.01 ? (52 - cy) / sinA : 1e5);
    const edgeX = cx + cosA * tMax; const edgeY = cy + sinA * tMax;
    ctx.save(); ctx.translate(edgeX, edgeY); ctx.rotate(ang);
    drawPoly(ctx, [[12, 0], [-8, -7], [-4, 0], [-8, 7]], '#2dd4bf', '#090e1d', 1.2); ctx.restore();
    const km = (Math.hypot(dx, dy) / 1000).toFixed(1);
    drawCard(ctx, edgeX - 50, edgeY + 11, 100, 17, 5, 'rgba(13,19,36,0.88)', 'rgba(45,212,191,0.55)', 1);
    ctx.font = uiFont(800, 10); ctx.fillStyle = '#2dd4bf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`GATE · ${km}km`, edgeX, edgeY + 19.5);
  }
  ctx.restore();
}
