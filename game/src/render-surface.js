// Planetary surface renderer: sculpted biome contour terrain, wheel tracks, crystal monoliths, fuel geysers, lander, and 6-wheel rover.

import { HUD_LAYOUT, PALETTE } from './config.js';
import { fbm2d } from './rng.js';
import { drawHeroShip } from './render-space.js';
import { drawCard, drawGrid, drawPoly, fillCircle, uiFont } from './ui-kit.js';

const surfaceTerrainCache = new Map();

function getSurfaceTerrain(surface) {
  const key = `${surface.planet.id}_${surface.seed}`;
  if (surfaceTerrainCache.has(key)) return surfaceTerrainCache.get(key);

  const scale = 0.5;
  const w = Math.round(surface.width * scale);
  const h = Math.round(surface.height * scale);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const data = img.data;
  const colors = surface.biome.ground || ['#59261b', '#873d26', '#c26638', '#e49a58'];
  const rgbs = colors.map((hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]);

  let prevRow = new Float32Array(w);
  for (let py = 0; py < h; py += 1) {
    let prevStep = 0;
    for (let px = 0; px < w; px += 1) {
      const n = fbm2d(px * 0.008, py * 0.008, surface.seed, 4);
      const stepVal = Math.floor(n * 10) / 10;
      const cliff = px > 0 && py > 0 && (stepVal < prevStep || stepVal < prevRow[px]) ? -22 : stepVal > prevStep ? 12 : 0;
      prevStep = stepVal; prevRow[px] = stepVal;
      const grain = ((px * 37 + py * 17) & 7) - 3;
      const band = Math.min(2.99, Math.max(0, stepVal * 3)); const i0 = Math.floor(band); const frac = band - i0;
      const a = rgbs[i0]; const b = rgbs[i0 + 1]; const idx = (py * w + px) * 4;
      data[idx] = Math.min(255, Math.max(0, a[0] + (b[0] - a[0]) * frac + cliff + grain));
      data[idx + 1] = Math.min(255, Math.max(0, a[1] + (b[1] - a[1]) * frac + cliff + grain));
      data[idx + 2] = Math.min(255, Math.max(0, a[2] + (b[2] - a[2]) * frac + cliff + grain));
      data[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0); surfaceTerrainCache.set(key, c); return c;
}

function drawSixWheelRover(ctx, x, y, angle, turretAngle, boosting) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(1.2, 1.2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(2, 4, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
  const beam = ctx.createLinearGradient(16, 0, 96, 0);
  beam.addColorStop(0, 'rgba(255,232,165,0.42)'); beam.addColorStop(1, 'rgba(255,232,165,0)');
  drawPoly(ctx, [[15, -8], [95, -28], [95, 28], [15, 8]], beam, null);
  ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
  for (const wx of [-14, 0, 14]) for (const wy of [-15, 10]) { ctx.fillRect(wx - 5, wy, 10, 5); ctx.strokeRect(wx - 5, wy, 10, 5); }
  drawCard(ctx, -18, -11, 36, 22, 5, '#e4a853', '#1c1917', 1.6);
  ctx.fillStyle = '#fdf6e3'; ctx.fillRect(-13, -7, 16, 14);
  if (boosting) { ctx.fillStyle = '#2dd4bf'; ctx.fillRect(-22, -4, 4, 8); }
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.rotate(turretAngle);
  fillCircle(ctx, 0, 0, 7, '#334155', '#ffd166', 1.4);
  ctx.fillStyle = '#2dd4bf'; ctx.fillRect(4, -2.5, 13, 5); ctx.restore();
}

export function renderSurfaceViewport(ctx, surface, runState, elapsed) {
  const vp = HUD_LAYOUT.viewport;
  ctx.save();
  ctx.beginPath();
  ctx.rect(vp.x, vp.y, vp.w, vp.h);
  ctx.clip();
  ctx.translate(vp.x, vp.y);

  const camX = surface.camera.x;
  const camY = surface.camera.y;

  // 1. Pre-rendered procedural biome contour map.
  const terrain = getSurfaceTerrain(surface);
  ctx.drawImage(terrain, -camX, -camY, surface.width, surface.height);

  // Subtle topographic grid overlay.
  drawGrid(ctx, camX, camY, vp.w, vp.h, 180, 'rgba(253, 246, 227, 0.08)');

  for (const t of surface.tracks) {
    const sx = t.x - camX; const sy = t.y - camY;
    if (sx < -20 || sx > vp.w + 20 || sy < -20 || sy > vp.h + 20) continue;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t.angle); ctx.fillStyle = 'rgba(20, 12, 10, 0.34)'; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
  }

  for (const rk of surface.rocks) {
    const sx = rk.x - camX; const sy = rk.y - camY;
    if (sx < -60 || sx > vp.w + 60 || sy < -60 || sy > vp.h + 60) continue;
    fillCircle(ctx, sx - 2, sy - 2, rk.radius * 1.05, 'rgba(255,224,175,0.16)', null);
    fillCircle(ctx, sx, sy, rk.radius, surface.biome.ground[1], null);
    fillCircle(ctx, sx + 2.5, sy + 2.5, rk.radius * 0.72, surface.biome.ground[0], null);
    ctx.strokeStyle = 'rgba(255,224,175,0.25)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx, sy, rk.radius * 0.96, Math.PI * 0.85, Math.PI * 1.68); ctx.stroke();
  }

  if (surface.monoliths.length >= 2) {
    ctx.save(); ctx.strokeStyle = 'rgba(45,212,191,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(surface.monoliths[0].x - camX, surface.monoliths[0].y - camY); ctx.lineTo(surface.monoliths[1].x - camX, surface.monoliths[1].y - camY); ctx.stroke(); ctx.restore();
  }

  for (const g of surface.geysers) {
    const sx = g.x - camX; const sy = g.y - camY;
    if (sx < -80 || sx > vp.w + 80 || sy < -80 || sy > vp.h + 80) continue;
    const pulse = 0.5 + 0.5 * Math.sin(g.phase);
    if (!g.harvested) for (let p = 0; p < 3; p += 1) fillCircle(ctx, sx + Math.sin(g.phase + p) * 5, sy - 10 - p * 12 - pulse * 6, 10 + p * 4, `rgba(255,222,165,${0.34 - p * 0.09})`, null);
    fillCircle(ctx, sx, sy, 32 + pulse * 8, g.harvested ? 'rgba(100,116,139,0.45)' : `rgba(235,134,52,${0.28 + pulse * 0.25})`, null);
    for (let k = 0; k < 6; k += 1) {
      const va = (k * Math.PI) / 3 + g.phase * 0.05;
      drawPoly(ctx, [[sx + Math.cos(va) * 18, sy + Math.sin(va) * 18], [sx + Math.cos(va - 0.35) * 25, sy + Math.sin(va - 0.35) * 25], [sx + Math.cos(va + 0.35) * 25, sy + Math.sin(va + 0.35) * 25]], '#292524', null);
    }
    fillCircle(ctx, sx, sy, 18, '#1e1b18', g.harvested ? '#64748b' : '#ffd166', 2.5);
    fillCircle(ctx, sx, sy, 8 + pulse * 3, g.harvested ? '#475569' : '#eb8634', null);
    ctx.font = uiFont(700, 11); ctx.fillStyle = g.harvested ? '#9fb0cc' : '#ffd166'; ctx.textAlign = 'center';
    ctx.fillText(g.harvested ? 'SIPHONED' : `FUEL GEYSER +${g.fuelYield}`, sx, sy + 36);
  }

  for (const m of surface.monoliths) {
    const sx = m.x - camX; const sy = m.y - camY;
    if (sx < -80 || sx > vp.w + 80 || sy < -80 || sy > vp.h + 80) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(sx + 6, sy + 8, 28, 18, 0, 0, Math.PI * 2); ctx.fill();
    if (m.kind === 'monolith') {
      if (!m.drilled) {
        const cg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 44);
        cg.addColorStop(0, 'rgba(45,212,191,0.42)'); cg.addColorStop(1, 'rgba(45,212,191,0)');
        fillCircle(ctx, sx, sy, 44, cg, null);
      }
      for (const [ox, oy, hs] of [[-12, 6, 0.65], [13, 5, 0.7], [0, 0, 1]]) {
        drawPoly(ctx, [[sx + ox, sy + oy - 28 * hs], [sx + ox + 13 * hs, sy + oy - 4 * hs], [sx + ox + 9 * hs, sy + oy + 16 * hs], [sx + ox - 9 * hs, sy + oy + 16 * hs], [sx + ox - 13 * hs, sy + oy - 4 * hs]], m.drilled ? '#475569' : '#14b8a6', '#fdf6e3', 2);
      }
      if (!m.drilled) drawPoly(ctx, [[sx, sy - 25], [sx + 6, sy - 4], [sx, sy + 10], [sx - 6, sy - 4]], '#99f6e4', null);
    } else {
      const oct = Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4 + Math.PI / 8; return [sx + Math.cos(a) * 27, sy + Math.sin(a) * 27]; });
      drawPoly(ctx, oct, '#1e293b', m.drilled ? '#64748b' : '#e4a853', 2);
      fillCircle(ctx, sx, sy, 21, m.drilled ? '#334155' : '#b45309', '#fdf6e3', 1.6);
      ctx.strokeStyle = 'rgba(255, 224, 165, 0.55)'; ctx.lineWidth = 1.4;
      for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { ctx.beginPath(); ctx.moveTo(sx + Math.cos(ang) * 9, sy + Math.sin(ang) * 9); ctx.lineTo(sx + Math.cos(ang) * 20, sy + Math.sin(ang) * 20); ctx.stroke(); }
      fillCircle(ctx, sx, sy, 9, m.drilled ? '#64748b' : '#2dd4bf', '#fdf6e3', 1.5);
    }
    if (m.progress > 0 && !m.drilled) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(sx, sy, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * m.progress); ctx.stroke(); }
    ctx.font = uiFont(700, 11); ctx.fillStyle = m.drilled ? '#9fb0cc' : '#fdf6e3'; ctx.textAlign = 'center';
    ctx.fillText(m.drilled ? `${m.name} · CLEARED` : m.progress > 0 ? `DRILLING ${Math.round(m.progress * 100)}%` : `${m.name} [E / CLICK]`, sx, sy + 38);
  }

  const lx = surface.lander.x - camX; const ly = surface.lander.y - camY;
  fillCircle(ctx, lx, ly, surface.lander.radius + 14, 'rgba(12,8,8,0.45)', null);
  fillCircle(ctx, lx, ly, surface.lander.radius, '#1e293b', surface.atLander ? '#2dd4bf' : PALETTE.brass, 3);
  ctx.fillStyle = '#e4a853'; ctx.fillRect(lx + 24, ly - 9, 36, 18);
  for (let i = 0; i < 4; i += 1) { const sa = i * (Math.PI / 2) + Math.PI / 4; fillCircle(ctx, lx + Math.cos(sa) * 46, ly + Math.sin(sa) * 46, 4.5, surface.atLander ? '#2dd4bf' : '#ffd166', null); }
  drawHeroShip(ctx, lx, ly, -0.35, runState.hullSpec, false, false, elapsed);
  ctx.font = uiFont(700, 12); ctx.fillStyle = surface.atLander ? '#2dd4bf' : '#ffd166'; ctx.textAlign = 'center';
  ctx.fillText(surface.atLander ? 'LAUNCH TO ORBIT [E]' : 'LANDER PAD · RETURN', lx, ly + 72);

  for (const d of surface.dust) { ctx.globalAlpha = (d.life / d.maxLife) * 0.5; fillCircle(ctx, d.x - camX, d.y - camY, d.size, '#f2c18d', null); }
  ctx.globalAlpha = 1;
  for (const w of surface.seismicWaves) { ctx.strokeStyle = `rgba(45,212,191,${w.alpha * 0.85})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w.x - camX, w.y - camY, w.radius, 0, Math.PI * 2); ctx.stroke(); }

  const rx = surface.rover.x - camX; const ry = surface.rover.y - camY;
  if (surface.rover.drillingTargetId) {
    const target = surface.monoliths.find((m) => m.id === surface.rover.drillingTargetId);
    if (target) {
      const tx = target.x - camX; const ty = target.y - camY;
      ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(tx, ty); ctx.stroke();
      const fg = ctx.createRadialGradient(tx, ty, 2, tx, ty, 20);
      fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.5, 'rgba(45,212,191,0.65)'); fg.addColorStop(1, 'rgba(45,212,191,0)');
      fillCircle(ctx, tx, ty, 20, fg, null);
    }
  }
  for (const sp of surface.sparks) { ctx.globalAlpha = sp.life / sp.maxLife; fillCircle(ctx, sp.x - camX, sp.y - camY, 2.8, sp.color, null); }
  ctx.globalAlpha = 1;
  drawSixWheelRover(ctx, rx, ry, surface.rover.angle, surface.rover.turretAngle, surface.rover.boosting);
  for (const c of surface.callouts) { ctx.globalAlpha = Math.min(1, c.life / 0.5); ctx.font = uiFont(800, 13); ctx.textAlign = 'center'; ctx.fillStyle = c.color; ctx.fillText(c.text, c.x - camX, c.y - camY); }
  ctx.globalAlpha = 1; ctx.restore();
}
