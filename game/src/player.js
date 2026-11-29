// The runner. A compact box that walks, jumps away from whatever surface is its floor, climbs
// ladders either way, and always accelerates toward the current gravity. Each step reports hazards
// and landings upward so the rules layer can react.

import { GATE, MAGMA, PLAYER } from './config.js';
import { boxBlocked, moveX, moveY } from './physics.js';

export function createPlayer(world) {
  const body = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    climbing: false,
    ladderLock: 0,
  };

  /** Stand on the ground tier at column x (not on the island far above it). */
  function spawn(x) {
    const top = world.state.surface[Math.max(0, Math.min(world.width - 1, x))] || world.topAt(x);
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = (top <= 0 ? 0 : top) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
  }

  /** Pose the runner so its head touches the underside of cell row `row`. */
  function hangUnder(x, row) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = row + 1 + 0.001;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
  }

  /** Jump the body to an exact spot, for staged frames. */
  function teleport(x, y) {
    body.x = x;
    body.y = y;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
  }

  /**
   * One physics step under `gravity` (+1 down, -1 up) with the given held controls. Returns what
   * the step touched: magma, leaving the world, and whether it landed.
   */
  function update(dt, gravity, controls) {
    const { width: bw, height: bh } = PLAYER;
    body.ladderLock = Math.max(0, body.ladderLock - dt);
    const wantsLadder = body.ladderLock <= 0 && world.climbsAt(body.x, body.y, bw, bh);
    body.climbing = wantsLadder;

    if (controls.move !== 0) body.facing = controls.move;
    body.vx = controls.move * PLAYER.speed;

    const jumped = controls.jump && body.onGround;
    if (jumped) body.vy = -gravity * PLAYER.jump;
    else if (controls.jump && wantsLadder) {
      body.vy = -gravity * PLAYER.jump * 0.85;
      body.ladderLock = 0.28;
    }

    if (wantsLadder && !jumped) {
      const climb = (controls.down ? 1 : 0) - (controls.up ? 1 : 0);
      body.vy = climb * PLAYER.climb;
    } else if (!jumped) {
      body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy + gravity * PLAYER.gravity * dt));
    }

    moveX(world, body, body.vx * dt, bw, bh);
    const hit = moveY(world, body, body.vy * dt, gravity, bw, bh);
    body.onGround = hit.grounded;

    // A loose block that fell onto the runner: nudge out of it against gravity.
    if (boxBlocked(world, body.x, body.y, bw, bh)) {
      for (let i = 0; i < 3 && boxBlocked(world, body.x, body.y, bw, bh); i += 1) body.y -= gravity * 0.5;
    }

    const x0 = Math.floor(body.x + 0.08);
    const x1 = Math.floor(body.x + bw - 0.08);
    const y0 = Math.floor(body.y + 0.05);
    const y1 = Math.floor(body.y + bh - 0.05);
    let magma = false;
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.get(cx, cy) === MAGMA) magma = true;
    }

    const out = body.y + bh < -1.2 || body.y > world.height + 1.2 || body.x + bw < -1.2 || body.x > world.width + 1.2;
    return { magma, out, grounded: body.onGround, landed: hit.grounded };
  }

  function center() {
    return { x: body.x + PLAYER.width / 2, y: body.y + PLAYER.height / 2 };
  }

  /** Whether a cell lies within mining reach of the runner's middle. */
  function reaches(cx, cy) {
    const c = center();
    return Math.hypot(cx + 0.5 - c.x, cy + 0.5 - c.y) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the runner's body (you cannot build inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** The first flip-gate cell the body touches, if any. */
  function gateAt() {
    const x0 = Math.floor(body.x);
    const x1 = Math.floor(body.x + PLAYER.width - 1e-4);
    const y0 = Math.floor(body.y);
    const y1 = Math.floor(body.y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.get(cx, cy) === GATE) return { x: cx, y: cy };
    }
    return null;
  }

  return { body, spawn, hangUnder, teleport, update, center, reaches, overlaps, gateAt };
}
