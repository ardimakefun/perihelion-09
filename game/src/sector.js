// Sector orbital simulation: Newtonian thrust, gravity slingshot curves, gas skimming, solar wave, and recon probes.

import { BIOME_TYPES, RELIC_CATALOG } from './catalog.js';
import { HUD_LAYOUT, SHIP_PHYSICS } from './config.js';
import { createRng } from './rng.js';

const PLANET_NAMES = [
  'AURELIA-IV', 'THESSALY', 'CINNABAR', 'BOREALIS-IX', 'CALDERA-V',
  'KESTREL REEF', 'ORPHEUS', 'SOLIS-VII', 'BERYL CREST', 'VESPERA',
  'HALCYON-II', 'MERIDIAN ROCK', 'TYCHO REACH', 'NAUTILUS-VI',
];

export function createSectorWorld(node, runState, seed) {
  const rng = createRng(seed ^ node.seed);
  const width = 3400;
  const height = 2400;
  const bodies = [];
  const sites = [];

  const ship = { x: 440, y: height * 0.52, vx: 65, vy: -14, angle: -0.18, radius: 18, thrusting: false, boosting: false, skimming: false, slingshotCooldown: 0, lastSlingshotBodyId: null, ionTrailLeft: [], ionTrailRight: [] };
  const primaryBiome = node.primaryBiome || 'CANYON_WORLD';
  const landablePool = ['CANYON_WORLD', 'CRYO_MOON', 'VOLCANIC_CALDERA', 'SPORE_ARCHIPELAGO'];
  const secondBiome = landablePool.find((b) => b !== primaryBiome) || 'CRYO_MOON';

  const layoutSlots = [
    { x: node.depth === 1 ? 820 : 960, y: node.depth === 1 ? 1110 : 1080, biome: 'AMBER_GIANT', radius: 90, rings: true, mass: 1.55 },
    { x: node.depth === 1 ? 880 : 1460, y: node.depth === 1 ? 1380 : 1490, biome: primaryBiome, radius: 64, rings: false, mass: 1.05 },
    { x: 1920, y: 850, biome: secondBiome, radius: 58, rings: rng.chance(0.4), mass: 0.95 },
    { x: 2460, y: 1550, biome: rng.pick(landablePool), radius: 54, rings: false, mass: 0.9 },
  ];

  const shuffledNames = rng.shuffle(PLANET_NAMES);
  layoutSlots.forEach((slot, idx) => {
    const biome = BIOME_TYPES[slot.biome];
    bodies.push({
      id: `body_${node.depth}_${idx}`, kind: 'planet', name: shuffledNames[idx], biomeKey: slot.biome, biomeLabel: biome.label,
      landable: biome.landable, skimmable: biome.skimmable, x: slot.x + rng.range(-75, 75), y: slot.y + rng.range(-65, 65),
      radius: slot.radius, gravityRadius: slot.radius * 3.1, slingshotInner: slot.radius * 1.42, slingshotOuter: slot.radius * 2.45,
      skimRadius: slot.radius * 1.78, rings: slot.rings, ringTilt: rng.range(-0.42, 0.36), mass: slot.mass,
      seed: (seed + idx * 719 + node.depth * 173) >>> 0, scanned: false, explored: false, scanProgress: 0,
      discoveredIn: false, revealed: idx <= 1, relic: rng.pick(RELIC_CATALOG),
      dataValue: Math.round(biome.baseData * node.multiplier), slingshotReady: true,
    });
  });

  // Add 1 Derelict Brass Relay and 1 Fuel Comet + 1 hidden Relic Vault site.
  sites.push(
    { id: `relay_${node.depth}`, kind: 'relay', name: `BRASS RELAY-${node.depth}B`, biomeLabel: 'Derelict Relay', x: 1180 + rng.range(-60, 80), y: 720 + rng.range(-60, 60), radius: 26, scanned: false, scanProgress: 0, revealed: true, relic: rng.pick(RELIC_CATALOG), dataValue: Math.round(240 * node.multiplier) },
    { id: `comet_${node.depth}`, kind: 'comet', name: `AMBER COMET-${rng.int(12, 88)}`, biomeLabel: 'Volatile Comet', x: 2150 + rng.range(-90, 90), y: 1240 + rng.range(-80, 80), vx: -12, vy: 8, radius: 24, scanned: false, scanProgress: 0, revealed: true, fuelYield: 26, dataValue: Math.round(170 * node.multiplier) },
    { id: `vault_${node.depth}`, kind: 'vault', name: `VAULT ANOMALY-${node.depth}X`, biomeLabel: 'Subspace Vault', x: 2660 + rng.range(-90, 70), y: 920 + rng.range(-80, 80), radius: 28, scanned: false, scanProgress: 0, revealed: false, relic: RELIC_CATALOG.find((r) => r.rarity === 'MYTHIC') || rng.pick(RELIC_CATALOG), dataValue: Math.round(410 * node.multiplier) },
  );

  const jumpGate = { x: 3040, y: 1160 + rng.range(-120, 120), radius: 62, pulse: 0 };
  const dust = Array.from({ length: 150 }, () => ({ x: rng.range(0, width), y: rng.range(0, height), size: rng.range(1.0, 2.8), alpha: rng.range(0.2, 0.72), warm: rng.chance(0.45) }));

  return {
    node, width, height, ship, bodies, sites, jumpGate, dust,
    probes: [], particles: [], callouts: [], scanWaves: [], activeBeams: [], toast: null,
    waveX: -140, waveSpeed: node.waveSpeed * Math.max(0.55, 1 - runState.mods.waveSlow),
    elapsed: 0, scanCooldown: 0, skimTickTimer: 0, waveDamageTimer: 0,
    camera: { x: ship.x - HUD_LAYOUT.viewport.w * 0.42, y: ship.y - HUD_LAYOUT.viewport.h * 0.5 },
    nearbyLandingBody: null, atJumpGate: false, predictedPath: [],
    objectives: { scannedCount: 0, targetScans: 3, landedSurface: false },
  };
}

export function spawnParticles(world, x, y, count, vxBase, vyBase, color, spread = 95, life = 0.55, size = 3.2) {
  for (let i = 0; i < count; i += 1) {
    const ang = Math.random() * Math.PI * 2; const spd = Math.random() * spread;
    world.particles.push({ x, y, vx: vxBase + Math.cos(ang) * spd, vy: vyBase + Math.sin(ang) * spd, life, maxLife: life, size: size * (0.65 + Math.random() * 0.7), color });
  }
}

export function addCallout(world, x, y, text, color = '#ffd166') {
  world.callouts.push({ x, y, text, color, life: 1.9, maxLife: 1.9 });
}

export function computePredictedPath(world, steps = 42) {
  const { ship, bodies } = world; const pts = [];
  let px = ship.x; let py = ship.y; let pvx = ship.vx; let pvy = ship.vy; const simDt = 0.055;
  for (let s = 0; s < steps; s += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      const b = bodies[i]; const dx = b.x - px; const dy = b.y - py;
      const distSq = dx * dx + dy * dy; const dist = Math.sqrt(distSq);
      if (dist > b.radius * 1.1 && dist < b.gravityRadius) {
        const pull = (SHIP_PHYSICS.gravityG * b.mass) / Math.max(distSq, 2400);
        pvx += (dx / dist) * pull * simDt; pvy += (dy / dist) * pull * simDt;
      }
    }
    pvx *= Math.exp(-SHIP_PHYSICS.linearDrag * 0.45 * simDt); pvy *= Math.exp(-SHIP_PHYSICS.linearDrag * 0.45 * simDt);
    px += pvx * simDt; py += pvy * simDt; pts.push({ x: px, y: py });
  }
  return pts;
}

export function launchReconProbe(world, runState, audio, targetAngle = null) {
  if (runState.probes <= 0) return false;
  runState.probes -= 1; runState.stats.probesFired += 1;
  const ang = targetAngle ?? world.ship.angle; const speed = 510;
  world.probes.push({ x: world.ship.x + Math.cos(ang) * 26, y: world.ship.y + Math.sin(ang) * 26, vx: Math.cos(ang) * speed + world.ship.vx * 0.25, vy: Math.sin(ang) * speed + world.ship.vy * 0.25, life: 3.4, trail: [], revealRadius: 340 + runState.mods.probeRadius });
  spawnParticles(world, world.ship.x + Math.cos(ang) * 24, world.ship.y + Math.sin(ang) * 24, 10, 0, 0, '#2dd4bf', 110, 0.45, 2.8);
  addCallout(world, world.ship.x, world.ship.y - 32, 'RECON PROBE LAUNCHED', '#2dd4bf');
  if (audio) audio.playProbeLaunch();
  return true;
}

export function stepSectorWorld(world, runState, input, dt, audio) {
  const { ship, bodies, sites } = world;
  world.elapsed += dt;
  world.scanCooldown = Math.max(0, world.scanCooldown - dt);
  ship.slingshotCooldown = Math.max(0, ship.slingshotCooldown - dt);

  // Turning via A/D, Left/Right, or smooth steering toward cursor on Right-Mouse thrust.
  let turn = 0;
  if (input.isDown('KeyA') || input.isDown('ArrowLeft')) turn -= 1;
  if (input.isDown('KeyD') || input.isDown('ArrowRight')) turn += 1;
  if (turn === 0 && input.mouse.rightDown && input.mouse.x < HUD_LAYOUT.viewport.w) {
    const wx = input.mouse.x + world.camera.x;
    const wy = input.mouse.y - HUD_LAYOUT.viewport.y + world.camera.y;
    const diff = Math.atan2(Math.sin(Math.atan2(wy - ship.y, wx - ship.x) - ship.angle), Math.cos(Math.atan2(wy - ship.y, wx - ship.x) - ship.angle));
    turn = Math.max(-1, Math.min(1, diff * 2.5));
  }
  ship.angle += turn * SHIP_PHYSICS.turnRate * runState.mods.turnMult * dt;

  // Thrust & boost via W/Up/RightMouse.
  const wantsThrust = input.isDown('KeyW') || input.isDown('ArrowUp') || input.mouse.rightDown;
  const wantsBrake = input.isDown('KeyS') || input.isDown('ArrowDown');
  const wantsBoost = input.isDown('ShiftLeft') || input.isDown('ShiftRight');

  ship.thrusting = wantsThrust && runState.fuel > 0;
  ship.boosting = ship.thrusting && wantsBoost && runState.fuel > 1;

  if (ship.thrusting) {
    const accel = (ship.boosting ? SHIP_PHYSICS.boostAccel : SHIP_PHYSICS.thrustAccel) * runState.hullSpec.thrustMult * runState.mods.thrust;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    const burn = (ship.boosting ? SHIP_PHYSICS.fuelBurnBoost : SHIP_PHYSICS.fuelBurnThrust) * runState.mods.fuelBurn;
    runState.fuel = Math.max(0, runState.fuel - burn * dt);

    const backX = ship.x - Math.cos(ship.angle) * 24; const backY = ship.y - Math.sin(ship.angle) * 24;
    if (Math.random() < (ship.boosting ? 0.95 : 0.65)) {
      spawnParticles(world, backX, backY, ship.boosting ? 2 : 1, -Math.cos(ship.angle) * 140 + ship.vx * 0.25, -Math.sin(ship.angle) * 140 + ship.vy * 0.25, ship.boosting ? '#2dd4bf' : '#ffd166', 45, 0.38, ship.boosting ? 3.8 : 2.8);
    }
  }
  if (audio) audio.setThrust(ship.boosting ? 1 : ship.thrusting ? 0.6 : 0);
  if (wantsBrake) { const bf = Math.exp(-SHIP_PHYSICS.brakeDrag * dt); ship.vx *= bf; ship.vy *= bf; }

  ship.skimming = false; let nearbyLandingBody = null;
  for (let i = 0; i < bodies.length; i += 1) {
    const b = bodies[i]; const dx = b.x - ship.x; const dy = b.y - ship.y;
    const distSq = dx * dx + dy * dy; const dist = Math.sqrt(distSq);
    if (dist < b.gravityRadius && dist > 1) {
      const pull = (SHIP_PHYSICS.gravityG * b.mass) / Math.max(distSq, 2600);
      ship.vx += (dx / dist) * pull * dt; ship.vy += (dy / dist) * pull * dt;
    }
    const minDist = b.radius + ship.radius;
    if (dist < minDist && dist > 0.01) {
      const nx = (ship.x - b.x) / dist; const ny = (ship.y - b.y) / dist;
      ship.x = b.x + nx * minDist; ship.y = b.y + ny * minDist;
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) { ship.vx -= 1.4 * dot * nx; ship.vy -= 1.4 * dot * ny; }
    }
    const speed = Math.hypot(ship.vx, ship.vy);
    if (b.slingshotReady && ship.slingshotCooldown <= 0 && dist >= b.slingshotInner && dist <= b.slingshotOuter && speed > 135) {
      const tangentDot = Math.abs((ship.vx * -dy + ship.vy * dx) / (dist * speed));
      if (tangentDot > 0.72) {
        b.slingshotReady = false; ship.slingshotCooldown = 2.6;
        const boost = SHIP_PHYSICS.slingshotBoost * runState.mods.slingshotMult;
        ship.vx += (ship.vx / speed) * boost; ship.vy += (ship.vy / speed) * boost;
        const bonusData = Math.round(95 * world.node.multiplier * runState.mods.dataMult);
        runState.data += bonusData; runState.stats.slingshots += 1;
        addCallout(world, ship.x, ship.y - 34, `SLINGSHOT +${bonusData} DATA`, '#ffd166');
        runState.pushLog('SLINGSHOT', `Gravity assist around ${b.name}`, `+${bonusData} Data · Free velocity surge`, '#ffd166');
        spawnParticles(world, ship.x, ship.y, 16, 0, 0, '#ffd166', 140, 0.55, 3.2);
        if (audio) audio.playSlingshotWhoosh();
      }
    }
    if (b.skimmable && dist <= b.skimRadius) {
      ship.skimming = true; world.skimTickTimer += dt;
      const fuelGain = 7.5 * (1 + runState.mods.skimRate) * dt;
      const before = runState.fuel; runState.fuel = Math.min(runState.fuelMax, runState.fuel + fuelGain);
      runState.stats.fuelGained += runState.fuel - before;
      if (world.skimTickTimer >= 0.45) { world.skimTickTimer = 0; addCallout(world, ship.x, ship.y - 26, '+FUEL SKIM', '#eb8634'); if (audio) audio.playFuelScoop(); }
    }
    if (b.landable && dist <= b.radius + 95) nearbyLandingBody = b;
  }
  world.nearbyLandingBody = nearbyLandingBody;

  // Apply space drag and clamp max speed.
  const drag = Math.exp(-SHIP_PHYSICS.linearDrag * dt);
  ship.vx *= drag; ship.vy *= drag;
  const maxSpd = ship.boosting ? SHIP_PHYSICS.boostMaxSpeed : SHIP_PHYSICS.maxSpeed;
  const curSpd = Math.hypot(ship.vx, ship.vy);
  if (curSpd > maxSpd) { ship.vx = (ship.vx / curSpd) * maxSpd; ship.vy = (ship.vy / curSpd) * maxSpd; }
  ship.x = Math.max(40, Math.min(world.width - 40, ship.x + ship.vx * dt));
  ship.y = Math.max(40, Math.min(world.height - 40, ship.y + ship.vy * dt));

  const perpX = -Math.sin(ship.angle) * 14; const perpY = Math.cos(ship.angle) * 14;
  const rearX = ship.x - Math.cos(ship.angle) * 16; const rearY = ship.y - Math.sin(ship.angle) * 16;
  ship.ionTrailLeft.push({ x: rearX + perpX, y: rearY + perpY });
  ship.ionTrailRight.push({ x: rearX - perpX, y: rearY - perpY });
  if (ship.ionTrailLeft.length > 34) ship.ionTrailLeft.shift();
  if (ship.ionTrailRight.length > 34) ship.ionTrailRight.shift();

  for (const s of sites) {
    if (s.kind === 'comet') {
      s.x = Math.max(240, Math.min(world.width - 240, s.x + s.vx * dt));
      s.y = Math.max(220, Math.min(world.height - 220, s.y + s.vy * dt));
      if (Math.hypot(ship.x - s.x, ship.y - s.y) < s.radius + 46 && !s.skimmed) {
        s.skimmed = true;
        const gained = Math.min(runState.fuelMax - runState.fuel, s.fuelYield);
        runState.fuel += gained; runState.stats.fuelGained += gained;
        addCallout(world, s.x, s.y - 28, `+${Math.round(s.fuelYield)} COMET FUEL`, '#2dd4bf');
        runState.pushLog('FUEL', `Harvested ${s.name}`, `+${Math.round(s.fuelYield)} Ship Fuel captured`, '#2dd4bf');
        if (audio) audio.playFuelScoop();
      }
    }
  }

  for (let i = world.probes.length - 1; i >= 0; i -= 1) {
    const p = world.probes[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 26) p.trail.shift();
    for (const target of [...bodies, ...sites]) {
      if (!target.revealed && Math.hypot(p.x - target.x, p.y - target.y) <= p.revealRadius) {
        target.revealed = true;
        addCallout(world, target.x, target.y - target.radius - 16, `CHARTED: ${target.name}`, '#2dd4bf');
      }
    }
    if (p.life <= 0 || p.x < 0 || p.x > world.width || p.y < 0 || p.y > world.height) world.probes.splice(i, 1);
  }

  world.waveX += world.waveSpeed * dt;
  if (ship.x < world.waveX) {
    world.waveDamageTimer += dt;
    if (world.waveDamageTimer >= 0.45) {
      world.waveDamageTimer = 0;
      const dmg = 5.5 * (1 - runState.mods.hazardResist);
      runState.hull = Math.max(0, runState.hull - dmg);
      addCallout(world, ship.x, ship.y - 30, `-${Math.round(dmg)} CORONAL HEAT`, '#ef5b5b');
    }
  }

  world.jumpGate.pulse += dt * 2.4;
  world.atJumpGate = Math.hypot(ship.x - world.jumpGate.x, ship.y - world.jumpGate.y) <= world.jumpGate.radius + 54;

  for (const list of [world.particles, world.callouts]) {
    const isCallout = list === world.callouts;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      if (isCallout) item.y -= 20 * dt; else { item.x += item.vx * dt; item.y += item.vy * dt; }
      item.life -= dt;
      if (item.life <= 0) list.splice(i, 1);
    }
  }
  if (world.toast) { world.toast.life -= dt; if (world.toast.life <= 0) world.toast = null; }
  world.predictedPath = computePredictedPath(world, runState.mods.forecastSteps);

  const targetCamX = ship.x + ship.vx * 0.28 - HUD_LAYOUT.viewport.w * 0.46;
  const targetCamY = ship.y + ship.vy * 0.28 - HUD_LAYOUT.viewport.h * 0.5;
  const lerp = 1 - Math.exp(-7.5 * dt);
  world.camera.x = Math.max(0, Math.min(world.width - HUD_LAYOUT.viewport.w, world.camera.x + (targetCamX - world.camera.x) * lerp));
  world.camera.y = Math.max(0, Math.min(world.height - HUD_LAYOUT.viewport.h, world.camera.y + (targetCamY - world.camera.y) * lerp));
}
