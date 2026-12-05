// Expedition debrief, embossed Rank S Charter seal, parchment Discovery Atlas, and Medals screen.

import { MEDAL_CATALOG } from './catalog.js';
import { CANVAS, PALETTE } from './config.js';
import { drawIllustratedIcon } from './render-icons.js';
import { drawCard, drawParchmentCard, drawPill, drawScreenBackdrop, uiFont } from './ui-kit.js';

export function renderDebriefScreen(ctx, runState, input, actions) {
  drawScreenBackdrop(ctx, runState.elapsed);

  const rank = runState.won ? (runState.data >= 4200 ? 'S' : 'A') : (runState.data >= 2400 ? 'B' : 'C');
  const headline = runState.won
    ? `RANK ${rank} — CROWN SINGULARITY CHARTED`
    : `RANK ${rank} — EXPEDITION SIGNAL LOST (${runState.endReason || 'RESERVES DEPLETED'})`;

  drawCard(ctx, 28, 20, CANVAS.width - 56, 84, 12, PALETTE.slateGlass, runState.won ? '#ffd166' : '#ef5b5b', 2.2);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = uiFont(800, 12); ctx.fillStyle = PALETTE.teal;
  ctx.fillText(`PERIHELION 09 · EXPEDITION CHARTER · ${runState.hullSpec.name} · ${runState.modeSpec.name} MODE`, 50, 44);
  ctx.font = uiFont(900, 28); ctx.fillStyle = runState.won ? '#ffd166' : '#fca5a5'; ctx.fillText(headline, 50, 76);

  const sealX = CANVAS.width - 86; const sealY = 62;
  ctx.fillStyle = runState.won ? '#ffd166' : '#ef5b5b'; ctx.beginPath(); ctx.arc(sealX, sealY, 31, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#090e1d'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(sealX, sealY, 25, 0, Math.PI * 2); ctx.stroke();
  ctx.font = uiFont(900, 28); ctx.fillStyle = '#090e1d'; ctx.textAlign = 'center'; ctx.fillText(rank, sealX, sealY + 2);

  const kpis = [
    { label: 'TOTAL SCIENCE DATA', value: runState.data.toLocaleString('en-US'), accent: '#d97706', col: '#0f172a' },
    { label: 'DEEPEST SECTOR', value: `${runState.stats.maxDepth} / ${runState.galaxy.maxDepth}`, accent: '#0d9488', col: '#0f766e' },
    { label: 'RELICS LOGGED', value: `${runState.codex.length} SPECIMENS`, accent: '#c2410c', col: '#9a3412' },
    { label: 'MANEUVERS', value: `${runState.stats.slingshots} SLING · ${runState.stats.landings} LAND`, accent: '#15803d', col: '#166534' },
  ];
  ctx.textAlign = 'left';
  kpis.forEach((k, idx) => {
    const kx = 28 + idx * 310; const ky = 118;
    drawParchmentCard(ctx, kx, ky, 294, 76, 10, k.accent, 2.2);
    ctx.font = uiFont(800, 11); ctx.fillStyle = '#475569'; ctx.fillText(k.label, kx + 18, ky + 24);
    ctx.font = uiFont(900, 23); ctx.fillStyle = k.col; ctx.fillText(k.value, kx + 18, ky + 52);
  });

  const atlasBox = { x: 28, y: 208, w: 800, h: 486 };
  drawCard(ctx, atlasBox.x, atlasBox.y, atlasBox.w, atlasBox.h, 12, PALETTE.slateGlass, 'rgba(228,168,83,0.5)', 1.6);
  ctx.font = uiFont(800, 15); ctx.fillStyle = PALETTE.gold; ctx.fillText('DISCOVERY ATLAS — ARCHIVED SPECIMENS', atlasBox.x + 20, atlasBox.y + 26);

  runState.codex.slice(0, 8).forEach((item, idx) => {
    const col = idx % 2; const row = Math.floor(idx / 2);
    const ix = atlasBox.x + 20 + col * 384; const iy = atlasBox.y + 48 + row * 105;
    const brightCol = item.rarity === 'MYTHIC' ? '#ffd166' : item.rarity === 'RARE' ? '#2dd4bf' : '#eb8634';
    const pillCol = item.rarity === 'MYTHIC' ? '#d97706' : item.rarity === 'RARE' ? '#0d9488' : '#c2410c';
    drawParchmentCard(ctx, ix, iy, 368, 93, 8, brightCol, 1.8);
    drawIllustratedIcon(ctx, item.icon, ix + 36, iy + 46, 20, brightCol);
    ctx.textAlign = 'left'; ctx.font = uiFont(900, 13); ctx.fillStyle = '#0f172a'; ctx.fillText(item.name, ix + 72, iy + 24);
    drawPill(ctx, ix + 72, iy + 36, 132, 18, pillCol, `${item.rarity} · +${item.data} DATA`, '#ffffff', 10);
    ctx.textAlign = 'left'; ctx.font = uiFont(700, 11); ctx.fillStyle = '#334155'; ctx.fillText(item.effectText, ix + 72, iy + 72);
  });

  const medalBox = { x: 846, y: 208, w: 406, h: 486 };
  drawCard(ctx, medalBox.x, medalBox.y, medalBox.w, medalBox.h, 12, PALETTE.slateGlass, 'rgba(228,168,83,0.5)', 1.6);
  const earned = MEDAL_CATALOG.filter((m) => m.check(runState));
  ctx.font = uiFont(800, 15); ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`EXPEDITION MEDALS (${earned.length}/${MEDAL_CATALOG.length})`, medalBox.x + 20, medalBox.y + 26);

  const medalIcons = ['crown', 'fins', 'drill', 'prism', 'wormhole', 'flame'];
  earned.slice(0, 6).forEach((m, idx) => {
    const my = medalBox.y + 50 + idx * 70;
    drawCard(ctx, medalBox.x + 18, my, medalBox.w - 36, 60, 8, PALETTE.slateCard, 'rgba(255, 209, 102, 0.5)', 1.3);
    drawIllustratedIcon(ctx, medalIcons[idx % medalIcons.length], medalBox.x + 48, my + 30, 15, '#ffd166');
    ctx.textAlign = 'left'; ctx.font = uiFont(800, 13); ctx.fillStyle = PALETTE.cream; ctx.fillText(m.name, medalBox.x + 76, my + 22);
    ctx.font = uiFont(600, 11); ctx.fillStyle = PALETTE.slateText; ctx.fillText(m.desc, medalBox.x + 76, my + 42);
  });

  const replayRect = { x: 340, y: 714, w: 320, h: 56 }; const titleRect = { x: 680, y: 714, w: 260, h: 56 };
  input.addHitRegion('btn_replay', replayRect, actions.onNewRun);
  input.addHitRegion('btn_title', titleRect, actions.onTitle);
  drawCard(ctx, replayRect.x, replayRect.y, replayRect.w, replayRect.h, 10, input.isHovered('btn_replay') ? '#ffd166' : '#e4a853', '#fdf6e3', 1.4);
  ctx.textAlign = 'center'; ctx.font = uiFont(900, 18); ctx.fillStyle = '#090e1d'; ctx.fillText('NEW EXPEDITION  [ENTER]', replayRect.x + replayRect.w / 2, replayRect.y + replayRect.h / 2);
  drawCard(ctx, titleRect.x, titleRect.y, titleRect.w, titleRect.h, 10, input.isHovered('btn_title') ? 'rgba(45,212,191,0.25)' : PALETTE.slateCard, PALETTE.teal, 1.6);
  ctx.font = uiFont(800, 16); ctx.fillStyle = PALETTE.teal; ctx.fillText('TITLE SCREEN', titleRect.x + titleRect.w / 2, titleRect.y + titleRect.h / 2);
}
