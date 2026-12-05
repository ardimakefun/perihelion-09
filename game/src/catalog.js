// Original catalog of 7 sector zones, 6 biomes, 24 relics, 21 refits, and 16 medals.

export const SECTOR_ZONES = [
  [1, 'GILDED SHALLOWS', 1.0, 'rgba(228,168,83,0.22)', 'rgba(45,212,191,0.14)', 'SOLAR DRIFT', 18],
  [2, 'OCHRE SHOALS', 1.4, 'rgba(235,134,52,0.24)', 'rgba(167,139,250,0.16)', 'DUST SQUALL', 22],
  [3, 'CINDER DRIFT', 1.8, 'rgba(239,91,91,0.23)', 'rgba(255,209,102,0.16)', 'EMBER CORONA', 26],
  [4, 'SAPPHIRE RIFT', 2.2, 'rgba(45,212,191,0.23)', 'rgba(99,102,241,0.20)', 'ION SHEAR', 30],
  [5, 'WHISPERING HALO', 2.8, 'rgba(167,139,250,0.25)', 'rgba(235,134,52,0.18)', 'GRAV WELLS', 34],
  [6, 'ABYSSAL MERIDIAN', 3.4, 'rgba(244,114,182,0.22)', 'rgba(45,212,191,0.18)', 'PHASE FLARE', 38],
  [7, 'CROWN SINGULARITY', 4.0, 'rgba(255,209,102,0.28)', 'rgba(239,91,91,0.22)', 'PERIHELION SURGE', 42],
].map(([depth, name, multiplier, nebulaA, nebulaB, hazard, waveSpeed]) => ({
  depth, name, multiplier, nebulaA, nebulaB, hazard, waveSpeed,
}));

export const BIOME_TYPES = {
  AMBER_GIANT: { id: 'AMBER_GIANT', label: 'Gas Giant', landable: false, skimmable: true, baseData: 180, palette: ['#eb8634', '#ffd166', '#9a4f1b', '#fdf6e3'] },
  CANYON_WORLD: { id: 'CANYON_WORLD', label: 'Canyon World', landable: true, skimmable: false, baseData: 260, palette: ['#d96b38', '#f2a65a', '#6e2e1e', '#2dd4bf'], ground: ['#59261b', '#873d26', '#c26638', '#e49a58'] },
  CRYO_MOON: { id: 'CRYO_MOON', label: 'Cryo Moon', landable: true, skimmable: false, baseData: 280, palette: ['#38bdf8', '#99f6e4', '#1e3a5f', '#fdf6e3'], ground: ['#132742', '#1d3c63', '#2e648f', '#67b7d1'] },
  VOLCANIC_CALDERA: { id: 'VOLCANIC_CALDERA', label: 'Caldera Forge', landable: true, skimmable: false, baseData: 310, palette: ['#ef5b5b', '#fbbf24', '#3f1d2b', '#ffd166'], ground: ['#24131c', '#3d1e29', '#6b2824', '#d95334'] },
  SPORE_ARCHIPELAGO: { id: 'SPORE_ARCHIPELAGO', label: 'Spore Atoll', landable: true, skimmable: false, baseData: 295, palette: ['#2dd4bf', '#a3e635', '#134e4a', '#ffd166'], ground: ['#103333', '#194d48', '#297565', '#68b88a'] },
  DERELICT_RELAY: { id: 'DERELICT_RELAY', label: 'Derelict Relay', landable: false, skimmable: false, baseData: 240, palette: ['#e4a853', '#64748b', '#1e293b', '#2dd4bf'] },
};

export const RELIC_CATALOG = [
  ['helios_prism', 'HELIOS PRISM', 'MYTHIC', 480, 'UNLOCK_SHORTCUT', 'Unlocks Hidden Slipstream Route', 'prism'],
  ['astrolabe_shard', 'ASTROLABE SHARD', 'RARE', 320, 'UNLOCK_SHORTCUT', 'Charts Wormhole Shortcut', 'compass'],
  ['amber_core', 'AMBER CAPACITOR', 'RARE', 290, 'REFUEL_SURGE', '+28 Ship Fuel Restored', 'cell'],
  ['corona_lens', 'CORONA LENS', 'MYTHIC', 440, 'THERMAL_ADAPT', 'Slows Perihelion Wave 20%', 'lens'],
  ['chorus_tuning_fork', 'CHORUS FORK', 'COMMON', 190, 'BOOST_CHAIN', 'Survey Chain +2 Boost', 'fork'],
  ['obsidian_tablet', 'OBSIDIAN TABLET', 'RARE', 310, 'TRIGGER_REFIT', 'Grants Dry-Dock Refit Charge', 'tablet'],
  ['quasar_seed', 'QUASAR SEED', 'MYTHIC', 520, 'REVEAL_VAULT', 'Reveals Hidden Sector Vault', 'seed'],
  ['brass_gyro', 'MERIDIAN GYRO', 'COMMON', 210, 'REPAIR_HULL', '+20 Hull Integrity', 'gyro'],
  ['frost_pendulum', 'CRYO PENDULUM', 'RARE', 300, 'REFUEL_SURGE', '+24 Ship Fuel Restored', 'pendulum'],
  ['zephyr_vane', 'SOLAR WIND VANE', 'COMMON', 200, 'BOOST_CHAIN', 'Survey Chain +2 Boost', 'vane'],
  ['sunken_chronometer', 'SUNKEN CHRONOMETER', 'RARE', 330, 'THERMAL_ADAPT', '+18s Sector Wave Buffer', 'clock'],
  ['crown_sextant', 'CROWN SEXTANT', 'MYTHIC', 560, 'TRIGGER_REFIT', 'Unlocks Rare Dry-Dock Refit', 'sextant'],
  ['spore_amber', 'LIVING AMBER VIAL', 'COMMON', 215, 'REPAIR_HULL', '+22 Hull Integrity', 'vial'],
  ['magma_crucible', 'CALDERA CRUCIBLE', 'RARE', 340, 'REFUEL_SURGE', '+30 Ship Fuel Restored', 'crucible'],
  ['rift_astrolabe', 'RIFT ASTROLABE', 'MYTHIC', 510, 'UNLOCK_SHORTCUT', 'Opens Crown Slipstream', 'compass'],
  ['void_pearl', 'INDIGO PEARL', 'RARE', 350, 'REVEAL_VAULT', 'Reveals Bonus Relic Cache', 'pearl'],
  ['brass_bell', 'RELAY BELL', 'COMMON', 185, 'BOOST_CHAIN', 'Survey Chain +1 & +140 Data', 'bell'],
  ['starlight_fossil', 'STARLIGHT FOSSIL', 'COMMON', 205, 'REPAIR_HULL', '+18 Hull & +10 Fuel', 'fossil'],
  ['perihelion_seal', 'PERIHELION SEAL', 'MYTHIC', 600, 'BOOST_MULTIPLIER', '+0.4x Expedition Data Bonus', 'seal'],
  ['copper_orrery', 'COPPER ORRERY', 'RARE', 325, 'TRIGGER_REFIT', 'Grants Dry-Dock Refit Charge', 'orrery'],
  ['tide_beacon', 'TIDE BEACON', 'COMMON', 195, 'REFUEL_SURGE', '+18 Ship Fuel Restored', 'beacon'],
  ['emerald_matrix', 'EMERALD MATRIX', 'RARE', 345, 'BOOST_MULTIPLIER', '+0.25x Expedition Data Bonus', 'matrix'],
  ['singularity_ring', 'SINGULARITY RING', 'MYTHIC', 640, 'UNLOCK_SHORTCUT', 'Direct Route to Zone 7', 'ring'],
  ['archive_cyl', 'BRASS ARCHIVE CORE', 'COMMON', 220, 'REVEAL_VAULT', 'Tags All Sector Sites', 'cyl'],
].map(([id, name, rarity, data, effect, effectText, icon]) => ({ id, name, rarity, data, effect, effectText, icon }));

export const REFIT_CATALOG = [
  ['ion_nozzles', 'TWIN ION NOZZLES', 'RARE', 'PROPULSION', '+22% THRUST · -15% BURN', 'thruster', (s) => { s.mods.thrust += 0.22; s.mods.fuelBurn *= 0.85; }],
  ['broad_dish', 'BROAD SPECTRO DISH', 'COMMON', 'SENSORS', '+120px SCAN · +25% LOCK', 'dish', (s) => { s.mods.scanRange += 120; s.mods.scanSpeed += 0.25; }],
  ['slingshot_fins', 'SLINGSHOT TRIM FINS', 'RARE', 'ORBITAL', '+45% SLINGSHOT · +8 FUEL', 'fins', (s) => { s.mods.slingshotMult += 0.45; s.fuel = Math.min(s.fuelMax, s.fuel + 8); }],
  ['cryo_baffles', 'CRYO FUEL BAFFLES', 'COMMON', 'TANKS', '+25 MAX FUEL · +18 FUEL', 'tank', (s) => { s.fuelMax += 25; s.fuel = Math.min(s.fuelMax, s.fuel + 18); }],
  ['brass_plating', 'BRASS RIB PLATING', 'COMMON', 'ARMOR', '+25 MAX HULL · REPAIR +25', 'shield', (s) => { s.hullMax += 25; s.hull = Math.min(s.hullMax, s.hull + 25); }],
  ['probe_rack', 'AUTO-PROBE LAUNCHER', 'RARE', 'RECON', '+4 PROBES · WIDER REVEAL', 'probe', (s) => { s.probes += 4; s.mods.probeRadius += 140; }],
  ['core_borer', 'DIAMOND CORE BORER', 'COMMON', 'ROVER', '+45% DRILL · +2 CARGO', 'drill', (s) => { s.mods.drillSpeed += 0.45; s.cargoMax += 2; }],
  ['solar_sails', 'GILDED SOLAR SAILS', 'MYTHIC', 'PROPULSION', '-28% FUEL BURN · +15% SPEED', 'sail', (s) => { s.mods.fuelBurn *= 0.72; s.mods.thrust += 0.15; }],
  ['harmonic_array', 'HARMONIC DATA ARRAY', 'MYTHIC', 'SCIENCE', '+35% ALL DATA PAYOUT', 'array', (s) => { s.mods.dataMult += 0.35; }],
  ['skimmer_scoops', 'RAMJET SKIM SCOOPS', 'RARE', 'HARVEST', '+60% GAS & GEYSER FUEL', 'scoop', (s) => { s.mods.skimRate += 0.6; }],
  ['seismic_thumper', 'SEISMIC RESONATOR', 'COMMON', 'ROVER', '+35% ROVER SPEED & BATT', 'wheel', (s) => { s.mods.roverSpeed += 0.35; s.mods.batterySave += 0.25; }],
  ['wave_shield', 'CORONAL HEAT VEIL', 'RARE', 'SURVIVAL', '-45% WAVE & THERMAL DMG', 'veil', (s) => { s.mods.hazardResist += 0.45; }],
  ['chain_ledger', 'SURVEY CHAIN LEDGER', 'MYTHIC', 'SCIENCE', '+1 CHAIN FLOOR · +20% DATA', 'ledger', (s) => { s.mods.chainFloor += 1; s.mods.dataMult += 0.2; }],
  ['warp_condenser', 'SLIPSTREAM CONDENSER', 'RARE', 'NAVIGATION', '-30% JUMP FUEL COST', 'warp', (s) => { s.mods.jumpCostMult *= 0.7; }],
  ['telemetry_beam', 'MULTI-LOCK BEAMER', 'RARE', 'SENSORS', '+45% SCAN LOCK SPEED', 'beam', (s) => { s.mods.scanSpeed += 0.45; }],
  ['geyser_valve', 'GEYSER SIPHON VALVE', 'COMMON', 'HARVEST', '+12 FUEL ON EVERY LANDING', 'valve', (s) => { s.mods.landingFuelBonus += 12; }],
  ['grav_compass', 'GRAVITY COMPASS', 'COMMON', 'ORBITAL', '60-STEP DRIFT FORECAST', 'compass', (s) => { s.mods.forecastSteps = Math.max(s.mods.forecastSteps, 60); }],
  ['chrono_anchor', 'CHRONO ANCHOR', 'MYTHIC', 'SURVIVAL', 'SLOWS SOLAR WAVE 30%', 'clock', (s) => { s.mods.waveSlow += 0.3; }],
  ['relic_vault_key', 'VAULT RESONANCE KEY', 'MYTHIC', 'SCIENCE', '+50% RELIC VALUE · +200 DATA', 'key', (s) => { s.mods.relicMult += 0.5; s.data += 200; }],
  ['rcs_thrusters', 'MICRO-RCS GIMBALS', 'COMMON', 'PROPULSION', '+30% TURN & BRAKE RESPONSE', 'gimbal', (s) => { s.mods.turnMult += 0.3; }],
  ['hull_nanite', 'BRASS WELDING DRONES', 'RARE', 'ARMOR', '+12 HULL ON SECTOR JUMP', 'wrench', (s) => { s.mods.jumpHeal += 12; }],
].map(([id, name, tier, tag, badge, icon, apply]) => ({ id, name, tier, tag, badge, icon, apply }));

export const MEDAL_CATALOG = [
  ['crown_charted', 'CROWN CHARTED', 'Reached & surveyed Crown Singularity', (s) => s.won],
  ['slingshot_ace', 'SLINGSHOT ACE', 'Executed 3+ gravity slingshot maneuvers', (s) => s.stats.slingshots >= 3],
  ['core_excavator', 'CORE EXCAVATOR', 'Drilled 3+ surface crystal monoliths', (s) => s.stats.coresDrilled >= 3],
  ['relic_archivist', 'RELIC ARCHIVIST', 'Logged 5+ unique ancient relics', (s) => s.codex.filter((c) => c.kind === 'RELIC').length >= 5],
  ['wormhole_pilot', 'SLIPSTREAM PILOT', 'Unlocked a hidden relic wormhole lane', (s) => s.stats.shortcutsUnlocked >= 1],
  ['fuel_alchemist', 'FUEL ALCHEMIST', 'Skimmed or harvested 60+ bonus fuel', (s) => s.stats.fuelGained >= 60],
  ['chain_master', 'CHAIN CARTOGRAPHER', 'Built a x4+ continuous survey chain', (s) => s.stats.bestChain >= 4],
  ['deep_surveyor', 'DEEP SURVEYOR', 'Amassed 4,000+ total scientific data', (s) => s.data >= 4000],
  ['rover_pioneer', 'ROVER PIONEER', 'Completed 2+ planetary surface landings', (s) => s.stats.landings >= 2],
  ['probe_commander', 'RECON DIRECTOR', 'Launched 4+ orbital recon probes', (s) => s.stats.probesFired >= 4],
  ['zero_reserve', 'VAPOR TRAIL', 'Jumped sectors with under 18 fuel left', (s) => s.stats.tightJumps >= 1],
  ['refit_engineer', 'MASTER OUTFITTER', 'Installed 4+ dry-dock ship refits', (s) => s.refits.length >= 4],
  ['unscathed_hull', 'PRISTINE BRASS', 'Finished expedition with 80+ hull', (s) => s.won && s.hull >= 80],
  ['iron_veteran', 'IRON HULL', 'Completed run on Iron Hull difficulty', (s) => s.won && s.modeId === 'iron_hull'],
  ['mythic_hunter', 'MYTHIC CURATOR', 'Secured 2+ Mythic-tier relics', (s) => s.codex.filter((c) => c.rarity === 'MYTHIC').length >= 2],
  ['horizon_runner', 'WAVE RUNNER', 'Escaped 5+ sectors ahead of solar wave', (s) => s.stats.sectorsCleared >= 5],
].map(([id, name, desc, check]) => ({ id, name, desc, check }));

export const SYSTEM_NAME_PREFIXES = [
  'Vesper', 'Kestrel', 'Ochre', 'Aurelia', 'Halcyon', 'Sable',
  'Cinnabar', 'Tethys', 'Solis', 'Cygnus', 'Beryl', 'Meridian',
  'Pyre', 'Nautilus', 'Eridani', 'Caldera', 'Icarus', 'Orpheus',
];

export const SYSTEM_NAME_SUFFIXES = ['Prime', 'II', 'IV', 'Reach', 'Drift', 'Atoll', 'Crown', 'Spire', 'Vale'];
