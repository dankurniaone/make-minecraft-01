// The world itself: a warm ground crust hanging over the void, and an upside-down sky island above it
// whose underside is a second walkable floor. Builds from a seed, reads and writes cells, digs and
// places, tracks the ten gems and two flip gates, and settles loose blocks toward gravity.

import {
  AETHER,
  AIR,
  BASALT,
  BEDROCK,
  BLOCKS,
  EMBER,
  GATE,
  GLOWMOSS,
  GRIT,
  GEMS_DEEP,
  GEMS_SKY,
  LADDER,
  LOAM,
  MAGMA,
  RIME,
  SKYSTONE,
  TURF,
  WORLD,
} from './config.js';

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    gems: [],
    gates: [],
    surface: new Int16Array(w),
    skyTop: new Int16Array(w),
    skyBottom: new Int16Array(w),
    fellClock: 0,
    lastFall: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const climbable = (x, y) => BLOCKS[get(x, y)].climb;

  /** A gentle two-sine ridge over the columns, offset by the world seed. */
  function ridge(amplitude, frequency) {
    const p1 = random() * Math.PI * 2;
    const p2 = random() * Math.PI * 2;
    const out = new Float32Array(w);
    for (let x = 0; x < w; x += 1) {
      out[x] = amplitude * (0.62 * Math.sin(x * frequency + p1) + 0.38 * Math.sin(x * frequency * 2.3 + p2));
    }
    return out;
  }

  /** Paint an ellipse of block `id`, optionally only over cells whose id is in `only`. */
  function blob(cx, cy, rx, ry, id, only) {
    for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy += 1) {
      for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx += 1) {
        const nx = Math.round(cx + dx);
        const ny = Math.round(cy + dy);
        if (!inside(nx, ny)) continue;
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
        if (only && !only.includes(get(nx, ny))) continue;
        set(nx, ny, id);
      }
    }
  }

  /** The first solid row from the top of a column, or -1 for open sky. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return -1;
  }

  function generate() {
    cells.fill(AIR);
    state.gems.length = 0;
    state.gates.length = 0;
    state.fellClock = 0;

    // ---- ground crust: surface near row 44, bedrock floor at row 70 ----
    const groundWave = ridge(2.2, 0.095);
    const underWave = ridge(1.7, 0.17);
    const left = WORLD.margin;
    const right = w - WORLD.margin - 1;
    const bedrockRow = 70;
    for (let x = 0; x < w; x += 1) {
      const inGround = x >= left && x <= right;
      const edge = Math.min(x - left, right - x);
      const taper = Math.max(0.24, Math.min(1, edge / 7));
      const surface = Math.round(WORLD.surface + (inGround ? groundWave[x] : 2.5));
      const bottom = Math.min(bedrockRow, Math.round(surface + (bedrockRow - surface) * taper + (inGround ? underWave[x] * taper : 0)));
      state.surface[x] = surface;
      if (!inGround) continue;
      for (let y = surface; y <= bottom; y += 1) {
        const depth = y - surface;
        let id = BASALT;
        if (depth === 0) id = TURF;
        else if (depth < 4) id = LOAM;
        if (y >= bedrockRow) id = BEDROCK;
        set(x, y, id);
      }
    }

    // ---- caves, grit pockets, and magma pools deep in the crust ----
    for (let cave = 0; cave < 6; cave += 1) {
      const cx = left + 8 + random() * (right - left - 16);
      const cy = WORLD.surface + 6 + random() * 5;
      blob(cx, cy, 2.4 + random() * 2, 1.2 + random() * 1.1, AIR, [BASALT, LOAM]);
    }
    for (let pocket = 0; pocket < 9; pocket += 1) {
      const cx = left + 4 + random() * (right - left - 8);
      const cy = WORLD.surface + 2 + random() * 11;
      blob(cx, cy, 1.5 + random() * 1.5, 1 + random() * 1.2, GRIT, [BASALT, LOAM]);
    }
    for (let pool = 0; pool < 4; pool += 1) {
      const cx = left + 12 + random() * (right - left - 24);
      const cy = 62 + random() * 4;
      blob(cx, cy, 2.8, 1.3, MAGMA, [BASALT]);
      blob(cx, cy - 1.8, 2.2, 0.8, AIR, [BASALT]);
    }

    // ---- six deep ember gems, spread across the crust and buried in rock ----
    for (let gem = 0; gem < GEMS_DEEP; gem += 1) {
      const span = (right - left - 16) / GEMS_DEEP;
      const x = Math.round(left + 8 + span * (gem + 0.5) + (random() - 0.5) * 5);
      let gy = Math.round(state.surface[x] + 7 + random() * 7);
      gy = Math.max(state.surface[x] + 4, Math.min(64, gy));
      for (let tries = 0; tries < 10 && gy < 67 && ![BASALT, LOAM, BEDROCK].includes(get(x, gy)); tries += 1) gy += 1;
      gy = Math.min(gy, 66);
      set(x, gy, EMBER);
      state.gems.push({ x, y: gy, kind: 'deep', taken: false });
    }

    // ---- the upside-down sky island: rows about 6–16 ----
    const skyWave = ridge(1.2, 0.13);
    const skyUnder = ridge(1.0, 0.22);
    const skyLeft = 12;
    const skyRight = w - 13;
    for (let x = 0; x < w; x += 1) {
      const inSky = x >= skyLeft && x <= skyRight;
      const edge = Math.min(x - skyLeft, skyRight - x);
      const taper = Math.max(0.3, Math.min(1, edge / 9));
      const top = Math.round(WORLD.skyTop + skyWave[x] - (1 - taper) * 1.8);
      const bottom = Math.round(WORLD.skyBottom + skyUnder[x] * taper - (1 - taper) * 4);
      state.skyTop[x] = top;
      state.skyBottom[x] = bottom;
      if (!inSky) continue;
      for (let y = top; y <= bottom; y += 1) {
        let id = SKYSTONE;
        if (y === top || y === top + 1) id = RIME;
        if (y === bottom || y === bottom - 1) id = GLOWMOSS;
        set(x, y, id);
      }
    }

    // ---- four rare aether gems inside the island's underside ----
    for (let gem = 0; gem < GEMS_SKY; gem += 1) {
      const span = (skyRight - skyLeft - 16) / GEMS_SKY;
      const x = Math.round(skyLeft + 8 + span * (gem + 0.5) + (random() - 0.5) * 4);
      const y = state.skyBottom[x] - 1 - Math.floor(random() * 2);
      set(x, y, AETHER);
      state.gems.push({ x, y, kind: 'sky', taken: false });
    }

    // ---- two flip gates sunk into the ground's skin ----
    for (const gateX of [left + 14, right - 16]) {
      const gx = Math.max(left + 2, Math.min(right - 2, gateX));
      const gy = state.surface[gx];
      set(gx, gy - 1, GATE);
      set(gx, gy - 2, GATE);
      state.gates.push({ x: gx, y: gy - 1, used: false });
    }
  }

  /** Remove a cell and return what dropped (turf gives loam); AIR means nothing was dug. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inside(x, y) || id === AIR || id === BEDROCK || id === MAGMA || id === GATE) return AIR;
    set(x, y, AIR);
    return id === TURF ? LOAM : id;
  }

  /** Put block `id` into an empty cell; false if the cell is not free. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /** Whether any cell of the given box holds a ladder. */
  function climbsAt(x, y, bw, bh) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + bw - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + bh - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (climbable(cx, cy)) return true;
    return false;
  }

  /**
   * Loose blocks drop one cell toward gravity when the cell in front of them is empty. Called
   * every frame but moves at most once per `fallEvery` seconds; returns how many fell.
   */
  function settle(dt, gravity, fallEvery) {
    state.fellClock += dt;
    if (state.fellClock < fallEvery) return 0;
    state.fellClock -= fallEvery;
    let fell = 0;
    const start = gravity > 0 ? h - 2 : 1;
    const end = gravity > 0 ? -1 : h;
    const step = gravity > 0 ? -1 : 1;
    for (let y = start; y !== end; y += step) {
      for (let x = 0; x < w; x += 1) {
        const id = get(x, y);
        if (!BLOCKS[id].loose) continue;
        const ny = y + gravity;
        if (get(x, ny) === AIR) {
          set(x, ny, id);
          set(x, y, AIR);
          fell += 1;
        }
      }
    }
    state.lastFall = fell;
    return fell;
  }

  generate();
  return {
    state,
    get,
    set,
    solid,
    climbsAt,
    dig,
    place,
    settle,
    topAt,
    generate,
    width: w,
    height: h,
  };
}
