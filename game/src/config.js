// Fallsky Quarry's tuning table. Lengths are in tiles, times in seconds. The world, the runner,
// the renderer and the HUD all read their numbers from this one file.

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** Internal drawing resolution; the canvas is scaled into the window. */
export const VIEW = { width: 1280, height: 720 };
/** Pixels per tile. */
export const TILE = 24;

/**
 * The two-tier world: an upside-down sky island high up (rows 6–16) and a warm ground crust whose
 * surface sits near row 44 and whose bedrock floor is row 70. The margin is open sky on both sides.
 */
export const WORLD = { width: 96, height: 72, surface: 44, skyTop: 6, skyBottom: 15, margin: 4 };

/** Six buried ember gems in the crust, four rare aether gems in the island's underside. */
export const GEMS_DEEP = 6;
export const GEMS_SKY = 4;
export const GEMS_TOTAL = GEMS_DEEP + GEMS_SKY;

/** A run has three lives and a short shield after a respawn. */
export const LIVES = 3;
export const INVULN = 1.5;

/** Gravity flips are a resource: carry three, one returns every 6 s, and a press has a short lock. */
export const FLIP = { charges: 3, max: 3, regen: 6, cooldown: 0.35 };

/** Loose blocks fall one tile toward gravity this often. */
export const FALL_EVERY = 0.14;

export const AIR = 0;
export const TURF = 1;
export const LOAM = 2;
export const BASALT = 3;
export const GRIT = 4;
export const EMBER = 5;
export const AETHER = 6;
export const MAGMA = 7;
export const BEDROCK = 8;
export const LADDER = 9;
export const GATE = 10;
export const RIME = 11;
export const SKYSTONE = 12;
export const GLOWMOSS = 13;

/**
 * One entry per block kind: display name, colours, solidity, whether it falls when unsupported,
 * whether it burns, whether it can be climbed, and how strongly it glows.
 */
export const BLOCKS = [
  { name: 'Air', color: null, shade: null, solid: false, loose: false, hazard: false, climb: false, glow: 0 },
  { name: 'Turf', color: '#8f6b3d', shade: '#6f4f2c', solid: true, loose: false, hazard: false, climb: false, glow: 0 },
  { name: 'Loam', color: '#7d5a38', shade: '#5e4128', solid: true, loose: false, hazard: false, climb: false, glow: 0 },
  { name: 'Basalt', color: '#5d6272', shade: '#464a58', solid: true, loose: false, hazard: false, climb: false, glow: 0 },
  { name: 'Grit', color: '#c8a86a', shade: '#a8894f', solid: true, loose: true, hazard: false, climb: false, glow: 0 },
  { name: 'Ember gem', color: '#ff9a3c', shade: '#c05c18', solid: true, loose: false, hazard: false, climb: false, glow: 1 },
  { name: 'Aether gem', color: '#74e8ff', shade: '#2b9dbe', solid: true, loose: false, hazard: false, climb: false, glow: 1.6 },
  { name: 'Magma', color: '#e8541f', shade: '#9c2f0e', solid: false, loose: false, hazard: true, climb: false, glow: 1.2 },
  { name: 'Bedrock', color: '#23252d', shade: '#15161c', solid: true, loose: false, hazard: false, climb: false, glow: 0 },
  { name: 'Ladder', color: '#c99a58', shade: '#8a6432', solid: false, loose: false, hazard: false, climb: true, glow: 0 },
  { name: 'Flip gate', color: '#a98bff', shade: '#6a4fd4', solid: false, loose: false, hazard: false, climb: false, glow: 1.8 },
  { name: 'Rime', color: '#9a94c4', shade: '#6d6a97', solid: true, loose: false, hazard: false, climb: false, glow: 0 },
  { name: 'Skystone', color: '#5d6288', shade: '#444866', solid: true, loose: false, hazard: false, climb: false, glow: 0 },
  { name: 'Glowmoss', color: '#79bdab', shade: '#4d8579', solid: true, loose: false, hazard: false, climb: false, glow: 0.5 },
];

/** Buildable blocks in hotbar order, and how many of each a run starts with. */
export const HOTBAR = [LOAM, BASALT, GRIT, LADDER];
export const START_CARRIED = { [LOAM]: 14, [BASALT]: 10, [GRIT]: 6, [LADDER]: 12 };

/** The runner's box and movement numbers. */
export const PLAYER = { width: 0.72, height: 1.66, speed: 6.4, jump: 11.4, gravity: 30, maxFall: 27, reach: 5, climb: 4.6 };

/** Shared palette for the night sky, HUD panels and accents. */
export const THEME = {
  skyTop: '#0b1030',
  skyMid: '#203a63',
  skyLow: '#5d6a8f',
  warm: '#2a1d24',
  void: '#07080f',
  accent: '#74e8ff',
  gold: '#ffb457',
  danger: '#ff5f57',
  ink: '#0a0c14',
  hud: 'rgba(9, 13, 26, 0.72)',
  line: 'rgba(116, 232, 255, 0.45)',
};

export const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
export const BEST_KEY = 'fallsky-quarry-best';
