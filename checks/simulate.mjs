// Headless harness: drives the real rules with no renderer, to prove dig, place, flip, gem
// collection, losing a life and charge regen work. Run: node checks/simulate.mjs
import { createGame, MODE_PLAY, MODE_LOST } from '../game/src/game.js';
import { createRandom } from '../game/src/random.js';
import { AIR, AETHER, EMBER, HOTBAR, LOAM, PLAYER, STEP, TURF } from '../game/src/config.js';

const game = createGame(createRandom(20261128));
const { run, player, world } = game;
const neutral = (extra = {}) => ({ move: 0, up: false, down: false, jump: false, slot: -1, dig: false, place: false, flip: false, mouse: { x: 640, y: 360 }, ...extra });

game.reset(MODE_PLAY);
let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) fail += 1;
};

// Stand on the ground and let a few steps settle.
for (let i = 0; i < 30; i += 1) game.step(STEP, neutral());
check('player spawns grounded', player.body.onGround, `y=${player.body.y.toFixed(2)}`);

// Dig the cell directly below the feet.
const bx = Math.floor(player.body.x + PLAYER.width / 2);
const by = Math.floor(player.body.y + PLAYER.height + 0.2);
const beforeDig = run.dug;
const blockBefore = world.get(bx, by);
const drop = blockBefore === TURF ? LOAM : blockBefore;
const carriedBeforeDig = run.carried[drop] ?? 0;
const dug = game.digAt(bx, by);
check('dig removes a nearby block', dug && run.dug === beforeDig + 1, `cell ${bx},${by} -> ${world.get(bx, by)}`);
check('dug block lands in the hotbar', (run.carried[drop] ?? 0) === carriedBeforeDig + 1, `drop id=${drop}`);

// Place a loam block back into an empty cell next to the runner.
run.slot = HOTBAR.indexOf(LOAM);
const carriedBefore = run.carried[LOAM];
const px = bx;
const py = by;
const placedOk = game.placeAt(px, py);
check('place puts a block down', placedOk && world.get(px, py) === LOAM, `cell ${px},${py}`);
check('placing spends one carried block', run.carried[LOAM] === carriedBefore - 1 || !placedOk);

// Flip gravity.
const g0 = run.gravity;
game.flip(false);
check('flip inverts gravity', run.gravity === -g0, `gravity=${run.gravity}`);
check('flip spends a charge', run.charges === 2);

// Gravity up should carry the runner upward over a few steps.
const y0 = player.body.y;
for (let i = 0; i < 60; i += 1) game.step(STEP, neutral());
check('flipped gravity moves the runner up', player.body.y < y0, `${y0.toFixed(2)} -> ${player.body.y.toFixed(2)}`);

// Gem collection: place the runner beside a live deep gem and mine it.
const gem = world.state.gems.find((g) => g.kind === 'deep' && !g.taken);
game.reset(MODE_PLAY);
const g2 = world.state.gems.find((g) => g.kind === 'deep' && !g.taken);
player.teleport(g2.x + 0.5 - PLAYER.width / 2, g2.y - 0.4);
const gemOk = game.digAt(g2.x, g2.y);
check('mining a gem collects it', gemOk && g2.taken && run.gemsDeep === 1, `gemsDeep=${run.gemsDeep}`);
check('gem cell is cleared', world.get(g2.x, g2.y) === AIR);
check('aether/gem block ids are distinct', EMBER !== AETHER && gem !== undefined);

// Losing: drive lives to zero with three "falls off the world".
for (let life = 0; life < 3; life += 1) {
  run.invuln = 0;
  player.teleport(-50, player.body.y);
  game.step(STEP, neutral());
}
check('three falls end the run', run.mode === MODE_LOST, `mode=${run.mode}, lives=${run.lives}`);
check('lost run gets a final score', run.finalScore > 0, `finalScore=${run.finalScore}`);

// Restart after loss returns to play with three lives.
game.reset(MODE_PLAY);
check('restart restores lives', run.lives === 3 && run.mode === MODE_PLAY);

// Flip charges regenerate on their own over time.
run.charges = 1;
run.chargeClock = 0;
for (let i = 0; i < Math.ceil(7 / STEP); i += 1) game.step(STEP, neutral());
check('flip charge regenerates', run.charges >= 2, `charges=${run.charges}`);

console.log(fail === 0 ? 'ALL CHECKS PASSED' : `${fail} CHECK(S) FAILED`);
process.exit(fail === 0 ? 0 : 1);
