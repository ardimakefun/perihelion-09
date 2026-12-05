// Main game orchestrator for PERIHELION 09: state transitions, fixed-step loop, and shot hook.

import { createAudioEngine } from './audio.js';
import { REFIT_CATALOG } from './catalog.js';
import {
  CANVAS,
  GAME_MODES,
  SCREEN_CHART,
  SCREEN_DEBRIEF,
  SCREEN_SPACE,
  SCREEN_SURFACE,
  SCREEN_TITLE,
  SHIP_HULLS,
  STEP,
} from './config.js';
import { createGalaxy, getNodeById, getReachableNodes } from './galaxy.js';
import { createInputController } from './input.js';
import { renderHud } from './render-hud.js';
import { renderChartScreen } from './render-chart.js';
import { renderDebriefScreen } from './render-debrief.js';
import { renderSpaceViewport } from './render-space.js';
import { renderSurfaceViewport } from './render-surface.js';
import { renderTitleScreen } from './render-title.js';
import { createRng } from './rng.js';
import { stepScanner, triggerSpectroScan } from './scanner.js';
import { createSectorWorld, launchReconProbe, stepSectorWorld } from './sector.js';
import { stageShot } from './shots.js';
import { createSurfaceWorld, extractToOrbit, stepSurfaceWorld, triggerSeismicPulse } from './surface.js';

const canvas = document.getElementById('viewport');
const ctx = canvas.getContext('2d');
const input = createInputController(canvas);
const audio = createAudioEngine();

const game = {
  screen: SCREEN_TITLE,
  hullIdx: 0,
  modeIdx: 0,
  elapsed: 0,
  runState: null,
  sectorWorld: null,
  surfaceWorld: null,
  refitChoices: [],

  startExpedition(seed = 20261205) {
    const hullSpec = SHIP_HULLS[this.hullIdx];
    const modeSpec = GAME_MODES[this.modeIdx];
    const galaxy = createGalaxy(seed, modeSpec);
    const startNode = getNodeById(galaxy, galaxy.currentNodeId);
    const startFuel = Math.max(45, hullSpec.fuelMax + modeSpec.fuelBonus);

    this.runState = {
      seed, elapsed: 0, hullSpec, modeSpec, modeId: modeSpec.id, galaxy,
      fuel: startFuel, fuelMax: hullSpec.fuelMax, hull: hullSpec.hullMax, hullMax: hullSpec.hullMax,
      cargoMax: hullSpec.cargoMax, probes: 5, data: 0, chain: 1, pendingRefits: 0, atJumpGate: false,
      refits: [], codex: [], won: false, endReason: '',
      fieldLog: [{ category: 'ROUTE', title: `Departed ${startNode.name}`, detail: 'Scan [SPACE] · Land [E] · Jump Gate', color: '#2dd4bf' }],
      mods: { thrust: 1, turnMult: 1, fuelBurn: 1, scanRange: 0, scanSpeed: 1, slingshotMult: 1, dataMult: modeSpec.scoreMult, relicMult: 1, skimRate: 0, probeRadius: 0, drillSpeed: 1, roverSpeed: 0, batterySave: 0, hazardResist: 0, chainFloor: 1, jumpCostMult: 1, landingFuelBonus: 0, forecastSteps: 42, waveSlow: 0, jumpHeal: 0 },
      stats: { maxDepth: 1, sectorsCleared: 0, slingshots: 0, landings: 0, coresDrilled: 0, shortcutsUnlocked: 0, fuelGained: 0, bestChain: 1, probesFired: 0, tightJumps: 0 },
      pushLog(category, title, detail, color = '#2dd4bf') {
        this.fieldLog.unshift({ category, title, detail, color });
        if (this.fieldLog.length > 24) this.fieldLog.pop();
      },
    };

    this.rollRefitChoices();
    this.enterSector(startNode);
    this.screen = SCREEN_SPACE;
  },

  rollRefitChoices() {
    const rs = this.runState;
    const salt = (rs?.stats.sectorsCleared || 0) * 311 + (rs?.codex.length || 0) * 53 + (rs?.pendingRefits || 0) * 19;
    const rng = createRng((rs?.seed || 9) + (rs?.refits.length || 0) * 97 + salt);
    const owned = new Set((rs?.refits || []).map((r) => r.id));
    const pool = REFIT_CATALOG.filter((r) => !owned.has(r.id));
    this.refitChoices = rng.shuffle(pool.length >= 3 ? pool : REFIT_CATALOG).slice(0, 3);
  },

  enterSector(node) {
    node.visited = true;
    this.runState.galaxy.currentNodeId = node.id;
    this.runState.stats.maxDepth = Math.max(this.runState.stats.maxDepth, node.depth);
    const reachable = getReachableNodes(this.runState.galaxy);
    this.runState.galaxy.selectedNodeId = reachable[0]?.node.id || node.id;
    this.sectorWorld = createSectorWorld(node, this.runState, this.runState.seed);
    this.runState.atJumpGate = false;
  },

  openChart() {
    if (this.runState) this.runState.atJumpGate = Boolean(this.sectorWorld?.atJumpGate);
    this.rollRefitChoices();
    this.screen = SCREEN_CHART;
  },

  pickRefit(idx) {
    if (!this.runState || this.runState.pendingRefits <= 0) return;
    const card = this.refitChoices[idx];
    if (!card) return;
    this.runState.pendingRefits -= 1;
    card.apply(this.runState);
    this.runState.refits.push(card);
    this.runState.pushLog('REFIT', `${card.name} installed`, card.badge, '#ffd166');
    audio.playDiscoveryChime('RARE');
    this.rollRefitChoices();
  },

  jumpToSelectedSector() {
    const rs = this.runState;
    const g = rs.galaxy;
    const reachable = getReachableNodes(g);
    const match = reachable.find((r) => r.node.id === g.selectedNodeId);
    if (!match) {
      if (this.sectorWorld?.atJumpGate || (this.sectorWorld?.objectives.scannedCount || 0) >= 1) {
        rs.won = true;
        rs.data += 850;
        this.screen = SCREEN_DEBRIEF;
        audio.playDiscoveryChime('MYTHIC');
      } else {
        rs.pushLog('ROUTE', 'Survey Crown Singularity', 'Scan 1 site or reach Crown Gate to finish', '#ffd166');
        this.screen = SCREEN_SPACE;
      }
      return;
    }

    const gateAssist = Boolean(this.sectorWorld?.atJumpGate);
    const cost = Math.max(3, Math.round(match.edge.fuelCost * rs.mods.jumpCostMult * (gateAssist ? 0.7 : 1)));
    if (rs.fuel < cost) return;
    rs.fuel -= cost;
    if (gateAssist) rs.data += 80;
    if (rs.fuel < 18) rs.stats.tightJumps += 1;
    rs.stats.sectorsCleared += 1;
    rs.hull = Math.min(rs.hullMax, rs.hull + rs.mods.jumpHeal);
    rs.chain = Math.max(rs.mods.chainFloor, rs.chain);
    if (match.node.depth % 2 === 1) rs.pendingRefits += 1;

    if (match.node.depth >= g.maxDepth) {
      rs.pushLog('ROUTE', `Arrived at ${match.node.name}`, 'Survey final Crown Singularity!', '#ffd166');
    } else {
      rs.pushLog('ROUTE', `Jumped to ${match.node.name}`, `-${cost} Fuel · Zone ${match.node.depth} (×${match.node.multiplier})`, '#2dd4bf');
    }

    this.enterSector(match.node);
    this.screen = SCREEN_SPACE;
    audio.playJumpWarp();
  },

  landOnPlanet(planet) {
    if (!planet || !planet.landable) return;
    this.surfaceWorld = createSurfaceWorld(planet, this.runState, this.runState.seed);
    this.screen = SCREEN_SURFACE;
    audio.playJumpWarp();
  },

  completeCrownOrCheckFailure() {
    const rs = this.runState;
    if (!rs) return;
    if (rs.hull <= 0) {
      rs.won = false;
      rs.endReason = 'HULL BREACHED';
      this.screen = SCREEN_DEBRIEF;
      audio.setThrust(0);
    } else if (rs.fuel <= 0 && Math.hypot(this.sectorWorld.ship.vx, this.sectorWorld.ship.vy) < 8 && !this.sectorWorld.atJumpGate) {
      rs.won = false;
      rs.endReason = 'FUEL DEPLETED';
      this.screen = SCREEN_DEBRIEF;
      audio.setThrust(0);
    } else if (
      rs.galaxy.currentNodeId === `D${rs.galaxy.maxDepth}_L0` &&
      this.sectorWorld.atJumpGate &&
      this.sectorWorld.objectives.scannedCount >= 1
    ) {
      rs.won = true;
      rs.data += 900;
      this.screen = SCREEN_DEBRIEF;
      audio.setThrust(0);
      audio.playDiscoveryChime('MYTHIC');
    }
  },
};

function update(dt) {
  game.elapsed += dt;
  if (game.runState) game.runState.elapsed += dt;

  if (game.screen === SCREEN_TITLE) {
    if (input.consumePress('Enter')) {
      audio.playUiClick();
      game.startExpedition();
    }
    return;
  }

  if (game.screen === SCREEN_SPACE && game.sectorWorld) {
    if (input.consumePress('Space') || (input.consumeClick() && input.mouse.x < 964 && input.mouse.y > 66 && input.mouse.y < 734)) {
      triggerSpectroScan(game.sectorWorld, game.runState, audio);
    }
    if (input.consumePress('KeyR')) {
      const aimAngle = input.mouse.x < 964
        ? Math.atan2(input.mouse.y - 66 + game.sectorWorld.camera.y - game.sectorWorld.ship.y, input.mouse.x + game.sectorWorld.camera.x - game.sectorWorld.ship.x)
        : null;
      launchReconProbe(game.sectorWorld, game.runState, audio, aimAngle);
    }
    if (input.consumePress('KeyE') && game.sectorWorld.nearbyLandingBody) {
      game.landOnPlanet(game.sectorWorld.nearbyLandingBody);
      return;
    }
    if (input.consumePress('Tab')) {
      audio.playUiClick();
      game.openChart();
      return;
    }
    if (input.consumePress('KeyM')) audio.toggleMute();

    stepSectorWorld(game.sectorWorld, game.runState, input, dt, audio);
    game.runState.atJumpGate = game.sectorWorld.atJumpGate;
    stepScanner(game.sectorWorld, game.runState, dt, audio);
    game.completeCrownOrCheckFailure();
    return;
  }

  if (game.screen === SCREEN_SURFACE && game.surfaceWorld) {
    if (input.consumePress('Space')) triggerSeismicPulse(game.surfaceWorld, audio);
    if (input.consumePress('KeyE') && game.surfaceWorld.atLander) {
      extractToOrbit(game.surfaceWorld, game.runState, game.sectorWorld, audio);
      game.screen = SCREEN_SPACE;
      return;
    }
    if (input.consumePress('KeyM')) audio.toggleMute();

    stepSurfaceWorld(game.surfaceWorld, game.runState, input, dt, audio, game.sectorWorld);
    if (game.surfaceWorld.stormTimer <= 0) {
      extractToOrbit(game.surfaceWorld, game.runState, game.sectorWorld, audio);
      game.runState.hull = Math.max(0, game.runState.hull - 12);
      game.screen = SCREEN_SPACE;
    }
    return;
  }

  if (game.screen === SCREEN_CHART) {
    if (input.consumePress('Tab') || input.consumePress('Escape')) {
      audio.playUiClick();
      game.screen = SCREEN_SPACE;
      return;
    }
    if (input.consumePress('Digit1')) game.pickRefit(0);
    if (input.consumePress('Digit2')) game.pickRefit(1);
    if (input.consumePress('Digit3')) game.pickRefit(2);
    if (input.consumePress('Enter')) game.jumpToSelectedSector();
    return;
  }

  if (game.screen === SCREEN_DEBRIEF) {
    if (input.consumePress('Enter')) {
      audio.playUiClick();
      game.startExpedition();
    }
  }
}

function render() {
  input.clearHitRegions();
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);

  if (game.screen === SCREEN_TITLE) {
    renderTitleScreen(ctx, game, input, {
      onSelectHull: (idx) => { game.hullIdx = idx; audio.playUiClick(); },
      onSelectMode: (idx) => { game.modeIdx = idx; audio.playUiClick(); },
      onLaunch: () => { audio.playUiClick(); game.startExpedition(); },
    });
    return;
  }
  if (game.screen === SCREEN_SPACE && game.sectorWorld) {
    renderSpaceViewport(ctx, game.sectorWorld, game.runState);
    renderHud(ctx, game.screen, game.runState, game.sectorWorld, null, input, {
      onScan: () => triggerSpectroScan(game.sectorWorld, game.runState, audio),
      onProbe: () => launchReconProbe(game.sectorWorld, game.runState, audio),
      onLand: () => game.landOnPlanet(game.sectorWorld.nearbyLandingBody),
      onChart: () => game.openChart(),
      onToggleAudio: () => audio.toggleMute(),
      muted: audio.isMuted(),
    });
    return;
  }
  if (game.screen === SCREEN_SURFACE && game.surfaceWorld) {
    renderSurfaceViewport(ctx, game.surfaceWorld, game.runState, game.elapsed);
    renderHud(ctx, game.screen, game.runState, game.sectorWorld, game.surfaceWorld, input, {
      onPulse: () => triggerSeismicPulse(game.surfaceWorld, audio),
      onExtract: () => { if (game.surfaceWorld.atLander) { extractToOrbit(game.surfaceWorld, game.runState, game.sectorWorld, audio); game.screen = SCREEN_SPACE; } },
      onToggleAudio: () => audio.toggleMute(),
      muted: audio.isMuted(),
    });
    return;
  }
  if (game.screen === SCREEN_CHART && game.runState) {
    renderChartScreen(ctx, game.runState, game.refitChoices, input, {
      onSelectNode: (id) => { game.runState.galaxy.selectedNodeId = id; audio.playUiClick(); },
      onPickRefit: (idx) => game.pickRefit(idx),
      onCloseChart: () => { audio.playUiClick(); game.screen = SCREEN_SPACE; },
      onJumpSelected: () => game.jumpToSelectedSector(),
    });
    return;
  }
  if (game.screen === SCREEN_DEBRIEF && game.runState) {
    renderDebriefScreen(ctx, game.runState, input, {
      onNewRun: () => { audio.playUiClick(); game.startExpedition(); },
      onTitle: () => { audio.playUiClick(); game.screen = SCREEN_TITLE; },
    });
  }
}

// Expose read-only debug telemetry for automated smoke tests.
window.__PERIHELION_DEBUG = () => ({
  screen: game.screen,
  fuel: game.runState ? Math.round(game.runState.fuel) : null,
  hull: game.runState ? Math.round(game.runState.hull) : null,
  data: game.runState ? game.runState.data : 0,
  shipX: game.sectorWorld ? Math.round(game.sectorWorld.ship.x) : null,
  shipY: game.sectorWorld ? Math.round(game.sectorWorld.ship.y) : null,
  roverX: game.surfaceWorld ? Math.round(game.surfaceWorld.rover.x) : null,
  logCount: game.runState ? game.runState.fieldLog.length : 0,
  codexCount: game.runState ? game.runState.codex.length : 0,
});

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot'); const shotSeed = Number(params.get('seed') || 9);
if (shotName) {
  stageShot(shotName, shotSeed, game); render(); window.__SHOT_READY = true;
} else {
  let lastTime = performance.now(); let acc = 0;
  const frame = (now) => {
    const delta = Math.min(0.1, (now - lastTime) / 1000); lastTime = now; acc += delta;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    render(); input.endFrame(); requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
