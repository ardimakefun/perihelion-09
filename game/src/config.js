// Shared layout geometry, palette constants, physics tunings, hulls, and modes for PERIHELION 09.

export const CANVAS = { width: 1280, height: 800 };

export const HUD_LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 66 },
  viewport: { x: 0, y: 66, w: 964, h: 668 },
  logPanel: { x: 964, y: 74, w: 304, h: 650 },
  minimap: { x: 14, y: 554, w: 170, h: 170 },
  bottomBar: { x: 0, y: 734, w: 1280, h: 66 },
  toast: { x: 230, y: 78, w: 500, h: 68 },
};

export const PALETTE = {
  spaceDeep: '#0e1529',
  spaceShadow: '#080c19',
  slateGlass: 'rgba(15, 22, 39, 0.92)',
  slateCard: 'rgba(22, 31, 54, 0.94)',
  brass: '#e4a853',
  brassDark: '#9a6828',
  gold: '#ffd166',
  amber: '#eb8634',
  coral: '#ef5b5b',
  teal: '#2dd4bf',
  emerald: '#4ade80',
  violet: '#a78bfa',
  cream: '#fdf6e3',
  slateText: '#9fb0cc',
  gridLine: 'rgba(228, 168, 83, 0.14)',
};

export const STEP = 1 / 60;

export const SCREEN_TITLE = 'title';
export const SCREEN_SPACE = 'space';
export const SCREEN_SURFACE = 'surface';
export const SCREEN_CHART = 'chart';
export const SCREEN_DEBRIEF = 'debrief';

export const SHIP_PHYSICS = {
  turnRate: 3.15,
  thrustAccel: 340,
  boostAccel: 590,
  brakeDrag: 3.2,
  linearDrag: 0.42,
  maxSpeed: 390,
  boostMaxSpeed: 540,
  gravityG: 39000,
  slingshotBoost: 115,
  fuelBurnThrust: 1.55,
  fuelBurnBoost: 3.7,
};

export const ROVER_PHYSICS = {
  accel: 490,
  boostAccel: 760,
  turnRate: 3.8,
  drag: 4.4,
  maxSpeed: 215,
  boostMaxSpeed: 315,
  drillRange: 118,
  drillRate: 0.44,
  batteryDrainMove: 1.1,
  batteryDrainDrill: 3.1,
};

export const SHIP_HULLS = [
  {
    id: 'astrolabe',
    name: 'ASTROLABE IX',
    tagline: 'Balanced Brass Survey Clipper',
    fuelMax: 100,
    hullMax: 100,
    scanRange: 470,
    thrustMult: 1.0,
    cargoMax: 5,
    primaryColor: '#f3e7c9',
    trimColor: '#e4a853',
    accentColor: '#2dd4bf',
  },
  {
    id: 'cinder',
    name: 'CINDER BARGE',
    tagline: 'Heavy Fuel Tanker & Drill Rig',
    fuelMax: 130,
    hullMax: 120,
    scanRange: 430,
    thrustMult: 0.9,
    cargoMax: 7,
    primaryColor: '#e9cfa4',
    trimColor: '#eb8634',
    accentColor: '#ffd166',
  },
  {
    id: 'lancer',
    name: 'LANCER SKIFF',
    tagline: 'High-Velocity Long-Range Scout',
    fuelMax: 90,
    hullMax: 85,
    scanRange: 560,
    thrustMult: 1.18,
    cargoMax: 4,
    primaryColor: '#e5f1f8',
    trimColor: '#2dd4bf',
    accentColor: '#ffd166',
  },
];

export const GAME_MODES = [
  {
    id: 'expedition',
    name: 'EXPEDITION',
    subtitle: '7-Sector Crown Run · Standard Reserve',
    fuelBonus: 0,
    waveSpeedMult: 1.0,
    scoreMult: 1.0,
    maxZones: 7,
  },
  {
    id: 'iron_hull',
    name: 'IRON HULL',
    subtitle: 'Scarce Fuel · Faster Solar Wave · +35% Data',
    fuelBonus: -18,
    waveSpeedMult: 1.24,
    scoreMult: 1.35,
    maxZones: 7,
  },
  {
    id: 'endless_rim',
    name: 'DEEP RIM',
    subtitle: 'Extended Chart · Rich Relics · Endless Scaling',
    fuelBonus: 12,
    waveSpeedMult: 1.1,
    scoreMult: 1.15,
    maxZones: 9,
  },
];
