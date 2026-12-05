// Spectro-Scan pulse wave, telemetry lock beams, and discovery consequences that alter the next move.

import { unlockSecretShortcut } from './galaxy.js';
import { addCallout, spawnParticles } from './sector.js';

export function triggerSpectroScan(world, runState, audio) {
  if (world.scanCooldown > 0) return false;
  world.scanCooldown = 0.72;
  const maxRadius = (runState.hullSpec.scanRange + runState.mods.scanRange);
  world.scanWaves.push({
    x: world.ship.x,
    y: world.ship.y,
    radius: 26,
    maxRadius,
    speed: 620,
    alpha: 1,
  });
  if (audio) audio.playScanPing();
  return true;
}

export function applyRelicEffect(relic, world, runState) {
  if (!relic) return '';
  if (relic.effect === 'UNLOCK_SHORTCUT') {
    const opened = unlockSecretShortcut(runState.galaxy);
    if (opened) {
      runState.stats.shortcutsUnlocked += 1;
      return 'Opened Hidden Slipstream Shortcut on Star Chart';
    }
    runState.fuel = Math.min(runState.fuelMax, runState.fuel + 16);
    return '+16 Fuel & Slipstream Telemetry Cached';
  }
  if (relic.effect === 'REFUEL_SURGE') {
    const gain = 26;
    runState.fuel = Math.min(runState.fuelMax, runState.fuel + gain);
    runState.stats.fuelGained += gain;
  } else if (relic.effect === 'THERMAL_ADAPT') {
    runState.mods.waveSlow = Math.min(0.45, runState.mods.waveSlow + 0.08);
    if (world) {
      world.waveX -= 220;
      world.waveSpeed *= 0.84;
    }
  } else if (relic.effect === 'TRIGGER_REFIT') {
    runState.pendingRefits += 1;
  } else if (relic.effect === 'REPAIR_HULL') {
    runState.hull = Math.min(runState.hullMax, runState.hull + 20);
  } else if (relic.effect === 'REVEAL_VAULT') {
    if (world) {
      for (const s of world.sites) s.revealed = true;
      for (const b of world.bodies) b.revealed = true;
    } else {
      runState.data += 160;
      return '+160 Bonus Vault Telemetry';
    }
  } else if (relic.effect === 'BOOST_MULTIPLIER') {
    runState.mods.dataMult += 0.25;
  } else if (relic.effect === 'BOOST_CHAIN') {
    runState.chain = Math.min(6, runState.chain + 1);
  }
  return relic.effectText;
}

export function resolveDiscovery(target, world, runState, audio) {
  if (target.scanned) return;
  target.scanned = true;
  target.revealed = true;
  target.scanProgress = 1;
  world.objectives.scannedCount += 1;

  runState.chain = Math.min(6, runState.chain + 1);
  runState.stats.bestChain = Math.max(runState.stats.bestChain, runState.chain);
  const chainBonus = 1 + (runState.chain - 1) * 0.15;

  const relic = target.relic;
  const relicData = relic ? Math.round(relic.data * runState.mods.relicMult) : 0;
  const totalData = Math.round((target.dataValue + relicData) * chainBonus * runState.mods.dataMult);
  runState.data += totalData;

  let consequenceText = `+${totalData} Data · Chain x${runState.chain}`;
  let badgeLabel = 'SURVEY';
  let badgeColor = '#2dd4bf';

  if (relic) {
    badgeLabel = 'RELIC';
    badgeColor = relic.rarity === 'MYTHIC' ? '#ffd166' : relic.rarity === 'RARE' ? '#eb8634' : '#2dd4bf';
    consequenceText = applyRelicEffect(relic, world, runState);

    runState.codex.push({
      id: `${relic.id}_${world.node.depth}_${target.id}`,
      name: relic.name,
      kind: 'RELIC',
      rarity: relic.rarity,
      icon: relic.icon,
      planet: target.name,
      data: totalData,
      effectText: consequenceText,
    });

    world.toast = {
      title: `RELIC LOGGED: ${relic.name}`,
      subtitle: `${target.name} · ${consequenceText} · +${totalData} DATA`,
      rarity: relic.rarity,
      color: badgeColor,
      life: 4.5,
      maxLife: 4.5,
    };
    runState.pushLog('RELIC', `${relic.name} (${target.name})`, `${consequenceText} · +${totalData} Data`, badgeColor);
  } else {
    runState.codex.push({
      id: `${target.id}_${world.node.depth}`,
      name: target.name,
      kind: 'SITE',
      rarity: 'COMMON',
      icon: 'planet',
      planet: target.biomeLabel,
      data: totalData,
      effectText: consequenceText,
    });
    world.toast = {
      title: `CHARTED: ${target.name}`,
      subtitle: `${target.biomeLabel} · ${consequenceText}`,
      rarity: 'COMMON',
      color: badgeColor,
      life: 3.6,
      maxLife: 3.6,
    };
    runState.pushLog('SURVEY', `${target.name} mapped`, `${target.biomeLabel} · +${totalData} Data`, badgeColor);
  }

  if (target.kind === 'comet' && !target.skimmed) {
    target.skimmed = true;
    runState.fuel = Math.min(runState.fuelMax, runState.fuel + 20);
    runState.stats.fuelGained += 20;
  }

  addCallout(world, target.x, target.y - target.radius - 20, `+${totalData} DATA`, badgeColor);
  spawnParticles(world, target.x, target.y, 20, 0, 0, badgeColor, 160, 0.7, 3.4);
  if (audio) audio.playDiscoveryChime(relic ? relic.rarity : 'COMMON');
}

export function stepScanner(world, runState, dt, audio) {
  const { ship, bodies, sites } = world;
  const targets = [...bodies, ...sites];
  world.activeBeams = [];

  for (let i = world.scanWaves.length - 1; i >= 0; i -= 1) {
    const w = world.scanWaves[i];
    w.radius += w.speed * dt;
    w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);

    for (const t of targets) {
      const dist = Math.hypot(t.x - w.x, t.y - w.y);
      if (dist <= w.radius + t.radius) {
        t.revealed = true;
        if (!t.scanned) {
          t.scanProgress = Math.min(1, t.scanProgress + 0.34);
          if (t.scanProgress >= 1) resolveDiscovery(t, world, runState, audio);
        }
      }
    }

    if (w.radius >= w.maxRadius) world.scanWaves.splice(i, 1);
  }

  // Continuous proximity telemetry lock beam for crisp feedback and fast completion.
  const lockRange = 360 + runState.mods.scanRange * 0.4;
  for (const t of targets) {
    if (t.scanned) continue;
    const dist = Math.hypot(t.x - ship.x, t.y - ship.y);
    if (dist <= lockRange && (t.revealed || dist <= lockRange * 0.7)) {
      const fresh = t.scanProgress === 0;
      t.revealed = true;
      t.scanProgress = Math.min(1, t.scanProgress + dt * 0.65 * runState.mods.scanSpeed);
      if (fresh && audio) audio.playLockBeep();
      world.activeBeams.push({
        target: t,
        progress: t.scanProgress,
      });
      if (t.scanProgress >= 1) {
        resolveDiscovery(t, world, runState, audio);
      }
    }
  }
}
