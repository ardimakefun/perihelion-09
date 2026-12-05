// Deterministic screenshot director (?shot=space|surface|chart|codex) staging real game state.

import { REFIT_CATALOG, RELIC_CATALOG } from './catalog.js';
import { SCREEN_CHART, SCREEN_DEBRIEF, SCREEN_SPACE, SCREEN_SURFACE } from './config.js';
import { getNodeById, getReachableNodes, unlockSecretShortcut } from './galaxy.js';
import { triggerSpectroScan } from './scanner.js';
import { computePredictedPath, launchReconProbe, spawnParticles } from './sector.js';
import { createSurfaceWorld, triggerSeismicPulse } from './surface.js';

function stageSpaceShot(game) {
  const g = game.runState.galaxy;
  const d2 = getReachableNodes(g)[0]?.node;
  if (d2) g.currentNodeId = d2.id;
  const d3 = getReachableNodes(g)[1]?.node || getReachableNodes(g)[0]?.node;
  if (d3) game.enterSector(d3);

  const rs = game.runState;
  const w = game.sectorWorld;
  REFIT_CATALOG[0].apply(rs);
  REFIT_CATALOG[2].apply(rs);
  rs.refits = [REFIT_CATALOG[0], REFIT_CATALOG[2]];
  rs.fuel = 68;
  rs.hull = 92;
  rs.data = 2840;
  rs.chain = 4;
  rs.probes = 4;
  rs.elapsed = 2.4;
  w.elapsed = 2.4;
  rs.codex = RELIC_CATALOG.slice(0, 4).map((r, i) => ({
    ...r,
    kind: 'RELIC',
    planet: `SECTOR ${i + 1}`,
    effectText: r.effectText,
  }));
  rs.fieldLog = [
    ['RELIC', 'HELIOS PRISM (AURELIA)', 'Unlocks Hidden Slipstream · +640 Data', '#ffd166'],
    ['SLINGSHOT', 'Gravity assist · Gas Giant', '+195 Data · Free velocity surge', '#ffd166'],
    ['SURFACE', 'Drilled CRYSTAL MONOLITH', 'AMBER CAPACITOR (+28 Ship Fuel)', '#eb8634'],
    ['ROUTE', 'Slipstream Shortcut Open', 'Zone 2 -> Zone 4 (-7 Fuel saved)', '#2dd4bf'],
    ['FUEL', 'Skimmed SOLIS-VII Bands', '+18 Ship Fuel captured safely', '#eb8634'],
  ].map(([category, title, detail, color]) => ({ category, title, detail, color }));

  const giant = w.bodies[0]; const landPlanet = w.bodies[1];
  const relay = w.sites[0]; const comet = w.sites[1];
  giant.x = 1040; giant.y = 1120; giant.radius = 96;
  landPlanet.x = 1485; landPlanet.y = 1315; landPlanet.radius = 66;
  relay.x = 1435; relay.y = 1015; relay.revealed = true; relay.scanProgress = 0.88; relay.relic = RELIC_CATALOG[19];
  if (comet) { comet.x = 1605; comet.y = 925; comet.revealed = true; }

  Object.assign(w.ship, { x: 1185, y: 1165, vx: 215, vy: -125, angle: -0.52, thrusting: true, boosting: true });
  w.waveX = 835; w.objectives.scannedCount = 2; w.objectives.landedSurface = true;

  for (let i = 0; i < 28; i += 1) {
    const back = (28 - i) * 6.5; const curve = Math.sin(i * 0.14) * 16;
    const sx = w.ship.x - Math.cos(w.ship.angle) * back - curve * 0.4;
    const sy = w.ship.y - Math.sin(w.ship.angle) * back + curve;
    const px = -Math.sin(w.ship.angle) * 14; const py = Math.cos(w.ship.angle) * 14;
    w.ship.ionTrailLeft.push({ x: sx + px, y: sy + py });
    w.ship.ionTrailRight.push({ x: sx - px, y: sy - py });
  }
  spawnParticles(w, w.ship.x - Math.cos(w.ship.angle) * 28, w.ship.y - Math.sin(w.ship.angle) * 28, 18, -120, 75, '#ffd166', 45, 0.4, 3.6);

  triggerSpectroScan(w, rs, null);
  w.scanWaves[0].radius = 235; w.scanWaves[0].alpha = 0.72;
  w.activeBeams = [{ target: relay, progress: 0.88 }];
  w.predictedPath = computePredictedPath(w, 54);
  launchReconProbe(w, rs, null, -0.18);
  w.callouts = [
    { x: 1560, y: 1126, text: 'PROBE ACTIVE', color: '#2dd4bf', life: 1.8, maxLife: 1.9 },
    { x: 1065, y: 1275, text: 'SLINGSHOT +195', color: '#ffd166', life: 1.8, maxLife: 1.9 },
  ];
  w.probes[0].x = 1525; w.probes[0].y = 1095;
  for (let k = 0; k < 14; k += 1) w.probes[0].trail.push({ x: w.ship.x + (1525 - w.ship.x) * (k / 13), y: w.ship.y + (1095 - w.ship.y) * (k / 13) });
  w.toast = { title: 'RELIC LOGGED: HELIOS PRISM', subtitle: 'AURELIA-IV · Unlocks Hidden Slipstream Route · +640 DATA', rarity: 'MYTHIC', color: '#ffd166', life: 4, maxLife: 4 };
  w.camera.x = 760; w.camera.y = 855;
  game.screen = SCREEN_SPACE;
}

function stageSurfaceShot(game, seed) {
  const rs = game.runState;
  const g = rs.galaxy;
  const d2 = getReachableNodes(g)[0]?.node;
  if (d2) g.currentNodeId = d2.id;
  const d3 = getReachableNodes(g)[1]?.node || getReachableNodes(g)[0]?.node;
  if (d3) game.enterSector(d3);

  REFIT_CATALOG[0].apply(rs);
  REFIT_CATALOG[6].apply(rs);
  rs.refits = [REFIT_CATALOG[0], REFIT_CATALOG[6]];
  rs.data = 3190;
  rs.chain = 5;
  rs.elapsed = 3.2;
  rs.codex = RELIC_CATALOG.slice(0, 3).map((r, i) => ({
    ...r,
    kind: 'RELIC',
    planet: i === 0 ? 'THESSALY' : 'AURELIA-IV',
    effectText: r.effectText,
  }));

  const planet = game.sectorWorld.bodies.find((b) => b.landable) || game.sectorWorld.bodies[1];
  planet.biomeKey = 'CANYON_WORLD';
  const surf = createSurfaceWorld(planet, rs, seed);
  rs.fieldLog = [
    ['SURFACE', 'Drilled CRYSTAL MONOLITH-1', 'CROWN SEXTANT extracted (+620 Data)', '#ffd166'],
    ['FUEL', `Geyser Siphon (${planet.name})`, '+24 Ship Fuel banked for launch', '#eb8634'],
    ['RELIC', 'HELIOS PRISM (ORBIT)', 'Opened Hidden Slipstream Shortcut', '#2dd4bf'],
    ['SURVEY', 'RUIN DOME-2 Located', 'Seismic scan pinged relic vault', '#2dd4bf'],
    ['REFIT', 'DIAMOND CORE BORER', '+45% Drill Speed · +2 Rover Cargo', '#ffd166'],
  ].map(([category, title, detail, color]) => ({ category, title, detail, color }));

  surf.lander.x = 460; surf.lander.y = 820;
  Object.assign(surf.rover, { x: 770, y: 755, angle: -0.25, turretAngle: -0.22, boosting: false, speed: 0, drillingTargetId: surf.monoliths[0].id });
  surf.battery = 68; surf.cargo = 3; surf.fuelHarvested = 24; surf.stormTimer = 74;

  Object.assign(surf.monoliths[0], { x: 875, y: 720, progress: 0.78, relic: RELIC_CATALOG[11], dataValue: 60 });
  if (surf.monoliths[1]) { surf.monoliths[1].x = 1045; surf.monoliths[1].y = 875; }
  Object.assign(surf.geysers[0], { x: 745, y: 885, harvested: true });
  surf.geysers[1].x = 1040; surf.geysers[1].y = 630;

  for (let i = 0; i < 36; i += 1) {
    const t = i / 35;
    const tx = surf.lander.x + 70 + (surf.rover.x - (surf.lander.x + 70)) * t;
    const ty = surf.lander.y + 30 + (surf.rover.y - (surf.lander.y + 30)) * t + Math.sin(t * Math.PI) * 28;
    surf.tracks.push({ x: tx, y: ty - 10, angle: -0.25, alpha: 0.55 }, { x: tx, y: ty + 10, angle: -0.25, alpha: 0.55 });
  }
  triggerSeismicPulse(surf, null);
  surf.seismicWaves[0].radius = 250; surf.seismicWaves[0].alpha = 0.68;
  for (let k = 0; k < 14; k += 1) {
    surf.sparks.push({ x: surf.monoliths[0].x + Math.cos(k) * 18, y: surf.monoliths[0].y + Math.sin(k) * 18, vx: 0, vy: 0, life: 0.3, maxLife: 0.35, color: k % 2 === 0 ? '#2dd4bf' : '#ffd166' });
  }
  surf.callouts.push({ x: surf.geysers[0].x, y: surf.geysers[0].y - 32, text: '+24 SHIP FUEL!', color: '#eb8634', life: 1.8, maxLife: 2 });
  surf.camera.x = 320; surf.camera.y = 430;
  game.surfaceWorld = surf; game.screen = SCREEN_SURFACE;
}

function stageChartShot(game) {
  const g = game.runState.galaxy;
  const d2 = getReachableNodes(g)[0]?.node;
  if (d2) { const first = getNodeById(g, g.currentNodeId); if (first) first.visited = true; g.currentNodeId = d2.id; d2.visited = true; }
  unlockSecretShortcut(g);
  const choices = getReachableNodes(g);
  g.selectedNodeId = choices[0]?.node.id || g.currentNodeId;
  Object.assign(game.runState, { fuel: 64, hull: 88, data: 2490, pendingRefits: 1 });
  game.runState.codex = RELIC_CATALOG.slice(0, 4).map((r, i) => ({ ...r, kind: 'RELIC', planet: `SECTOR-${i + 1}`, effectText: r.effectText }));
  game.refitChoices = [REFIT_CATALOG[7], REFIT_CATALOG[0], REFIT_CATALOG[2]];
  game.screen = SCREEN_CHART;
}

function stageCodexShot(game) {
  const rs = game.runState;
  Object.assign(rs, { won: true, data: 5680, fuel: 42, hull: 94 });
  Object.assign(rs.stats, { maxDepth: 7, sectorsCleared: 6, slingshots: 5, landings: 3, coresDrilled: 5, shortcutsUnlocked: 2, fuelGained: 88, bestChain: 6, probesFired: 6 });
  rs.refits = [REFIT_CATALOG[7], REFIT_CATALOG[0], REFIT_CATALOG[8], REFIT_CATALOG[2]];
  rs.codex = RELIC_CATALOG.slice(0, 8).map((r, idx) => ({ id: r.id, name: r.name, kind: 'RELIC', rarity: r.rarity, icon: r.icon, planet: `SECTOR ${idx + 1}`, data: r.data + 180, effectText: r.effectText }));
  game.screen = SCREEN_DEBRIEF;
}

export function stageShot(shotName, seed, game) {
  game.startExpedition(seed);
  if (shotName === 'space') stageSpaceShot(game);
  else if (shotName === 'surface') stageSurfaceShot(game, seed);
  else if (shotName === 'chart') stageChartShot(game);
  else if (shotName === 'codex') stageCodexShot(game);
}
