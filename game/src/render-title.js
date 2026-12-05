// Title & expedition configuration screen renderer.

import { CANVAS, GAME_MODES, PALETTE, SHIP_HULLS } from './config.js';
import { drawHeroShip } from './render-space.js';
import { drawCard, drawParchmentCard, drawScreenBackdrop, uiFont } from './ui-kit.js';

export function renderTitleScreen(ctx, state, input, actions) {
  drawScreenBackdrop(ctx, state.elapsed);

  // Hero Ringed Planet & Clipper illustration.
  ctx.save();
  const px = 980;
  const py = 215;
  const pg = ctx.createRadialGradient(px - 30, py - 30, 12, px, py, 120);
  pg.addColorStop(0, '#ffd166');
  pg.addColorStop(0.55, '#eb8634');
  pg.addColorStop(1, '#59261b');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(px, py, 106, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-0.24);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(px * Math.cos(0.24) - py * Math.sin(0.24), px * Math.sin(0.24) + py * Math.cos(0.24), 192, 40, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawHeroShip(ctx, 790, 260 + Math.sin(state.elapsed * 2) * 8, -0.32, SHIP_HULLS[state.hullIdx], true, true, state.elapsed);

  ctx.textAlign = 'left'; ctx.font = uiFont(800, 13); ctx.fillStyle = PALETTE.teal;
  ctx.fillText('CARTOMANCER FLEET · DEEP-RIM SURVEY', 68, 86);
  ctx.font = uiFont(900, 58); ctx.fillStyle = PALETTE.gold; ctx.fillText('PERIHELION 09', 64, 146);
  ctx.font = uiFont(600, 18); ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Slingshot past ringed giants, drive surface rovers, & outrun the solar wave to the Crown.', 68, 192);

  drawCard(ctx, 68, 224, 650, 38, 8, 'rgba(22, 31, 54, 0.9)', 'rgba(228, 168, 83, 0.55)');
  ctx.font = uiFont(800, 12); ctx.fillStyle = PALETTE.gold; ctx.textAlign = 'center';
  ctx.fillText('7 SECTORS · 28 WORLDS · 6 BIOMES · 24 RELICS · 21 REFITS · 16 MEDALS · 3 HULLS · 3 MODES', 393, 247);
  ctx.textAlign = 'left'; ctx.font = uiFont(800, 13); ctx.fillStyle = PALETTE.brass; ctx.fillText('1. SELECT SURVEY HULL', 68, 294);

  SHIP_HULLS.forEach((hull, idx) => {
    const x = 68 + idx * 384; const y = 312; const w = 364; const h = 152;
    const selected = state.hullIdx === idx; const id = `hull_${idx}`;
    input.addHitRegion(id, { x, y, w, h }, () => actions.onSelectHull(idx));
    if (selected) drawParchmentCard(ctx, x, y, w, h, 10, '#ffd166', 2.6);
    else drawCard(ctx, x, y, w, h, 10, PALETTE.slateCard, input.isHovered(id) ? '#2dd4bf' : 'rgba(228, 168, 83, 0.35)', 1.3);
    drawHeroShip(ctx, x + 52, y + 48, -0.35, hull, false, false, state.elapsed);
    ctx.textAlign = 'left'; ctx.font = uiFont(900, 17); ctx.fillStyle = selected ? '#0f172a' : PALETTE.cream; ctx.fillText(hull.name, x + 98, y + 36);
    ctx.font = uiFont(600, 12); ctx.fillStyle = selected ? '#475569' : PALETTE.slateText; ctx.fillText(hull.tagline, x + 98, y + 58);
    ctx.font = uiFont(800, 12); ctx.fillStyle = selected ? '#0f766e' : PALETTE.teal;
    ctx.fillText(`FUEL ${hull.fuelMax}  ·  HULL ${hull.hullMax}  ·  SCAN ${hull.scanRange}px`, x + 22, y + 104);
    ctx.fillStyle = selected ? '#9a5414' : PALETTE.brass;
    ctx.fillText(`ROVER CARGO ${hull.cargoMax}  ·  THRUST ${Math.round(hull.thrustMult * 100)}%`, x + 22, y + 128);
  });

  ctx.font = uiFont(800, 13); ctx.fillStyle = PALETTE.brass; ctx.fillText('2. SELECT EXPEDITION MODE', 68, 496);
  GAME_MODES.forEach((mode, idx) => {
    const x = 68 + idx * 384; const y = 514; const w = 364; const h = 76;
    const selected = state.modeIdx === idx; const id = `mode_${idx}`;
    input.addHitRegion(id, { x, y, w, h }, () => actions.onSelectMode(idx));
    drawCard(ctx, x, y, w, h, 9, selected ? 'rgba(45, 212, 191, 0.2)' : PALETTE.slateCard, selected ? '#2dd4bf' : input.isHovered(id) ? '#ffd166' : 'rgba(228, 168, 83, 0.35)', selected ? 2.4 : 1.2);
    ctx.font = uiFont(800, 15); ctx.fillStyle = selected ? '#2dd4bf' : PALETTE.cream; ctx.fillText(mode.name, x + 18, y + 30);
    ctx.font = uiFont(600, 12); ctx.fillStyle = PALETTE.slateText; ctx.fillText(mode.subtitle, x + 18, y + 54);
  });

  const launchRect = { x: 420, y: 634, w: 440, h: 66 };
  input.addHitRegion('btn_launch', launchRect, actions.onLaunch);
  const lg = ctx.createLinearGradient(launchRect.x, launchRect.y, launchRect.x + launchRect.w, launchRect.y);
  lg.addColorStop(0, input.isHovered('btn_launch') ? '#ffd166' : '#e4a853'); lg.addColorStop(1, input.isHovered('btn_launch') ? '#fbbf24' : '#eb8634');
  drawCard(ctx, launchRect.x, launchRect.y, launchRect.w, launchRect.h, 12, lg, '#fdf6e3', 1.6);
  ctx.font = uiFont(900, 22); ctx.fillStyle = '#090e1d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LAUNCH EXPEDITION  [ENTER]', launchRect.x + launchRect.w / 2, launchRect.y + launchRect.h / 2);
  ctx.font = uiFont(600, 13); ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('WASD / RMB: Pilot & Rover  ·  SPACE: Spectro-Scan / Seismic  ·  R: Probe  ·  E: Land / Drill  ·  TAB: Star Chart', CANVAS.width / 2, 742);
}
