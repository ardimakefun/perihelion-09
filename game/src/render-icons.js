// Expressive character portraits, bespoke multi-color relic/refit emblems, and mini biome planets.

import { BIOME_TYPES } from './catalog.js';
import { drawPoly, fillCircle } from './ui-kit.js';

const strokeSegs = (ctx, segs, col, lw = 1.8) => {
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
  for (const [x1, y1, x2, y2] of segs) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
  ctx.stroke();
};

export function drawCrewPortrait(ctx, crewId, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  const accent = crewId === 'kaelen' ? '#2dd4bf' : crewId === 'maren' ? '#eb8634' : '#ffd166';
  fillCircle(ctx, 0, 0, r, '#131d38', accent, 2.2);
  ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.clip();

  ctx.fillStyle = crewId === 'kaelen' ? '#0f766e' : crewId === 'maren' ? '#9a3412' : '#1e3a5f';
  ctx.beginPath(); ctx.ellipse(0, r * 0.92, r * 0.85, r * 0.52, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.56); ctx.lineTo(0, r * 0.72); ctx.lineTo(r * 0.45, r * 0.56); ctx.stroke();

  const skin = crewId === 'kaelen' ? '#e5b899' : crewId === 'maren' ? '#d89d79' : '#f2cfb6';
  ctx.fillStyle = '#c89270'; ctx.fillRect(-r * 0.14, r * 0.24, r * 0.28, r * 0.26);
  fillCircle(ctx, -r * 0.38, -r * 0.02, r * 0.1, skin, null);
  fillCircle(ctx, r * 0.38, -r * 0.02, r * 0.1, skin, null);
  fillCircle(ctx, 0, -r * 0.06, r * 0.38, skin, null);

  ctx.fillStyle = crewId === 'kaelen' ? '#475569' : crewId === 'maren' ? '#7c2d12' : '#1e1b4b';
  if (crewId === 'maren') fillCircle(ctx, r * 0.28, -r * 0.42, r * 0.19, '#7c2d12', null);
  ctx.beginPath(); ctx.arc(0, -r * 0.16, r * 0.4, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();

  if (crewId === 'kaelen') {
    ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(0, r * 0.03, r * 0.33, 0.18 * Math.PI, 0.82 * Math.PI); ctx.fill();
  }
  for (const ex of [-r * 0.15, r * 0.15]) {
    fillCircle(ctx, ex, -r * 0.06, r * 0.055, '#0f172a', null);
    fillCircle(ctx, ex - 1, -r * 0.08, r * 0.02, '#ffffff', null);
  }
  ctx.strokeStyle = crewId === 'kaelen' ? '#e2e8f0' : '#7c2d12'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, r * 0.11, r * 0.12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

  if (crewId === 'sora') {
    ctx.fillStyle = 'rgba(45, 212, 191, 0.65)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(r * 0.02, -r * 0.17, r * 0.32, r * 0.2, 4); ctx.fill(); ctx.stroke();
    strokeSegs(ctx, [[-r * 0.36, r * 0.02, -r * 0.08, r * 0.16]], '#ffd166', 1.5);
  } else if (crewId === 'kaelen') {
    strokeSegs(ctx, [[-r * 0.36, -r * 0.28, r * 0.36, -r * 0.28]], '#94a3b8', 2);
    fillCircle(ctx, -r * 0.16, -r * 0.28, r * 0.12, '#ffd166', '#0f172a', 1.4);
    fillCircle(ctx, r * 0.16, -r * 0.28, r * 0.12, '#ffd166', '#0f172a', 1.4);
  } else {
    drawPoly(ctx, [[-r * 0.38, -r * 0.24], [r * 0.38, -r * 0.24], [r * 0.32, -r * 0.39], [-r * 0.32, -r * 0.39]], '#e4a853', '#0f172a', 1.3);
    fillCircle(ctx, -r * 0.36, -r * 0.02, r * 0.08, '#2dd4bf', '#0f172a', 1.2);
  }
  ctx.restore();
}

export function drawIllustratedIcon(ctx, icon, x, y, r, color) {
  ctx.save(); ctx.translate(x, y);
  fillCircle(ctx, 0, 0, r * 1.15, '#131d38', color, 1.8);
  ctx.lineWidth = 1.9;
  if (icon === 'sail') {
    drawPoly(ctx, [[0, -r * 0.85], [r * 0.82, -r * 0.1], [r * 0.38, r * 0.78], [-r * 0.38, r * 0.78], [-r * 0.82, -r * 0.1]], '#ffd166', '#0f172a', 1.8);
    strokeSegs(ctx, [[0, -r * 0.85, 0, r * 0.78], [-r * 0.65, 0, r * 0.65, 0]], '#9a6828', 1.8);
  } else if (icon === 'thruster') {
    ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#0f172a';
    for (const dx of [-r * 0.56, r * 0.14]) { ctx.fillRect(dx, -r * 0.68, r * 0.42, r * 0.72); ctx.strokeRect(dx, -r * 0.68, r * 0.42, r * 0.72); }
    for (const cx of [-r * 0.35, r * 0.35]) drawPoly(ctx, [[cx - r * 0.18, r * 0.08], [cx, r * 0.9], [cx + r * 0.18, r * 0.08]], '#2dd4bf', null);
  } else if (icon === 'fins') {
    ctx.strokeStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.65, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
    strokeSegs(ctx, [[-r * 0.5, r * 0.55, r * 0.65, -r * 0.58], [r * 0.65, -r * 0.58, r * 0.18, -r * 0.58], [r * 0.65, -r * 0.58, r * 0.65, -r * 0.1]], '#2dd4bf', 2);
  } else if (icon === 'crown') {
    drawPoly(ctx, [[-r * 0.72, r * 0.52], [-r * 0.78, -r * 0.45], [-r * 0.28, 0], [0, -r * 0.75], [r * 0.28, 0], [r * 0.78, -r * 0.45], [r * 0.72, r * 0.52]], '#ffd166', '#0f172a', 1.8);
  } else if (icon === 'prism') {
    strokeSegs(ctx, [[-r * 0.85, r * 0.15, -r * 0.25, -r * 0.05]], '#ffffff', 1.8);
    strokeSegs(ctx, [[r * 0.22, -r * 0.1, r * 0.88, -r * 0.35]], '#ffd166', 1.8);
    strokeSegs(ctx, [[r * 0.22, r * 0.05, r * 0.88, r * 0.35]], '#2dd4bf', 1.8);
    drawPoly(ctx, [[0, -r * 0.75], [r * 0.66, r * 0.55], [-r * 0.66, r * 0.55]], color, '#fdf6e3', 1.8);
  } else if (['compass', 'wormhole', 'sextant', 'orrery'].includes(icon)) {
    fillCircle(ctx, 0, 0, r * 0.72, null, '#ffd166', 1.8);
    drawPoly(ctx, [[0, -r * 0.8], [r * 0.22, -r * 0.22], [r * 0.8, 0], [r * 0.22, r * 0.22], [0, r * 0.8], [-r * 0.22, r * 0.22], [-r * 0.8, 0], [-r * 0.22, -r * 0.22]], '#2dd4bf', '#0f172a', 1.2);
  } else if (['cell', 'tank', 'vial'].includes(icon)) {
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(-r * 0.26, -r * 0.82, r * 0.52, r * 0.2);
    ctx.fillStyle = '#eb8634'; ctx.strokeStyle = '#fdf6e3'; ctx.beginPath(); ctx.roundRect(-r * 0.44, -r * 0.62, r * 0.88, r * 1.32, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-r * 0.28, -r * 0.35, r * 0.56, r * 0.24); ctx.fillRect(-r * 0.28, r * 0.05, r * 0.56, r * 0.24);
  } else if (['lens', 'ring', 'seal'].includes(icon)) {
    strokeSegs(ctx, Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return [Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86]; }), '#eb8634', 1.8);
    fillCircle(ctx, 0, 0, r * 0.52, '#ffd166', '#fdf6e3', 1.8);
  } else if (['fork', 'bell', 'beacon'].includes(icon)) {
    ctx.strokeStyle = '#eb8634';
    ctx.beginPath(); ctx.moveTo(-r * 0.36, -r * 0.72); ctx.lineTo(-r * 0.36, 0); ctx.arc(0, 0, r * 0.36, Math.PI, 0, true); ctx.lineTo(r * 0.36, -r * 0.72); ctx.moveTo(0, r * 0.36); ctx.lineTo(0, r * 0.82); ctx.stroke();
    ctx.strokeStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 0.68, -0.5, 0.5); ctx.arc(0, -r * 0.25, r * 0.68, Math.PI - 0.5, Math.PI + 0.5); ctx.stroke();
  } else if (['tablet', 'ledger', 'cyl'].includes(icon)) {
    drawPoly(ctx, [[-r * 0.45, -r * 0.78], [r * 0.25, -r * 0.78], [r * 0.52, -r * 0.48], [r * 0.52, r * 0.78], [-r * 0.45, r * 0.78]], '#334155', '#2dd4bf', 1.8);
    strokeSegs(ctx, [[-r * 0.24, -r * 0.25, r * 0.32, -r * 0.25], [-r * 0.24, r * 0.08, r * 0.32, r * 0.08], [-r * 0.24, r * 0.4, r * 0.32, r * 0.4]], '#ffd166', 1.8);
  } else if (['seed', 'pearl', 'matrix'].includes(icon)) {
    drawPoly(ctx, [[0, -r * 0.88], [r * 0.24, -r * 0.24], [r * 0.88, 0], [r * 0.24, r * 0.24], [0, r * 0.88], [-r * 0.24, r * 0.24], [-r * 0.88, 0], [-r * 0.24, -r * 0.24]], '#ffd166', '#fdf6e3', 1.5);
    fillCircle(ctx, 0, 0, r * 0.22, '#2dd4bf', null);
  } else if (icon === 'drill' || icon === 'flame') {
    drawPoly(ctx, [[0, -r * 0.82], [r * 0.58, r * 0.15], [0, r * 0.82], [-r * 0.58, r * 0.15]], icon === 'drill' ? '#2dd4bf' : '#eb8634', '#fdf6e3', 1.8);
  } else {
    ctx.strokeStyle = '#eb8634';
    for (const rot of [0.45, -0.45]) { ctx.save(); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.74, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    fillCircle(ctx, 0, 0, r * 0.24, '#ffd166', '#fdf6e3', 1.2);
  }
  ctx.restore();
}

export function drawMiniBiomePlanet(ctx, biomeKey, x, y, r, isActive = false) {
  const [c1, c2, c3] = (BIOME_TYPES[biomeKey] || BIOME_TYPES.CANYON_WORLD).palette;
  ctx.save(); ctx.translate(x, y);
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 2, 0, 0, r);
  grad.addColorStop(0, c2); grad.addColorStop(0.65, c1); grad.addColorStop(1, c3);
  fillCircle(ctx, 0, 0, r, grad, null);
  if (biomeKey === 'AMBER_GIANT' || isActive) {
    ctx.strokeStyle = isActive ? '#ffd166' : 'rgba(255,209,102,0.75)'; ctx.lineWidth = isActive ? 2.2 : 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.55, r * 0.42, -0.3, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}