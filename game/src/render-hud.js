// Brass Cartographic HUD: top bar resource readouts, right Field Log & Mission Brief, radar minimap, discovery toast, and action bar.

import { HUD_LAYOUT, PALETTE, SCREEN_SURFACE } from './config.js';
import { getCrewTransmission } from './crew.js';
import { drawCrewPortrait } from './render-icons.js';
import { drawCard, drawParchmentCard, drawPill, fillCircle, uiFont } from './ui-kit.js';

function drawResourceGauge(ctx, x, y, w, label, valueText, ratio, barColor, subText = '') {
  drawCard(ctx, x, y, w, 46, 7, 'rgba(22, 31, 54, 0.9)', 'rgba(228, 168, 83, 0.45)', 1.2);
  ctx.font = uiFont(700, 10); ctx.fillStyle = PALETTE.slateText; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(label, x + 9, y + 5);
  ctx.font = uiFont(800, 17); ctx.fillStyle = PALETTE.cream; ctx.fillText(valueText, x + 9, y + 17);
  if (subText) { ctx.font = uiFont(700, 10); ctx.fillStyle = barColor; ctx.textAlign = 'right'; ctx.fillText(subText, x + w - 9, y + 6); }
  const bx = x + 9; const by = y + 37; const bw = w - 18;
  ctx.fillStyle = 'rgba(8, 12, 25, 0.85)'; ctx.fillRect(bx, by, bw, 5);
  ctx.fillStyle = barColor; ctx.fillRect(bx, by, Math.max(0, Math.min(1, ratio)) * bw, 5);
}

function drawCircularMinimap(ctx, screen, world, surface) {
  const m = HUD_LAYOUT.minimap;
  const cx = m.x + m.w / 2; const cy = m.y + m.h / 2; const r = m.w / 2 - 4;
  ctx.save();
  drawCard(ctx, cx - r, cy - r, r * 2, r * 2, r, PALETTE.slateGlass, PALETTE.brass, 2);
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = 'rgba(228,168,83,0.18)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();

  const mapDot = (wx, wy, wTot, hTot, col, sz) => fillCircle(ctx, cx + (wx / wTot - 0.5) * (r * 1.82), cy + (wy / hTot - 0.5) * (r * 1.82), sz, col, null);
  if (screen === SCREEN_SURFACE && surface) {
    for (const g of surface.geysers) mapDot(g.x, g.y, surface.width, surface.height, g.harvested ? '#64748b' : '#eb8634', 3.5);
    for (const mn of surface.monoliths) mapDot(mn.x, mn.y, surface.width, surface.height, mn.drilled ? '#64748b' : '#2dd4bf', 4);
    mapDot(surface.lander.x, surface.lander.y, surface.width, surface.height, '#ffd166', 4.5);
    mapDot(surface.rover.x, surface.rover.y, surface.width, surface.height, '#fdf6e3', 4.2);
  } else if (world) {
    const waveMapX = cx + (world.waveX / world.width - 0.5) * (r * 1.82);
    ctx.fillStyle = 'rgba(239,91,91,0.25)'; ctx.fillRect(cx - r, cy - r, Math.max(0, waveMapX - (cx - r)), r * 2);
    for (const b of world.bodies) mapDot(b.x, b.y, world.width, world.height, b.scanned ? '#2dd4bf' : '#eb8634', b.landable ? 4.4 : 3.5);
    for (const s of world.sites) if (s.revealed) mapDot(s.x, s.y, world.width, world.height, '#ffd166', 3);
    mapDot(world.jumpGate.x, world.jumpGate.y, world.width, world.height, '#2dd4bf', 5);
    mapDot(world.ship.x, world.ship.y, world.width, world.height, '#fdf6e3', 4.5);
  }
  ctx.restore();
  drawPill(ctx, cx - 52, m.y + m.h - 15, 104, 16, 'rgba(10,15,30,0.92)', screen === SCREEN_SURFACE ? 'SURFACE RADAR' : 'SECTOR RADAR', PALETTE.brass, 10);
}

function drawFieldLogPanel(ctx, screen, runState, world, surface) {
  const p = HUD_LAYOUT.logPanel;
  drawCard(ctx, p.x, p.y, p.w, p.h, 10, PALETTE.slateGlass, 'rgba(228,168,83,0.55)', 1.6);
  ctx.fillStyle = 'rgba(228,168,83,0.14)'; ctx.fillRect(p.x + 1, p.y + 1, p.w - 2, 34);
  ctx.font = uiFont(800, 13); ctx.fillStyle = PALETTE.gold; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('EXPEDITION FIELD LOG', p.x + 14, p.y + 18);
  ctx.font = uiFont(700, 11); ctx.fillStyle = PALETTE.teal; ctx.textAlign = 'right';
  ctx.fillText(`${runState.codex.length} LOGGED`, p.x + p.w - 14, p.y + 18);

  let cy = p.y + 44;
  drawCard(ctx, p.x + 10, cy, p.w - 20, 78, 7, 'rgba(10,15,30,0.65)', null);

  const objs = screen === SCREEN_SURFACE && surface
    ? [
        [surface.monoliths.some((m) => m.drilled), `Drill Core Monoliths (${surface.cargo}/${runState.cargoMax})`],
        [surface.fuelHarvested > 15, `Siphon Fuel Geysers (+${Math.round(surface.fuelHarvested)} Fuel)`],
        [surface.atLander, 'Return to Lander & Launch [E]'],
      ]
    : [
        [world.objectives.scannedCount >= world.objectives.targetScans, `Scan Sector Sites (${Math.min(world.objectives.scannedCount, 3)}/3)`],
        [world.objectives.landedSurface, 'Land Rover on Surface World [E]'],
        [world.atJumpGate, 'Reach Sector Jump Gate [TAB]'],
      ];

  ctx.textAlign = 'left';
  objs.forEach(([done, text], idx) => {
    const oy = cy + 16 + idx * 22;
    ctx.fillStyle = done ? '#4ade80' : '#e4a853'; ctx.font = uiFont(800, 12);
    ctx.fillText(done ? '[✓]' : '[  ]', p.x + 18, oy);
    ctx.fillStyle = done ? '#d1fae5' : PALETTE.cream; ctx.font = uiFont(600, 12);
    ctx.fillText(text, p.x + 44, oy);
  });

  cy += 88;
  ctx.font = uiFont(700, 11); ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('RECENT DISCOVERIES & ROUTE EFFECTS', p.x + 12, cy);
  cy += 13;

  for (const entry of runState.fieldLog.slice(0, 6)) {
    if (cy + 58 > p.y + p.h - 76) break;
    drawCard(ctx, p.x + 10, cy, p.w - 20, 56, 7, PALETTE.slateCard, 'rgba(159,176,204,0.22)', 1);
    drawPill(ctx, p.x + 16, cy + 7, 64, 16, entry.color, entry.category, '#0a0f1e', 10);
    ctx.textAlign = 'left'; ctx.font = uiFont(700, 12); ctx.fillStyle = PALETTE.cream;
    ctx.fillText(entry.title.slice(0, 26), p.x + 88, cy + 15);
    ctx.font = uiFont(600, 11); ctx.fillStyle = PALETTE.slateText;
    ctx.fillText(entry.detail.slice(0, 44), p.x + 16, cy + 39);
    cy += 61;
  }

  const ry = p.y + p.h - 70;
  drawCard(ctx, p.x + 10, ry, p.w - 20, 60, 7, 'rgba(10,15,30,0.82)', 'rgba(228,168,83,0.35)', 1);
  const teleLabel = screen === SCREEN_SURFACE && surface
    ? `ROVER ${Math.round(surface.rover.speed)} u/s  ·  DRILL ×${runState.mods.drillSpeed.toFixed(1)}`
    : `VEL ${Math.round(Math.hypot(world.ship.vx, world.ship.vy))} u/s  ·  SCAN ${runState.hullSpec.scanRange + runState.mods.scanRange}px`;
  ctx.font = uiFont(700, 10); ctx.fillStyle = PALETTE.teal; ctx.textAlign = 'left';
  ctx.fillText(teleLabel, p.x + 18, ry + 16);
  ctx.fillStyle = PALETTE.brass; ctx.fillText(`REFITS (${runState.refits.length}):`, p.x + 18, ry + 39);

  if (runState.refits.length > 0) {
    let rx = p.x + 86;
    for (const ref of runState.refits.slice(0, 3)) {
      const tag = ref.name.split(' ')[0];
      const tw = Math.min(64, ctx.measureText(tag).width + 12);
      drawPill(ctx, rx, ry + 30, tw, 18, 'rgba(228,168,83,0.2)', tag, PALETTE.gold, 10);
      rx += tw + 5;
    }
  } else {
    ctx.fillStyle = PALETTE.slateText; ctx.textAlign = 'right';
    ctx.fillText('EARN AT SECTORS / RELICS', p.x + p.w - 18, ry + 39);
  }
}

export function renderHud(ctx, screen, runState, world, surface, input, actions) {
  const top = HUD_LAYOUT.topBar;
  ctx.fillStyle = PALETTE.slateGlass; ctx.fillRect(top.x, top.y, top.w, top.h);
  ctx.strokeStyle = 'rgba(228, 168, 83, 0.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, top.h); ctx.lineTo(top.w, top.h); ctx.stroke();

  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = uiFont(900, 19); ctx.fillStyle = PALETTE.gold; ctx.fillText('PERIHELION 09', 16, 17);
  const subLabel = screen === SCREEN_SURFACE && surface
    ? `${surface.planet.name} · ${surface.biome.label.toUpperCase()}`
    : `SECTOR ${world.node.depth}/${runState.galaxy.maxDepth} · ${world.node.zoneName} ×${world.node.multiplier.toFixed(1)}`;
  ctx.font = uiFont(700, 11); ctx.fillStyle = PALETTE.teal; ctx.fillText(subLabel, 16, 36);

  const totalZ = runState.galaxy.maxDepth;
  for (let z = 1; z <= totalZ; z += 1) {
    const zx = 22 + (z - 1) * 32; const zy = 53;
    if (z < totalZ) {
      ctx.strokeStyle = z < world.node.depth ? '#2dd4bf' : 'rgba(159, 176, 204, 0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(zx + 6, zy); ctx.lineTo(zx + 26, zy); ctx.stroke();
    }
    ctx.fillStyle = z < world.node.depth ? '#4ade80' : z === world.node.depth ? '#ffd166' : '#1e293b';
    ctx.strokeStyle = z === world.node.depth ? '#ffffff' : 'rgba(228,168,83,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(zx, zy, z === world.node.depth ? 6.5 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  const gauges = screen === SCREEN_SURFACE && surface
    ? (() => {
        const m = Math.floor(surface.stormTimer / 60); const s = String(Math.floor(surface.stormTimer % 60)).padStart(2, '0');
        return [
          [300, 180, 'ROVER BATTERY', `${Math.round(surface.battery)}%`, surface.battery / 100, '#2dd4bf', 'AUTO-SOLAR'],
          [492, 186, 'SHIP FUEL GAIN', `+${Math.round(surface.fuelHarvested)}`, Math.min(1, surface.fuelHarvested / 60), '#eb8634', 'BANKED'],
          [690, 175, 'CORE CARGO', `${surface.cargo} / ${runState.cargoMax}`, surface.cargo / runState.cargoMax, '#ffd166', 'SAMPLES'],
          [877, 170, 'STORM CLOCK', `0${m}:${s}`, surface.stormTimer / 105, surface.stormTimer < 30 ? '#ef5b5b' : '#a78bfa', 'EXTRACT'],
          [1059, 206, 'TOTAL DATA', runState.data.toLocaleString('en-US'), 1, '#ffd166', `CHAIN ×${runState.chain}`],
        ];
      })()
    : (() => {
        const wd = Math.max(0, Math.round((world.ship.x - world.waveX) / Math.max(1, world.waveSpeed)));
        const m = Math.floor(wd / 60); const s = String(wd % 60).padStart(2, '0');
        return [
          [300, 186, 'SHIP FUEL', `${Math.round(runState.fuel)} / ${runState.fuelMax}`, runState.fuel / runState.fuelMax, runState.fuel < 25 ? '#ef5b5b' : '#eb8634', world.ship.skimming ? 'SKIMMING!' : 'RESERVE'],
          [498, 178, 'HULL ARMOR', `${Math.round(runState.hull)} / ${runState.hullMax}`, runState.hull / runState.hullMax, runState.hull < 35 ? '#ef5b5b' : '#4ade80', runState.hullSpec.name.split(' ')[0]],
          [688, 176, 'SOLAR WAVE', `${m}:${s}`, Math.min(1, wd / 45), wd < 10 ? '#ef5b5b' : '#ffd166', world.node.hazard],
          [876, 186, 'DATA ARCHIVE', runState.data.toLocaleString('en-US'), 1, '#ffd166', `PROBES: ${runState.probes}`],
          [1074, 192, 'SURVEY CHAIN', `×${runState.chain}.0`, runState.chain / 6, '#2dd4bf', `${runState.codex.length} RELICS`],
        ];
      })();
  for (const [gx, gw, lbl, val, r, col, sub] of gauges) drawResourceGauge(ctx, gx, 10, gw, lbl, val, r, col, sub);

  drawFieldLogPanel(ctx, screen, runState, world, surface);
  drawCircularMinimap(ctx, screen, world, surface);

  const comms = getCrewTransmission(screen, runState, world, surface);
  const cb = { x: 196, y: 652, w: 380, h: 72 };
  drawParchmentCard(ctx, cb.x, cb.y, cb.w, cb.h, 8, comms.accent, 2);
  drawCrewPortrait(ctx, comms.crewId, cb.x + 34, cb.y + 36, 23);
  drawPill(ctx, cb.x + 66, cb.y + 8, 214, 17, '#131d38', `${comms.name} · ${comms.role}`, comms.accent, 9);
  ctx.textAlign = 'left'; ctx.font = uiFont(700, 11); ctx.fillStyle = '#0f172a';
  let l1 = ''; let l2 = '';
  for (const w of comms.line.split(' ')) { if ((l1 + ' ' + w).trim().length <= 44) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); }
  ctx.fillText(l1, cb.x + 66, cb.y + 37);
  if (l2) ctx.fillText(l2.slice(0, 46), cb.x + 66, cb.y + 54);

  const sb = { x: 584, y: 652, w: 368, h: 72 };
  drawCard(ctx, sb.x, sb.y, sb.w, sb.h, 8, PALETTE.slateGlass, 'rgba(45, 212, 191, 0.55)', 1.5);
  const isSurf = screen === SCREEN_SURFACE && surface;
  const drillTgt = isSurf && surface.rover.drillingTargetId ? surface.monoliths.find((m) => m.id === surface.rover.drillingTargetId) : null;
  const lock = !isSurf ? (world.activeBeams?.[0] || null) : null;
  const specTitle = isSurf
    ? (drillTgt ? `CORE DRILL RESONANCE · ${Math.round(drillTgt.progress * 100)}%` : surface.atLander ? 'LANDER TELEMETRY · READY' : 'SEISMIC ARRAY · STANDING BY')
    : (lock ? `SPECTRO-LOCK ${Math.round(lock.progress * 100)}% · ${lock.target.name}` : world.nearbyLandingBody ? `ORBITAL DESCENT · ${world.nearbyLandingBody.name}` : 'SPECTRO-SCANNER · READY');
  const specSub = isSurf
    ? (drillTgt ? `SAMPLE: ${drillTgt.relic.name} · +${Math.round((drillTgt.dataValue + drillTgt.relic.data) * runState.mods.dataMult)} DATA` : `CARGO ${surface.cargo}/${runState.cargoMax} · BANKED +${Math.round(surface.fuelHarvested)} FUEL`)
    : (lock ? (lock.target.relic ? `SIGNAL: ${lock.target.relic.name} · ${lock.target.relic.rarity}` : `SIGNAL: ${lock.target.biomeLabel.toUpperCase()} · +${lock.target.dataValue} DATA`) : world.atJumpGate ? 'JUMP GATE ALIGNED · -30% JUMP FUEL' : `SCAN ${runState.hullSpec.scanRange + runState.mods.scanRange}px · CHAIN ×${runState.chain}.0`);
  ctx.font = uiFont(800, 11); ctx.fillStyle = '#2dd4bf'; ctx.textAlign = 'left'; ctx.fillText(specTitle, sb.x + 12, sb.y + 17);
  ctx.font = uiFont(600, 10); ctx.fillStyle = PALETTE.gold; ctx.fillText(specSub, sb.x + 12, sb.y + 34);

  const barCols = ['#2dd4bf', '#ffd166', '#eb8634', '#4ade80'];
  const tPhase = runState.elapsed || world?.elapsed || 1;
  const live = isSurf ? Boolean(drillTgt) : Boolean(lock);
  for (let i = 0; i < 16; i += 1) {
    const h = (live ? 7 : 4) + Math.abs(Math.sin(tPhase * 4 + i * 0.7)) * (live ? 17 : 7);
    ctx.fillStyle = barCols[i % barCols.length]; ctx.fillRect(sb.x + 12 + i * 21.5, sb.y + 64 - h, 15, h);
  }

  if (screen !== SCREEN_SURFACE && world.toast) {
    const t = HUD_LAYOUT.toast;
    drawCard(ctx, t.x, t.y, t.w, t.h, 10, 'rgba(13, 19, 36, 0.94)', world.toast.color, 2.2);
    ctx.textAlign = 'center'; ctx.font = uiFont(900, 15); ctx.fillStyle = world.toast.color; ctx.fillText(world.toast.title, t.x + t.w / 2, t.y + 24);
    ctx.font = uiFont(600, 12); ctx.fillStyle = PALETTE.cream; ctx.fillText(world.toast.subtitle, t.x + t.w / 2, t.y + 48);
  }

  const bar = HUD_LAYOUT.bottomBar;
  ctx.fillStyle = PALETTE.slateGlass; ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.strokeStyle = 'rgba(228, 168, 83, 0.45)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, bar.y); ctx.lineTo(bar.w, bar.y); ctx.stroke();

  const buttons = screen === SCREEN_SURFACE && surface
    ? [
        ['btn_drive', 'WASD · DRIVE ROVER', false, null],
        ['btn_seismic', 'SPACE · SEISMIC PULSE', true, actions.onPulse],
        ['btn_drill', 'CLICK / E · CORE DRILL', false, null],
        ['btn_extract', surface.atLander ? 'E · LAUNCH TO ORBIT' : 'RETURN TO LANDER', surface.atLander, actions.onExtract],
        ['btn_audio', actions.muted ? 'M · AUDIO OFF' : 'M · AUDIO ON', false, actions.onToggleAudio],
      ]
    : [
        ['btn_thrust', 'WASD · THRUST / SHIFT BOOST', false, null],
        ['btn_scan', 'SPACE · SPECTRO-SCAN', true, actions.onScan],
        ['btn_probe', `R · PROBE (${runState.probes})`, runState.probes > 0, actions.onProbe],
        ['btn_land', world.nearbyLandingBody ? `E · LAND ${world.nearbyLandingBody.name.split(' ')[0]}` : 'E · LAND ON PLANET', Boolean(world.nearbyLandingBody), actions.onLand],
        ['btn_chart', runState.pendingRefits > 0 ? `TAB · STAR CHART & REFIT (${runState.pendingRefits})` : 'TAB · STAR CHART & REFIT', world.atJumpGate || runState.pendingRefits > 0, actions.onChart],
        ['btn_audio', actions.muted ? 'M · MUTED' : 'M · AUDIO', false, actions.onToggleAudio],
      ];

  const pad = 14; const gap = 10; const btnW = (bar.w - pad * 2 - gap * (buttons.length - 1)) / buttons.length;
  buttons.forEach(([id, label, active, onClick], idx) => {
    const bx = pad + idx * (btnW + gap); const by = bar.y + 13; const bh = 40;
    const hovered = input.isHovered(id);
    if (onClick) input.addHitRegion(id, { x: bx, y: by, w: btnW, h: bh }, onClick);
    drawCard(ctx, bx, by, btnW, bh, 7, active ? 'rgba(45, 212, 191, 0.22)' : hovered ? 'rgba(228, 168, 83, 0.2)' : 'rgba(22, 31, 54, 0.92)', active ? '#2dd4bf' : hovered ? '#ffd166' : 'rgba(228, 168, 83, 0.5)', active ? 2 : 1.2);
    ctx.font = uiFont(700, 12); ctx.fillStyle = active ? '#2dd4bf' : PALETTE.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + btnW / 2, by + bh / 2);
  });
}
