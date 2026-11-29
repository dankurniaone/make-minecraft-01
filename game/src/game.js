// The run's rules. Owns the world and the runner, the flip-charge economy, the gem counters of both
// tiers, lives and respawns, the clock and the score. One step settles loose blocks, advances the
// runner, applies a queued flip, and handles whatever the pointer asked to mine or build.

import {
  AIR,
  AETHER,
  BASALT,
  BEDROCK,
  BLOCKS,
  EMBER,
  FALL_EVERY,
  FLIP,
  GEMS_DEEP,
  GEMS_SKY,
  HOTBAR,
  INVULN,
  LADDER,
  LIVES,
  MAGMA,
  PLAYER,
  START_CARRIED,
  TILE,
  VIEW,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const camera = { x: 0, y: 0, shake: 0 };
  const particles = [];
  const events = [];

  const run = {
    mode: MODE_TITLE,
    time: 0,
    score: 0,
    lives: LIVES,
    gravity: 1,
    charges: FLIP.charges,
    chargeClock: 0,
    cooldown: 0,
    invuln: 0,
    gemsDeep: 0,
    gemsSky: 0,
    dug: 0,
    placed: 0,
    slot: 0,
    carried: { ...START_CARRIED },
    message: '',
    messageTimer: 0,
    flash: 0,
    respawn: { x: 0, y: 0, gravity: 1 },
    anchorClock: 0,
    finalScore: 0,
    cause: '',
  };

  const emit = (type) => events.push(type);

  function toast(text, seconds = 2.6) {
    run.message = text;
    run.messageTimer = seconds;
  }

  function addParticles(x, y, color, count, speed = 3, gravity = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const vel = speed * (0.35 + Math.random() * 0.9);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * vel,
        vy: Math.sin(angle) * vel,
        life: 0.4 + Math.random() * 0.5,
        max: 0.9,
        size: 1.5 + Math.random() * 2.6,
        color,
        gravity,
      });
    }
  }

  function liveScore() {
    return run.gemsDeep * 120 + run.gemsSky * 300 + run.placed * 4 + run.dug;
  }

  function finalScore() {
    return liveScore() + run.lives * 200 + Math.max(0, 900 - Math.floor(run.time) * 6);
  }

  function follow(rate, bias) {
    const c = player.center();
    const look = bias ?? (run.gravity > 0 ? -2.2 : 2.2);
    const tx = (c.x + player.body.facing * 1.1) * TILE - VIEW.width / 2;
    const ty = (c.y + look) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    const maxX = world.width * TILE - VIEW.width;
    const maxY = world.height * TILE - VIEW.height;
    camera.x = Math.max(0, Math.min(maxX, camera.x));
    camera.y = Math.max(0, Math.min(maxY, camera.y));
  }

  function snapCamera(bias) {
    camera.x = 0;
    camera.y = 0;
    follow(1, bias);
  }

  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  /** Title pose: the runner stands on the island's underside so the twist is visible at once. */
  function poseTitle() {
    run.mode = MODE_TITLE;
    run.gravity = -1;
    run.charges = 2;
    const x = 72;
    const bottom = world.state.skyBottom[x] ?? WORLD_FALLBACK_SKY;
    player.hangUnder(x, bottom);
    player.body.vy = 0;
    player.body.onGround = true;
    snapCamera(4);
    camera.x = Math.max(0, camera.x - 150);
  }

  function reset(mode = MODE_PLAY) {
    world.generate();
    player.body.climbing = false;
    player.body.ladderLock = 0;
    player.spawn(Math.floor(world.width / 2));
    player.body.onGround = true;
    Object.assign(run, {
      mode,
      time: 0,
      score: 0,
      lives: LIVES,
      gravity: 1,
      charges: FLIP.charges,
      chargeClock: 0,
      cooldown: 0,
      invuln: 0,
      gemsDeep: 0,
      gemsSky: 0,
      dug: 0,
      placed: 0,
      slot: 0,
      carried: { ...START_CARRIED },
      message: 'F is your gravity flip — the sky island hides the rarer gems',
      messageTimer: 4.2,
      flash: 0,
      respawn: { x: player.body.x, y: player.body.y, gravity: 1 },
      anchorClock: 0,
      finalScore: 0,
      cause: '',
    });
    particles.length = 0;
    camera.shake = 0;
    if (mode === MODE_TITLE) poseTitle();
    else snapCamera();
  }

  /** Turn gravity over, spending a flip charge unless a gate supplies the flip for free. */
  function flip(free = false) {
    if (run.mode !== MODE_PLAY || run.cooldown > 0) return false;
    if (!free) {
      if (run.charges < 1) {
        toast('No flip charge — wait for one to return, or find a gate', 2);
        emit('empty');
        return false;
      }
      run.charges -= 1;
      run.chargeClock = 0;
    }
    run.gravity *= -1;
    run.cooldown = FLIP.cooldown;
    player.body.onGround = false;
    player.body.vy = run.gravity * 3.4;
    player.body.ladderLock = 0.25;
    camera.shake = 0.55;
    run.flash = 0.45;
    const c = player.center();
    addParticles(c.x, c.y, run.gravity > 0 ? '#ffd08a' : '#8ef0ff', 22, 5, 0);
    toast(run.gravity > 0 ? 'Gravity down — the quarry is your floor' : 'Gravity up — the sky island is your floor', 2.2);
    emit('flip');
    return true;
  }

  function hurt(reason) {
    if (run.mode !== MODE_PLAY || run.invuln > 0) return;
    run.lives -= 1;
    camera.shake = 1;
    run.flash = 0.7;
    emit('hurt');
    if (run.lives <= 0) {
      run.mode = MODE_LOST;
      run.cause = reason;
      run.finalScore = finalScore();
      emit('lost');
      return;
    }
    const spot = run.respawn;
    run.gravity = spot.gravity;
    player.teleport(spot.x, spot.y);
    player.body.onGround = true;
    run.invuln = INVULN;
    run.cooldown = 0;
    toast(`${reason} — ${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left`, 3);
    addParticles(spot.x + PLAYER.width / 2, spot.y + PLAYER.height / 2, '#ff8a7a', 16, 4, -spot.gravity);
    emit('respawn');
  }

  function collectGem(gem) {
    if (!gem || gem.taken) return;
    gem.taken = true;
    if (gem.kind === 'deep') run.gemsDeep += 1;
    else run.gemsSky += 1;
    run.carried[LADDER] += 2;
    run.carried[BASALT] += 2;
    const name = gem.kind === 'deep' ? 'Ember gem' : 'Aether gem';
    toast(`${name} — ${run.gemsDeep}/${GEMS_DEEP} deep, ${run.gemsSky}/${GEMS_SKY} sky`, 2.4);
    addParticles(gem.x + 0.5, gem.y + 0.5, gem.kind === 'deep' ? '#ffb347' : '#74e8ff', 26, 4.5, 0);
    emit('gem');
    if (run.gemsDeep >= GEMS_DEEP && run.gemsSky >= GEMS_SKY) win();
  }

  function win() {
    if (run.mode !== MODE_PLAY) return;
    run.mode = MODE_WON;
    run.finalScore = finalScore();
    toast('Both tiers stripped clean', 5);
    const c = player.center();
    addParticles(c.x, c.y, '#ffe6a3', 40, 6, 0);
    emit('win');
  }

  function gemHere(cx, cy) {
    return world.state.gems.find((gem) => gem.x === cx && gem.y === cy && !gem.taken) ?? null;
  }

  function diggable(id) {
    return id !== AIR && id !== BEDROCK && id !== MAGMA && BLOCKS[id].solid;
  }

  function digAt(cx, cy) {
    if (run.mode !== MODE_PLAY || !player.reaches(cx, cy)) return false;
    const id = world.get(cx, cy);
    if (!diggable(id)) return false;
    const gem = id === EMBER || id === AETHER ? gemHere(cx, cy) : null;
    const dug = world.dig(cx, cy);
    if (dug === AIR) return false;
    run.dug += 1;
    if (id === EMBER || id === AETHER) world.set(cx, cy, AIR);
    const color = BLOCKS[id].color ?? '#c8a86a';
    addParticles(cx + 0.5, cy + 0.5, color, 9, 3, 1);
    emit('dig');
    if (gem) collectGem(gem);
    else if (dug in run.carried) run.carried[dug] += 1;
    else if (dug === LADDER) run.carried[LADDER] += 1;
    return true;
  }

  function placeAt(cx, cy) {
    if (run.mode !== MODE_PLAY) return false;
    const id = HOTBAR[run.slot];
    if (run.carried[id] <= 0 || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    addParticles(cx + 0.5, cy + 0.5, BLOCKS[id].color, 5, 1.8, 1);
    emit('place');
    return true;
  }

  /** One fixed step. `controls.flip` is a one-shot press for this step. */
  function step(dt, controls) {
    run.flash = Math.max(0, run.flash - dt * 2);
    camera.shake = Math.max(0, camera.shake - dt * 2.6);
    run.messageTimer = Math.max(0, run.messageTimer - dt);
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 9 * run.gravity * p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (run.mode !== MODE_PLAY) return;

    run.time += dt;
    run.cooldown = Math.max(0, run.cooldown - dt);
    run.invuln = Math.max(0, run.invuln - dt);
    run.chargeClock += dt;
    if (run.chargeClock >= FLIP.regen && run.charges < FLIP.max) {
      run.charges += 1;
      run.chargeClock = 0;
      emit('charge');
    }
    world.settle(dt, run.gravity, FALL_EVERY);

    if (controls.flip) flip(false);

    const res = player.update(dt, run.gravity, controls);
    if (res.landed) {
      emit('land');
      const c = player.center();
      addParticles(c.x, c.y + (run.gravity * PLAYER.height) / 2, '#cbb693', 4, 1.4, 1);
    }
    if ((res.magma || res.out) && run.invuln <= 0) hurt(res.out ? 'Fell off the world' : 'Burned in the magma');

    const gate = player.gateAt();
    if (gate) {
      const door = world.state.gates.find((g) => g.x === gate.x && (g.y === gate.y || g.y === gate.y + 1));
      if (door && !door.used && run.cooldown <= 0) {
        door.used = true;
        world.set(door.x, door.y, AIR);
        world.set(door.x, door.y - 1, AIR);
        flip(true);
        toast('Flip gate spent — gravity turns over', 2.2);
      }
    }

    if (res.grounded && !res.magma && run.invuln <= 0) {
      run.anchorClock += dt;
      if (run.anchorClock > 0.18) {
        run.anchorClock = 0;
        run.respawn = { x: player.body.x, y: player.body.y, gravity: run.gravity };
      }
    } else run.anchorClock = 0;

    if (controls.slot >= 0) run.slot = controls.slot;
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig) digAt(cell.x, cell.y);
    if (controls.place) placeAt(cell.x, cell.y);

    run.score = liveScore();
    follow(0.14);
  }

  reset(MODE_TITLE);

  return {
    world,
    player,
    run,
    camera,
    particles,
    reset,
    step,
    flip,
    follow,
    snapCamera,
    cellAt,
    digAt,
    placeAt,
    hurt,
    win,
    liveScore,
    finalScore,
    takeEvents() {
      const taken = events.slice();
      events.length = 0;
      return taken;
    },
    toast,
  };
}

/** Fallback underside row if a column somehow has no sky data. */
const WORLD_FALLBACK_SKY = 15;
