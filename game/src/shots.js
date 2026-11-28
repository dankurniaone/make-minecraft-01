// The scenes behind ?shot=start|play|flip|end. Each one rebuilds the seeded world and poses the
// real game state (blocks, runner, HUD, camera), then runs a few genuine steps so the frame is an
// honest render. shots.json maps screenshot files to these names.

import { AIR, BASALT, GEMS_SKY, GRIT, LADDER, LOAM, PLAYER, STEP, TILE, VIEW } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Hold a set of controls for `seconds` of real simulation. */
function play(game, seconds, controls = {}) {
  const full = { move: 0, up: false, down: false, jump: false, slot: -1, dig: false, place: false, flip: false, mouse: { x: 0, y: 0 }, ...controls };
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, full);
}

function aimAt(game, cx, cy) {
  return { x: (cx + 0.5) * TILE - game.camera.x, y: (cy + 0.5) * TILE - game.camera.y };
}

function burst(game, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * (1 + (i % 5)) * 0.9,
      vy: Math.sin(a) * (1 + (i % 5)) * 0.9,
      life: 0.7 + (i % 7) * 0.06,
      max: 1.1,
      size: 2 + (i % 3),
      color,
      gravity: 0,
    });
  }
}

/**
 * Put `game` into the named scene. Returns the best score the frame should show and the screen
 * point where the aim cursor rests.
 */
export function stageShot(name, game) {
  const { run, player, world } = game;
  const mouse = { x: VIEW.width / 2 + 40, y: VIEW.height / 2 + 30 };
  let best = 0;

  if (name === 'start') {
    game.reset(MODE_TITLE);
    game.snapCamera(4);
    return { best: 0, mouse };
  }

  game.reset(MODE_PLAY);
  run.messageTimer = 0;

  if (name === 'play') {
    // Mining and building on the ground tier: an open cut, a ladder, carried blocks, and a deep
    // ember gem still buried under the aim cursor. Two lives left shows what a mistake costs.
    const x = 44;
    const left = x - 1;
    let floor = 0;
    for (let col = left; col <= left + 3; col += 1) floor = Math.max(floor, world.state.surface[col]);
    floor += 2;
    for (let col = left; col <= left + 3; col += 1) {
      for (let y = world.state.surface[col]; y <= floor; y += 1) world.set(col, y, AIR);
    }
    for (let y = world.state.surface[left] - 1; y <= floor; y += 1) world.set(left, y, LADDER);
    const target = { x: left + 4, y: floor };
    world.set(target.x, target.y, LOAM);
    player.spawn(x);
    player.teleport(x + 0.5 - PLAYER.width / 2, floor + 1 - PLAYER.height - 0.01);
    player.body.onGround = true;
    run.time = 74;
    run.gemsDeep = 1;
    run.gemsSky = 0;
    run.lives = 2;
    run.dug = 27;
    run.placed = 4;
    run.carried[LOAM] = 9;
    run.carried[BASALT] = 3;
    run.carried[GRIT] = 2;
    run.carried[LADDER] = 7;
    play(game, 0.25, {});
    player.teleport(x + 0.5 - PLAYER.width / 2, floor + 1 - PLAYER.height - 0.01);
    player.body.onGround = true;
    burst(game, target.x + 0.5, target.y + 0.5, '#a8894f', 14);
    game.follow(1, -2.2);
    run.score = game.liveScore();
    run.message = 'LMB mines, RMB builds — magma and the world edge cost a life';
    run.messageTimer = 6;
    Object.assign(mouse, aimAt(game, target.x, target.y));
    best = 1540;
  } else if (name === 'flip') {
    // The twist at work: the runner stands on the island's underside beside an aether gem.
    const x = 58;
    const bottom = world.state.skyBottom[x];
    player.hangUnder(x, bottom);
    player.body.onGround = true;
    run.gravity = -1;
    run.charges = 2;
    run.chargeClock = 2.4;
    run.time = 63;
    run.gemsDeep = 2;
    run.gemsSky = 1;
    run.dug = 18;
    run.placed = 6;
    run.lives = 3;
    run.score = game.liveScore();
    const taken = world.state.gems.find((gem) => gem.kind === 'sky');
    if (taken) {
      taken.taken = true;
      world.set(taken.x, taken.y, AIR);
    }
    play(game, 0.35, {});
    player.hangUnder(x, bottom);
    player.body.onGround = true;
    player.body.vy = 0;
    burst(game, x + 0.5, bottom - 0.5, '#74e8ff', 18);
    game.follow(1, 3.8);
    Object.assign(mouse, { x: VIEW.width / 2 + 120, y: VIEW.height / 2 - 150 });
    run.message = 'Aether gem — 2/6 deep, 1/4 sky';
    run.messageTimer = 6;
    best = 2115;
  } else if (name === 'end') {
    // Both tiers stripped clean: the win card over the quarry.
    for (const gem of world.state.gems) {
      gem.taken = true;
      world.set(gem.x, gem.y, AIR);
    }
    run.gemsDeep = 6;
    run.gemsSky = GEMS_SKY;
    run.dug = 61;
    run.placed = 39;
    run.time = 214;
    run.lives = 2;
    run.gravity = 1;
    run.charges = 3;
    const x = 50;
    player.spawn(x);
    run.mode = MODE_WON;
    run.finalScore = game.finalScore();
    run.score = game.liveScore();
    run.cause = '';
    game.snapCamera();
    best = 2115;
    burst(game, x + 0.5, world.state.surface[x] - 1, '#ffe6a3', 26);
    Object.assign(mouse, aimAt(game, x + 4, world.state.surface[x] + 1));
  }

  return { best, mouse };
}
