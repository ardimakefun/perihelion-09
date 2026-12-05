// Planetary surface rover simulation: 6-wheel driving, wheel tracks, core-drill laser, fuel geysers, and seismic scan.

import { BIOME_TYPES, RELIC_CATALOG } from './catalog.js';
import { HUD_LAYOUT, ROVER_PHYSICS } from './config.js';
import { createRng } from './rng.js';
import { applyRelicEffect } from './scanner.js';

export function createSurfaceWorld(planet, runState, seed) {
  const rng = createRng(seed ^ planet.seed ^ 0x517cc1b7);
  const width = 2200;
  const height = 1500;
  const biome = BIOME_TYPES[planet.biomeKey] || BIOME_TYPES.CANYON_WORLD;

  const lander = { x: 430, y: height * 0.56, radius: 56 };
  const rover = { x: lander.x + 125, y: lander.y - 25, vx: 0, vy: 0, angle: -0.22, turretAngle: -0.15, speed: 0, drillingTargetId: null, boosting: false };

  const monoliths = [[960, 690], [1360, 980], [1620, 520], [1840, 1120]].map(([px, py], idx) => ({
    id: `mono_${idx}`,
    name: idx % 2 === 0 ? `CRYSTAL MONOLITH-${idx + 1}` : `RUIN DOME-${idx + 1}`,
    kind: idx % 2 === 0 ? 'monolith' : 'dome',
    x: px + rng.range(-55, 55), y: py + rng.range(-55, 55),
    radius: 30, progress: 0, drilled: false, revealed: idx <= 1,
    relic: idx === 0 && planet.relic ? planet.relic : rng.pick(RELIC_CATALOG),
    dataValue: Math.round(220 * (planet.dataValue / 260)),
  }));

  const geysers = [
    ['gey_0', 820, 1030, 0.2, 24],
    ['gey_1', 1280, 580, 2.1, 22],
    ['gey_2', 1710, 840, 4.0, 26],
  ].map(([id, x, y, phase, fuelYield]) => ({ id, x, y, radius: 34, phase, harvested: false, fuelYield }));

  const rocks = [];
  for (let i = 0; i < 34; i += 1) {
    const rx = rng.range(120, width - 120); const ry = rng.range(120, height - 120);
    if (Math.hypot(rx - lander.x, ry - lander.y) >= 160) rocks.push({ x: rx, y: ry, radius: rng.range(18, 42), rot: rng.range(0, Math.PI * 2), sides: rng.int(5, 8) });
  }

  return {
    planet, biome, width, height, lander, rover, monoliths, geysers, rocks,
    tracks: [], dust: [], sparks: [], seismicWaves: [], callouts: [],
    battery: 100, cargo: 0, fuelHarvested: runState.mods.landingFuelBonus,
    dataCollected: 0, stormTimer: 105, atLander: false, seed: planet.seed,
    camera: { x: rover.x - HUD_LAYOUT.viewport.w * 0.45, y: rover.y - HUD_LAYOUT.viewport.h * 0.5 },
  };
}

export function triggerSeismicPulse(surface, audio) {
  surface.seismicWaves.push({ x: surface.rover.x, y: surface.rover.y, radius: 22, maxRadius: 560, speed: 520, alpha: 1 });
  if (audio) audio.playScanPing();
}

export function stepSurfaceWorld(surface, runState, input, dt, audio, sectorWorld = null) {
  const { rover, monoliths, geysers } = surface;
  surface.stormTimer = Math.max(0, surface.stormTimer - dt);

  let throttle = 0;
  if (input.isDown('KeyW') || input.isDown('ArrowUp')) throttle += 1;
  if (input.isDown('KeyS') || input.isDown('ArrowDown')) throttle -= 0.7;
  let steer = 0;
  if (input.isDown('KeyA') || input.isDown('ArrowLeft')) steer -= 1;
  if (input.isDown('KeyD') || input.isDown('ArrowRight')) steer += 1;

  const boosting = (input.isDown('ShiftLeft') || input.isDown('ShiftRight')) && surface.battery > 4 && throttle > 0;
  rover.boosting = boosting;
  if (steer !== 0) rover.angle += steer * ROVER_PHYSICS.turnRate * dt;

  if (throttle !== 0 && surface.battery > 0) {
    const accel = (boosting ? ROVER_PHYSICS.boostAccel : ROVER_PHYSICS.accel) * (1 + runState.mods.roverSpeed);
    rover.vx += Math.cos(rover.angle) * throttle * accel * dt;
    rover.vy += Math.sin(rover.angle) * throttle * accel * dt;
    const drain = ROVER_PHYSICS.batteryDrainMove * (boosting ? 2.1 : 1.0) * (1 - runState.mods.batterySave);
    surface.battery = Math.max(0, surface.battery - drain * dt);
  } else {
    surface.battery = Math.min(100, surface.battery + 2.8 * dt);
  }

  const drag = Math.exp(-ROVER_PHYSICS.drag * dt);
  rover.vx *= drag; rover.vy *= drag;
  const maxSpd = (boosting ? ROVER_PHYSICS.boostMaxSpeed : ROVER_PHYSICS.maxSpeed) * (1 + runState.mods.roverSpeed);
  const spd = Math.hypot(rover.vx, rover.vy);
  if (spd > maxSpd) { rover.vx = (rover.vx / spd) * maxSpd; rover.vy = (rover.vy / spd) * maxSpd; }
  rover.speed = spd;
  rover.x = Math.max(60, Math.min(surface.width - 60, rover.x + rover.vx * dt));
  rover.y = Math.max(60, Math.min(surface.height - 60, rover.y + rover.vy * dt));
  rover.turretAngle = Math.atan2(input.mouse.y - HUD_LAYOUT.viewport.y + surface.camera.y - rover.y, input.mouse.x + surface.camera.x - rover.x);

  if (spd > 28 && Math.random() < 0.85) {
    const px = -Math.sin(rover.angle) * 11; const py = Math.cos(rover.angle) * 11;
    surface.tracks.push({ x: rover.x + px, y: rover.y + py, angle: rover.angle, alpha: 0.55 }, { x: rover.x - px, y: rover.y - py, angle: rover.angle, alpha: 0.55 });
    if (surface.tracks.length > 260) surface.tracks.splice(0, 2);
    if (Math.random() < 0.4) {
      surface.dust.push({ x: rover.x - Math.cos(rover.angle) * 18, y: rover.y - Math.sin(rover.angle) * 18, vx: -rover.vx * 0.2 + (Math.random() - 0.5) * 35, vy: -rover.vy * 0.2 + (Math.random() - 0.5) * 35, life: 0.55, maxLife: 0.55, size: 5 + Math.random() * 5 });
    }
  }

  for (let i = surface.seismicWaves.length - 1; i >= 0; i -= 1) {
    const w = surface.seismicWaves[i];
    w.radius += w.speed * dt; w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
    for (const m of monoliths) if (Math.hypot(m.x - w.x, m.y - w.y) <= w.radius + m.radius) m.revealed = true;
    if (w.radius >= w.maxRadius) surface.seismicWaves.splice(i, 1);
  }

  rover.drillingTargetId = null;
  if ((input.mouse.down || input.isDown('KeyE')) && surface.battery > 2 && surface.cargo < runState.cargoMax) {
    let best = null; let bestDist = ROVER_PHYSICS.drillRange;
    for (const m of monoliths) {
      if (m.drilled) continue;
      const d = Math.hypot(m.x - rover.x, m.y - rover.y);
      if (d <= bestDist) { best = m; bestDist = d; }
    }
    if (best) {
      rover.drillingTargetId = best.id;
      rover.turretAngle = Math.atan2(best.y - rover.y, best.x - rover.x);
      best.revealed = true;
      best.progress = Math.min(1, best.progress + ROVER_PHYSICS.drillRate * runState.mods.drillSpeed * dt);
      surface.battery = Math.max(0, surface.battery - ROVER_PHYSICS.batteryDrainDrill * dt);

      if (Math.random() < 0.7) {
        surface.sparks.push({ x: best.x + (Math.random() - 0.5) * 14, y: best.y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 170, vy: (Math.random() - 0.5) * 170, life: 0.35, maxLife: 0.35, color: Math.random() < 0.5 ? '#2dd4bf' : '#ffd166' });
      }
      if (audio && Math.random() < 0.18) audio.playDrillTick();

      if (best.progress >= 1) {
        best.drilled = true; surface.cargo += 1; runState.stats.coresDrilled += 1;
        const relic = best.relic; const gainedData = Math.round((best.dataValue + relic.data) * runState.mods.dataMult);
        const effectNote = applyRelicEffect(relic, sectorWorld, runState);
        surface.dataCollected += gainedData; runState.data += gainedData;
        runState.codex.push({ id: `surf_${surface.planet.id}_${best.id}`, name: relic.name, kind: 'RELIC', rarity: relic.rarity, icon: relic.icon, planet: surface.planet.name, data: gainedData, effectText: effectNote });
        surface.callouts.push({ x: best.x, y: best.y - 34, text: `${relic.name} +${gainedData}`, color: '#ffd166', life: 2.2, maxLife: 2.2 });
        runState.pushLog('SURFACE', `Drilled ${best.name}`, `${relic.name} (${effectNote}) +${gainedData} Data`, '#ffd166');
        if (audio) audio.playDiscoveryChime(relic.rarity);
      }
    }
  }

  for (const g of geysers) {
    g.phase += dt * 1.8;
    if (!g.harvested && Math.hypot(g.x - rover.x, g.y - rover.y) <= g.radius + 36) {
      g.harvested = true;
      const yieldFuel = Math.round(g.fuelYield * (1 + runState.mods.skimRate * 0.5));
      surface.fuelHarvested += yieldFuel;
      surface.callouts.push({ x: g.x, y: g.y - 30, text: `+${yieldFuel} SHIP FUEL!`, color: '#eb8634', life: 2.0, maxLife: 2.0 });
      runState.pushLog('FUEL', `Geyser Siphon (${surface.planet.name})`, `+${yieldFuel} Ship Fuel banked for launch`, '#eb8634');
      if (audio) audio.playFuelScoop();
    }
  }

  surface.atLander = Math.hypot(rover.x - surface.lander.x, rover.y - surface.lander.y) <= surface.lander.radius + 38;
  for (const list of [surface.dust, surface.sparks, surface.callouts]) {
    const isCallout = list === surface.callouts;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      if (isCallout) item.y -= 18 * dt; else { item.x += item.vx * dt; item.y += item.vy * dt; }
      item.life -= dt; if (item.life <= 0) list.splice(i, 1);
    }
  }
  const targetX = rover.x - HUD_LAYOUT.viewport.w * 0.48; const targetY = rover.y - HUD_LAYOUT.viewport.h * 0.5;
  const lerp = 1 - Math.exp(-8 * dt);
  surface.camera.x = Math.max(0, Math.min(surface.width - HUD_LAYOUT.viewport.w, surface.camera.x + (targetX - surface.camera.x) * lerp));
  surface.camera.y = Math.max(0, Math.min(surface.height - HUD_LAYOUT.viewport.h, surface.camera.y + (targetY - surface.camera.y) * lerp));
}

export function extractToOrbit(surface, runState, world, audio) {
  const beforeFuel = runState.fuel;
  runState.fuel = Math.min(runState.fuelMax, runState.fuel + surface.fuelHarvested);
  runState.stats.fuelGained += runState.fuel - beforeFuel;
  runState.stats.landings += 1;
  surface.planet.explored = true;
  if (!surface.planet.scanned) {
    surface.planet.scanned = true;
    world.objectives.scannedCount += 1;
  }
  world.objectives.landedSurface = true;
  runState.pushLog('SURFACE', `Launched from ${surface.planet.name}`, `Banked +${Math.round(surface.fuelHarvested)} Fuel & ${surface.cargo} Cores`, '#2dd4bf');
  if (audio) audio.playJumpWarp();
}
