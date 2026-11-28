// Boot and the one loop: input is read every frame, the game advances in fixed 1/60 s steps and the
// renderer paints what is there. Title, play, paused, won and lost screens.
//
// ?seed=N fixes the world. ?shot=start|play|flip|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_FLIP, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(score)));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

if (params.get('debug')) window.__game = game;

function runShot(name) {
  const { best, mouse } = stageShot(name, game);
  if (params.get('debug')) {
    const b = game.player.body;
    const pre = document.createElement('pre');
    pre.id = 'dbg';
    pre.textContent = JSON.stringify({
      x: b.x.toFixed(2), y: b.y.toFixed(2), vy: b.vy.toFixed(2), onGround: b.onGround,
      gravity: game.run.gravity, camY: Math.round(game.camera.y), camX: Math.round(game.camera.x),
      skyBottom: game.world.state.skyBottom[Math.floor(b.x + 0.36)],
      ceiling: game.world.solid(Math.floor(b.x + 0.36), Math.floor(b.y) - 1),
    });
    document.body.appendChild(pre);
  }
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let flipQueued = false;

  const unlock = () => audio.unlock();
  window.addEventListener('keydown', unlock);
  canvas.addEventListener('pointerdown', unlock);

  function finish() {
    const { mode, finalScore } = game.run;
    if ((mode === MODE_WON || mode === MODE_LOST) && finalScore > best) {
      best = finalScore;
      saveBest(best);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;
    if (actions & ACTION_CONFIRM && (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST)) {
      game.reset(MODE_PLAY);
      run.mode = MODE_PLAY;
      input.takeClicks();
    } else if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    if (actions & ACTION_RESTART && run.mode === MODE_PAUSED) {
      game.reset(MODE_PLAY);
      input.takeClicks();
    }
    if (actions & ACTION_FLIP) flipQueued = true;

    while (accumulator >= STEP) {
      const clicks = input.takeClicks();
      const before = run.mode;
      game.step(STEP, {
        move: input.move(),
        up: input.up(),
        down: input.down(),
        jump: input.jump(),
        slot: input.takeSlot(),
        dig: clicks.dig,
        place: clicks.place,
        flip: flipQueued,
        mouse: input.mouse,
      });
      flipQueued = false;
      if (before === MODE_PLAY && run.mode !== MODE_PLAY && run.mode !== MODE_PAUSED) finish();
      accumulator -= STEP;
    }
    for (const event of game.takeEvents()) audio.play(event);
    renderer.draw(game, input.mouse, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
