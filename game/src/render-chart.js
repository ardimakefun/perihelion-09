// 7-Sector branching star chart and high-contrast parchment Dry-Dock Refit draft screen.

import { PALETTE, SCREEN_CHART } from './config.js';
import { getCrewTransmission } from './crew.js';
import { getNodeById, getReachableNodes } from './galaxy.js';
import { drawCrewPortrait, drawIllustratedIcon, drawMiniBiomePlanet } from './render-icons.js';
import { drawCard, drawParchmentCard, drawPill, drawScreenBackdrop, drawScreenHeader, uiFont } from './ui-kit.js';

export function renderChartScreen(ctx, runState, refitChoices, input, actions) {
  drawScreenBackdrop(ctx, runState.elapsed);
  drawScreenHeader(
    ctx,
    'PERIHELION 09 · ASTROLABE STAR CHART & DRY-DOCK REFITS',
    `FUEL: ${Math.round(runState.fuel)}/${runState.fuelMax}   ·   HULL: ${Math.round(runState.hull)}/${runState.hullMax}   ·   DATA: ${runState.data.toLocaleString('en-US')}   ·   RELICS: ${runState.codex.length}`,
  );

  const chartBox = { x: 24, y: 84, w: 736, h: 616 };
  drawCard(ctx, chartBox.x, chartBox.y, chartBox.w, chartBox.h, 12, PALETTE.slateGlass, 'rgba(228,168,83,0.55)', 1.8);
  ctx.textAlign = 'left'; ctx.font = uiFont(800, 15); ctx.fillStyle = PALETTE.gold;
  ctx.fillText('7-SECTOR GALACTIC ROUTE MAP', chartBox.x + 20, chartBox.y + 26);
  ctx.font = uiFont(600, 12); ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('Plot next jump sector. Golden Slipstream lanes unlocked via Relics bypass whole sectors cheaply.', chartBox.x + 20, chartBox.y + 48);

  ctx.textAlign = 'right'; ctx.font = uiFont(700, 10); ctx.fillStyle = '#2dd4bf';
  ctx.fillText('● REACHABLE', chartBox.x + chartBox.w - 196, chartBox.y + 24);
  ctx.fillStyle = '#ffd166'; ctx.fillText('-- SLIPSTREAM   ◯ CURRENT', chartBox.x + chartBox.w - 20, chartBox.y + 24);

  const galaxy = runState.galaxy;
  const mapX = (n) => chartBox.x + 68 + n.xNorm * (chartBox.w - 136);
  const mapY = (n) => chartBox.y + 118 + n.yNorm * (chartBox.h - 210);
  const crownNode = galaxy.nodes[galaxy.nodes.length - 1];
  if (crownNode) {
    const cx = mapX(crownNode); const cy = mapY(crownNode);
    const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130);
    cg.addColorStop(0, 'rgba(255, 209, 102, 0.28)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, 130, 0, Math.PI * 2); ctx.fill();
  }

  const reachable = getReachableNodes(galaxy);
  const reachableMap = new Map(reachable.map((r) => [r.node.id, r.edge]));
  const gateMult = runState.atJumpGate ? 0.7 : 1;

  for (const e of galaxy.edges) {
    const from = getNodeById(galaxy, e.fromId); const to = getNodeById(galaxy, e.toId);
    if (!from || !to || (e.shortcut && !e.unlocked)) continue;
    const x1 = mapX(from); const y1 = mapY(from); const x2 = mapX(to); const y2 = mapY(to);
    const isReachable = from.id === galaxy.currentNodeId && e.unlocked;
    const ctrlY = (y1 + y2) * 0.5 + (e.shortcut ? -210 : 0);

    ctx.save();
    ctx.strokeStyle = e.shortcut ? '#ffd166' : isReachable ? '#2dd4bf' : 'rgba(159, 176, 204, 0.28)';
    ctx.lineWidth = e.shortcut ? 3.2 : isReachable ? 2.8 : 1.5;
    if (e.shortcut) ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) * 0.5, ctrlY, x2, y2); ctx.stroke();
    ctx.restore();

    if (isReachable || e.shortcut) {
      const mx = e.shortcut ? (x1 + x2) * 0.5 : (x1 + x2) * 0.5;
      const my = e.shortcut ? 0.25 * y1 + 0.5 * ctrlY + 0.25 * y2 - 14 : (y1 + y2) * 0.5;
      const effFuel = Math.max(3, Math.round(e.fuelCost * runState.mods.jumpCostMult * gateMult));
      const badge = e.shortcut ? `SLIPSTREAM -${effFuel}F` : `-${effFuel}F·${e.timeCost}s`;
      const bw = e.shortcut ? 106 : 58;
      drawCard(ctx, mx - bw / 2, my - 9, bw, 18, 5, '#0c1326', e.shortcut ? '#ffd166' : '#2dd4bf', 1.3);
      ctx.font = uiFont(800, 9.5); ctx.fillStyle = e.shortcut ? '#ffd166' : '#2dd4bf'; ctx.textAlign = 'center';
      ctx.fillText(badge, mx, my);
    }
  }

  for (const n of galaxy.nodes) {
    const nx = mapX(n); const ny = mapY(n);
    const isCurr = n.id === galaxy.currentNodeId; const isSel = n.id === galaxy.selectedNodeId;
    if (reachableMap.get(n.id)) input.addHitRegion(`node_${n.id}`, { x: nx - 28, y: ny - 28, w: 56, h: 56 }, () => actions.onSelectNode(n.id));
    const rad = isCurr || isSel ? 17 : 14;
    if (isSel || isCurr) { ctx.strokeStyle = isCurr ? '#ffd166' : '#2dd4bf'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.arc(nx, ny, rad + 4, 0, Math.PI * 2); ctx.stroke(); }
    drawMiniBiomePlanet(ctx, n.primaryBiome, nx, ny, rad, isCurr);
    ctx.font = uiFont(900, 11); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(`${n.depth}`, nx, ny + 1);
    ctx.font = uiFont(800, 10); ctx.fillStyle = isSel || isCurr ? '#ffd166' : PALETTE.cream; ctx.fillText(n.name.split(' ')[0], nx, ny + 29);
    ctx.fillStyle = PALETTE.slateText; ctx.fillText(`×${n.multiplier.toFixed(1)}`, nx, ny + 41);
  }

  const selNode = getNodeById(galaxy, galaxy.selectedNodeId); const selEdge = reachableMap.get(galaxy.selectedNodeId);
  const prevBox = { x: chartBox.x + 18, y: chartBox.y + chartBox.h - 82, w: chartBox.w - 36, h: 66 };
  drawCard(ctx, prevBox.x, prevBox.y, prevBox.w, prevBox.h, 9, 'rgba(10, 15, 30, 0.88)', 'rgba(45, 212, 191, 0.45)', 1.3);
  const comms = getCrewTransmission(SCREEN_CHART, runState, null, null);
  drawCrewPortrait(ctx, comms.crewId, prevBox.x + 34, prevBox.y + 33, 23);

  ctx.textAlign = 'left';
  if (selNode) {
    ctx.font = uiFont(800, 13); ctx.fillStyle = PALETTE.teal;
    const costVal = selEdge ? Math.max(3, Math.round(selEdge.fuelCost * runState.mods.jumpCostMult * gateMult)) : 0;
    ctx.fillText(`TARGET: ${selNode.name} (ZONE ${selNode.depth} · ${selNode.biomeLabel.toUpperCase()} · ×${selNode.multiplier.toFixed(1)} · -${costVal} FUEL)`, prevBox.x + 68, prevBox.y + 22);
  }
  ctx.font = uiFont(600, 12); ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`${comms.name}: "${comms.line}"`, prevBox.x + 68, prevBox.y + 45);

  const refitBox = { x: 778, y: 84, w: 478, h: 616 };
  drawCard(ctx, refitBox.x, refitBox.y, refitBox.w, refitBox.h, 12, PALETTE.slateGlass, 'rgba(228,168,83,0.55)', 1.8);
  ctx.textAlign = 'left'; ctx.font = uiFont(800, 16); ctx.fillStyle = PALETTE.gold;
  ctx.fillText('DRY-DOCK REFIT DRAFT', refitBox.x + 20, refitBox.y + 28);
  const refitReady = runState.pendingRefits > 0;
  ctx.font = uiFont(700, 12); ctx.fillStyle = refitReady ? '#4ade80' : PALETTE.slateText;
  ctx.fillText(refitReady ? `${runState.pendingRefits} REFIT SLOT READY — DRAFT 1 OF 3 [1 / 2 / 3]` : 'EARN REFIT CHARGES VIA RELICS OR SECTOR JUMPS', refitBox.x + 20, refitBox.y + 50);

  refitChoices.forEach((card, idx) => {
    const cx = refitBox.x + 20; const cy = refitBox.y + 70 + idx * 174; const cw = refitBox.w - 40; const ch = 158; const id = `refit_${idx}`;
    if (refitReady) input.addHitRegion(id, { x: cx, y: cy, w: cw, h: ch }, () => actions.onPickRefit(idx));
    const tierCol = card.tier === 'MYTHIC' ? '#d97706' : card.tier === 'RARE' ? '#0d9488' : '#c2410c';
    const brightTier = card.tier === 'MYTHIC' ? '#ffd166' : card.tier === 'RARE' ? '#2dd4bf' : '#eb8634';
    drawParchmentCard(ctx, cx, cy, cw, ch, 10, input.isHovered(id) && refitReady ? '#ffffff' : brightTier, 2.4);
    drawCard(ctx, cx + 12, cy + 11, cw - 24, 24, 5, tierCol, null);
    ctx.font = uiFont(900, 11); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.fillText(`${card.tier} · ${card.tag}`, cx + 22, cy + 23);
    ctx.textAlign = 'right'; ctx.fillText(`[KEY ${idx + 1}]`, cx + cw - 22, cy + 23);
    drawIllustratedIcon(ctx, card.icon, cx + 48, cy + 88, 24, brightTier);
    ctx.textAlign = 'left'; ctx.font = uiFont(900, 18); ctx.fillStyle = '#0f172a'; ctx.fillText(card.name, cx + 88, cy + 68);
    drawPill(ctx, cx + 88, cy + 84, 258, 24, '#131d38', card.badge, brightTier, 11);
    ctx.font = uiFont(800, 12); ctx.fillStyle = refitReady ? '#047857' : '#64748b'; ctx.textAlign = 'left';
    ctx.fillText(refitReady ? 'CLICK CARD OR PRESS KEY TO INSTALL' : 'LOCKED UNTIL NEXT REFIT CHARGE', cx + 88, cy + 129);
  });

  const resumeRect = { x: 24, y: 718, w: 360, h: 56 }; const jumpRect = { x: 404, y: 718, w: 852, h: 56 };
  input.addHitRegion('btn_resume_flight', resumeRect, actions.onCloseChart);
  if (selEdge) input.addHitRegion('btn_jump_sector', jumpRect, actions.onJumpSelected);
  drawCard(ctx, resumeRect.x, resumeRect.y, resumeRect.w, resumeRect.h, 10, input.isHovered('btn_resume_flight') ? 'rgba(228,168,83,0.28)' : PALETTE.slateCard, PALETTE.brass, 1.8);
  ctx.textAlign = 'center'; ctx.font = uiFont(800, 16); ctx.fillStyle = PALETTE.cream;
  ctx.fillText('RESUME CURRENT SECTOR  [TAB]', resumeRect.x + resumeRect.w / 2, resumeRect.y + resumeRect.h / 2);

  const canJump = Boolean(selEdge) && runState.fuel >= Math.max(3, Math.round(selEdge.fuelCost * runState.mods.jumpCostMult * gateMult));
  drawCard(ctx, jumpRect.x, jumpRect.y, jumpRect.w, jumpRect.h, 10, canJump ? (input.isHovered('btn_jump_sector') ? '#ffd166' : '#2dd4bf') : 'rgba(51,65,85,0.6)', canJump ? '#fdf6e3' : null, 1.4);
  ctx.font = uiFont(900, 18);
  ctx.fillStyle = canJump ? '#090e1d' : '#9fb0cc';
  const gateTag = runState.atJumpGate ? ' · GATE ASSIST -30%' : '';
  ctx.fillText(
    canJump ? `ENGAGE SLIPSTREAM JUMP TO ${selNode.name}${gateTag}  [ENTER]` : selEdge ? 'INSUFFICIENT FUEL — SKIM GAS GIANT OR GEYSERS' : 'CROWN SINGULARITY REACHED',
    jumpRect.x + jumpRect.w / 2,
    jumpRect.y + jumpRect.h / 2,
  );
}
