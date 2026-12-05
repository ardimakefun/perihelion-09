// Diegetic crew specialists and live contextual dialogue transmissions.

import { SCREEN_CHART, SCREEN_SURFACE } from './config.js';

export const CREW_ROSTER = {
  sora: { id: 'sora', name: 'CAPT. SORA VANE', role: 'ASTROGATOR', accent: '#ffd166' },
  kaelen: { id: 'kaelen', name: 'DR. KAELEN ORLOV', role: 'XENOGEOLOGIST', accent: '#2dd4bf' },
  maren: { id: 'maren', name: 'CHIEF ENG. MAREN SOLIS', role: 'DRY-DOCK', accent: '#eb8634' },
};

export function getCrewTransmission(screen, runState, world, surface) {
  if (screen === SCREEN_CHART) {
    const c = CREW_ROSTER.maren;
    if (runState.pendingRefits > 0) {
      return { ...c, line: 'Dry-dock bay hot! Draft a refit [1-3] before engaging Slipstream jump.' };
    }
    return { ...c, line: 'Plot fuel & wave time carefully — golden Slipstream lanes skip a whole zone.' };
  }

  if (screen === SCREEN_SURFACE && surface) {
    const c = CREW_ROSTER.kaelen;
    if (surface.atLander) {
      return { ...c, line: 'Rover strapped on ramp. Hit [E] to bank harvested fuel and launch to orbit!' };
    }
    if (surface.stormTimer < 25) {
      return { ...c, line: 'Thermal squall rising fast! Finish core drill and sprint back to Lander Pad.' };
    }
    if (surface.rover.drillingTargetId) {
      const tgt = surface.monoliths.find((m) => m.id === surface.rover.drillingTargetId);
      const est = tgt ? Math.round((tgt.dataValue + tgt.relic.data) * runState.mods.dataMult) : 0;
      return {
        ...c,
        line: tgt
          ? `Crystal resonance peaking! Hold steady — ${tgt.relic.name} yields +${est} Data.`
          : 'Crystal resonance peaking! Hold beam steady on the core vein.',
      };
    }
    return { ...c, line: 'Pulse [SPACE] to locate buried monoliths and siphon steaming fuel geysers!' };
  }

  const c = CREW_ROSTER.sora;
  if (runState.fuel < 25) {
    return { ...c, line: 'Fuel reserves critical! Skim an amber gas giant ring or land for geysers.' };
  }
  if (world?.atJumpGate) {
    return { ...c, line: 'Jump Gate aligned! Press [TAB] to chart next deep-rim sector & refit hull.' };
  }
  if (world?.toast) {
    return { ...c, line: 'Relic telemetry locked — Slipstream wormhole lane updated on Astrolabe Chart!' };
  }
  if (world?.activeBeams?.length > 0) {
    return { ...c, line: 'Spectro-lock holding steady! Keep drifting along the golden slingshot arc.' };
  }
  return { ...c, line: 'Stay ahead of the Solar Wave! Scan sites [SPACE], fire probes [R], land [E].' };
}
