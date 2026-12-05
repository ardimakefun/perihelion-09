// Shared warm Cartographic Brass & Parchment UI drawing primitives for PERIHELION 09.

import { CANVAS, PALETTE } from './config.js';

export const uiFont = (weight, size) => `${weight} ${size}px system-ui,sans-serif`;

export function drawCard(ctx, x, y, w, h, r, fill, stroke, lw = 1.4) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function drawParchmentCard(ctx, x, y, w, h, r, accentColor = '#e4a853', lw = 2.2) {
  ctx.fillStyle = 'rgba(4, 7, 16, 0.48)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 4, w, h, r);
  ctx.fill();

  drawCard(ctx, x, y, w, h, r, '#f7ebd2', accentColor, lw);
  ctx.strokeStyle = 'rgba(138, 92, 34, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, Math.max(3, r - 3));
  ctx.stroke();
}

export function drawPill(ctx, x, y, w, h, fill, text, textColor = '#090e1d', size = 10) {
  drawCard(ctx, x, y, w, h, 5, fill, null);
  ctx.font = uiFont(800, size);
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2);
}

export function drawScreenBackdrop(ctx, elapsed) {
  const g = ctx.createLinearGradient(0, 0, CANVAS.width, CANVAS.height);
  g.addColorStop(0, '#090e1d');
  g.addColorStop(0.55, '#121a35');
  g.addColorStop(1, '#0b1124');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  for (const [cx, cy, rad, col] of [
    [280, 220, 380, 'rgba(228,168,83,0.18)'],
    [980, 560, 400, 'rgba(45,212,191,0.15)'],
  ]) {
    const gr = ctx.createRadialGradient(cx, cy, 20, cx, cy, rad);
    gr.addColorStop(0, col);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  }

  ctx.save();
  ctx.translate(CANVAS.width * 0.5, CANVAS.height * 0.52);
  ctx.rotate(elapsed * 0.03);
  ctx.strokeStyle = 'rgba(228,168,83,0.11)';
  ctx.lineWidth = 1.4;
  for (const r of [210, 340, 480]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function fillCircle(ctx, x, y, r, fill, stroke, lw = 1.5) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function drawPoly(ctx, pts, fill, stroke, lw = 1.8) {
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function drawGrid(ctx, camX, camY, w, h, step, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = -(camX % step); gx < w; gx += step) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
  }
  for (let gy = -(camY % step); gy < h; gy += step) {
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
  }
  ctx.stroke();
}

export function drawScreenHeader(ctx, title, subtitle, accentColor = PALETTE.brass) {
  ctx.fillStyle = PALETTE.slateGlass;
  ctx.fillRect(0, 0, CANVAS.width, 66);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.lineTo(CANVAS.width, 66);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = uiFont(900, 22);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(title, 24, 24);
  ctx.font = uiFont(700, 13);
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(subtitle, 24, 48);
}
