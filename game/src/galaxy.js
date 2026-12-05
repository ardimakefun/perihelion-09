// 7-zone branching star chart generator, route fuel/time costs, and hidden slipstream shortcuts.

import { BIOME_TYPES, SECTOR_ZONES, SYSTEM_NAME_PREFIXES, SYSTEM_NAME_SUFFIXES } from './catalog.js';
import { createRng } from './rng.js';

const LANDABLE_BIOMES = ['CANYON_WORLD', 'CRYO_MOON', 'VOLCANIC_CALDERA', 'SPORE_ARCHIPELAGO'];

export function createGalaxy(seed, mode) {
  const rng = createRng(seed ^ 0x9e3779b9);
  const maxDepth = mode.maxZones || 7;
  const nodes = [];
  const edges = [];
  const depthColumns = [];
  const prefixPool = rng.shuffle(SYSTEM_NAME_PREFIXES);
  let nameIdx = 0;
  const pickName = () => {
    const prefix = prefixPool[nameIdx % prefixPool.length];
    nameIdx += 1;
    return `${prefix} ${rng.pick(SYSTEM_NAME_SUFFIXES)}`.toUpperCase();
  };

  for (let depth = 1; depth <= maxDepth; depth += 1) {
    const zone = SECTOR_ZONES[Math.min(depth - 1, SECTOR_ZONES.length - 1)];
    const count = depth === 1 || depth === maxDepth ? 1 : depth === 2 || depth === maxDepth - 1 ? 2 : 3;
    const col = [];
    for (let lane = 0; lane < count; lane += 1) {
      const yFrac = count === 1 ? 0.5 : (lane + 0.5) / count;
      const primaryBiome = depth === maxDepth ? 'VOLCANIC_CALDERA' : rng.pick(LANDABLE_BIOMES);
      col.push({
        id: `D${depth}_L${lane}`, depth, lane, xNorm: (depth - 1) / (maxDepth - 1),
        yNorm: yFrac + (count > 1 ? rng.range(-0.04, 0.04) : 0), name: depth === maxDepth ? 'CROWN SINGULARITY' : pickName(),
        zoneName: zone.name, multiplier: Number((zone.multiplier + (depth > 7 ? (depth - 7) * 0.6 : 0)).toFixed(1)),
        nebulaA: zone.nebulaA, nebulaB: zone.nebulaB, hazard: zone.hazard, waveSpeed: zone.waveSpeed * mode.waveSpeedMult,
        primaryBiome, biomeLabel: BIOME_TYPES[primaryBiome].label, seed: (seed * 131 + depth * 977 + lane * 313) >>> 0,
        visited: depth === 1, cleared: false,
      });
      nodes.push(col[col.length - 1]);
    }
    depthColumns.push(col);
  }

  for (let d = 0; d < depthColumns.length - 1; d += 1) {
    const currCol = depthColumns[d]; const nextCol = depthColumns[d + 1];
    for (let i = 0; i < currCol.length; i += 1) {
      const from = currCol[i]; const targets = new Set();
      const nearestIdx = Math.min(nextCol.length - 1, Math.round((i / Math.max(1, currCol.length - 1)) * (nextCol.length - 1)));
      targets.add(nextCol[nearestIdx]);
      if (nextCol.length > 1) {
        const altIdx = (nearestIdx + 1) % nextCol.length;
        if (currCol.length === 1 || rng.chance(0.7)) targets.add(nextCol[altIdx]);
      }
      for (const to of targets) {
        const risk = Math.abs(to.lane - from.lane) + (to.depth >= 5 ? 1 : 0);
        edges.push({ id: `${from.id}->${to.id}`, fromId: from.id, toId: to.id, fuelCost: 11 + to.depth * 2 + risk * 3, timeCost: 20 + to.depth * 4 + risk * 4, shortcut: false, unlocked: true });
      }
    }
    for (const to of nextCol) {
      if (!edges.some((e) => e.toId === to.id)) {
        const from = currCol[Math.min(currCol.length - 1, to.lane)];
        edges.push({ id: `${from.id}->${to.id}`, fromId: from.id, toId: to.id, fuelCost: 12 + to.depth * 2, timeCost: 22 + to.depth * 4, shortcut: false, unlocked: true });
      }
    }
  }

  if (depthColumns.length >= 6) {
    const s1From = depthColumns[1][0]; const s1To = depthColumns[3][Math.min(1, depthColumns[3].length - 1)];
    edges.push({ id: `${s1From.id}->${s1To.id}`, fromId: s1From.id, toId: s1To.id, fuelCost: 7, timeCost: 12, shortcut: true, unlocked: false });
    const s2From = depthColumns[3][0]; const s2To = depthColumns[5][0];
    edges.push({ id: `${s2From.id}->${s2To.id}`, fromId: s2From.id, toId: s2To.id, fuelCost: 8, timeCost: 14, shortcut: true, unlocked: false });
  }

  return {
    seed,
    nodes,
    edges,
    currentNodeId: depthColumns[0][0].id,
    selectedNodeId: depthColumns[1][0].id,
    maxDepth,
  };
}

export function getNodeById(galaxy, id) {
  return galaxy.nodes.find((n) => n.id === id) || null;
}

export function getOutgoingEdges(galaxy, nodeId) {
  return galaxy.edges.filter((e) => e.fromId === nodeId && e.unlocked);
}

export function getReachableNodes(galaxy) {
  const edges = getOutgoingEdges(galaxy, galaxy.currentNodeId);
  return edges
    .map((edge) => ({ edge, node: getNodeById(galaxy, edge.toId) }))
    .filter((item) => item.node !== null);
}

export function unlockSecretShortcut(galaxy) {
  const locked = galaxy.edges.find((e) => e.shortcut && !e.unlocked);
  if (!locked) return null;
  locked.unlocked = true;
  return locked;
}
