// The screen furniture: the gem and score strip, the gravity panel with its flip charges and a
// warning when there is nothing overhead, the lives, the hotbar, toasts, and the title, pause, win
// and lost cards. Everything here is drawn over the live world.

import {
  BLOCKS,
  FLIP,
  FONT,
  GEMS_DEEP,
  GEMS_SKY,
  HOTBAR,
  LIVES,
  PLAYER,
  THEME,
  TILE,
  VIEW,
} from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_TITLE, MODE_WON } from './game.js';

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function formatScore(points) {
  return String(Math.max(0, Math.round(points))).padStart(5, '0');
}

function panel(g, x, y, w, h, accent = THEME.line) {
  g.save();
  g.fillStyle = THEME.hud;
  g.strokeStyle = accent;
  g.lineWidth = 1.5;
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, 8);
  else g.rect(x, y, w, h);
  g.fill();
  g.stroke();
  g.restore();
}

function label(g, text, x, y, size, color, align = 'left', weight = 'bold') {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.fillText(text, x, y);
}

function diamond(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r * 0.72, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r * 0.72, y);
  g.closePath();
  g.fill();
}

/** A chunky up or down arrow, so the gravity state reads at a glance. */
function gravityArrow(g, x, y, size, up, color) {
  g.save();
  g.translate(x, y);
  if (!up) g.rotate(Math.PI);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, -size * 0.52);
  g.lineTo(size * 0.5, size * 0.02);
  g.lineTo(size * 0.19, size * 0.02);
  g.lineTo(size * 0.19, size * 0.52);
  g.lineTo(-size * 0.19, size * 0.52);
  g.lineTo(-size * 0.19, size * 0.02);
  g.lineTo(-size * 0.5, size * 0.02);
  g.closePath();
  g.fill();
  g.restore();
}

/** Is there any solid block above the runner's head before the top of the world? */
function ceilingAbove(game) {
  const b = game.player.body;
  const cx = Math.floor(b.x + PLAYER.width / 2);
  for (let y = Math.floor(b.y) - 1; y >= 0; y -= 1) if (game.world.solid(cx, y)) return true;
  return false;
}

export function drawHud(g, game) {
  const { run } = game;

  // Gem and score strip.
  panel(g, 22, 18, 300, 92);
  label(g, 'FALLSKY QUARRY', 40, 42, 13, THEME.accent);
  label(g, `GEMS ${run.gemsDeep + run.gemsSky}`, 40, 70, 22, '#ffffff');
  label(g, `/ ${GEMS_DEEP + GEMS_SKY}`, 132, 70, 14, '#93a2bd', 'left', 'normal');
  label(g, `SCORE ${formatScore(run.score)}`, 190, 70, 14, '#e7c98d');
  // Two-tier gem bars.
  const barW = 92;
  g.fillStyle = 'rgba(255,255,255,0.1)';
  g.fillRect(40, 84, barW, 8);
  g.fillRect(146, 84, barW, 8);
  g.fillStyle = THEME.gold;
  g.fillRect(40, 84, barW * Math.min(1, run.gemsDeep / GEMS_DEEP), 8);
  g.fillStyle = THEME.accent;
  g.fillRect(146, 84, barW * Math.min(1, run.gemsSky / GEMS_SKY), 8);
  label(g, 'DEEP', 40, 106, 10, '#c9b28a', 'left', 'normal');
  label(g, 'SKY', 146, 106, 10, '#9fdff0', 'left', 'normal');
  label(g, `TIME ${formatTime(run.time)}`, 254, 106, 11, '#93a2bd', 'right', 'normal');

  // Gravity panel.
  const up = run.gravity < 0;
  panel(g, VIEW.width - 318, 18, 296, 118, up ? 'rgba(116,232,255,0.85)' : 'rgba(255,180,87,0.75)');
  label(g, 'GRAVITY', VIEW.width - 298, 42, 12, '#93a2bd');
  label(g, up ? 'FALLING UP' : 'FALLING DOWN', VIEW.width - 298, 70, 22, up ? THEME.accent : THEME.gold);
  gravityArrow(g, VIEW.width - 42, 56, 40, up, up ? THEME.accent : THEME.gold);
  label(g, up ? 'sky island' : 'quarry floor', VIEW.width - 298, 88, 11, '#93a2bd', 'left', 'normal');

  // Flip charges: filled pips plus the next charge filling up.
  label(g, 'FLIP', VIEW.width - 298, 112, 11, '#93a2bd');
  for (let i = 0; i < FLIP.max; i += 1) {
    const x = VIEW.width - 258 + i * 26;
    const ready = i < run.charges;
    g.beginPath();
    g.arc(x, 107, 8, 0, Math.PI * 2);
    g.fillStyle = ready ? '#9ef0ff' : 'rgba(255,255,255,0.12)';
    g.fill();
    if (ready) {
      g.strokeStyle = 'rgba(116,232,255,0.9)';
      g.lineWidth = 2;
      g.stroke();
    }
  }
  if (run.charges < FLIP.max) {
    const ratio = Math.min(1, run.chargeClock / FLIP.regen);
    g.strokeStyle = THEME.accent;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(VIEW.width - 258 + run.charges * 26, 107, 11, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
    g.stroke();
  }
  label(g, 'F / SHIFT', VIEW.width - 42, 112, 10, '#6f7f9c', 'right', 'normal');

  // The risk of a blind flip, spelled out before it kills you.
  if (up && !ceilingAbove(game) && run.mode === 'play') {
    const blink = 0.55 + 0.45 * Math.sin(performance.now() / 120);
    g.globalAlpha = blink;
    label(g, 'NO CEILING — FLIP LAUNCHES YOU INTO THE VOID', VIEW.width / 2, 152, 17, THEME.danger, 'center');
    g.globalAlpha = 1;
  }

  // Lives.
  label(g, 'LIVES', 24, VIEW.height - 94, 11, '#93a2bd');
  for (let i = 0; i < LIVES; i += 1) {
    diamond(g, 40 + i * 26, VIEW.height - 66, 9, i < run.lives ? '#ff8a6a' : 'rgba(255,255,255,0.16)');
  }
  if (run.invuln > 0) {
    label(g, 'INVULNERABLE', 24, VIEW.height - 30, 11, THEME.accent);
  }

  // Hotbar.
  const slotW = 62;
  const total = HOTBAR.length * slotW + (HOTBAR.length - 1) * 8;
  const startX = VIEW.width / 2 - total / 2;
  const startY = VIEW.height - 88;
  HOTBAR.forEach((id, i) => {
    const x = startX + i * (slotW + 8);
    const active = i === run.slot;
    panel(g, x, startY, slotW, slotW, active ? '#ffffff' : 'rgba(255,255,255,0.16)');
    const block = BLOCKS[id];
    if (id === 9) {
      g.strokeStyle = block.color;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x + 18, startY + 12);
      g.lineTo(x + 18, startY + 50);
      g.moveTo(x + 44, startY + 12);
      g.lineTo(x + 44, startY + 50);
      for (let r = 0; r < 4; r += 1) {
        g.moveTo(x + 18, startY + 18 + r * 9);
        g.lineTo(x + 44, startY + 18 + r * 9);
      }
      g.stroke();
    } else {
      g.fillStyle = block.color;
      g.fillRect(x + 14, startY + 12, 34, 34);
      g.fillStyle = block.shade;
      g.fillRect(x + 14, startY + 34, 34, 12);
    }
    label(g, String(run.carried[id] ?? 0), x + slotW / 2, startY + 58, 11, block.color, 'center');
    label(g, String(i + 1), x + 8, startY + 16, 10, '#93a2bd', 'left', 'normal');
  });

  // Toast, on its own dark pill so it stays legible over bright rock and ladders.
  if (run.message && run.messageTimer > 0) {
    g.globalAlpha = Math.min(1, run.messageTimer * 2);
    g.font = `bold 17px ${FONT}`;
    const width = g.measureText(run.message).width;
    g.fillStyle = 'rgba(5, 9, 18, 0.82)';
    g.strokeStyle = 'rgba(116, 232, 255, 0.28)';
    g.lineWidth = 1;
    g.beginPath();
    if (g.roundRect) g.roundRect(VIEW.width / 2 - width / 2 - 18, 188, width + 36, 30, 15);
    else g.rect(VIEW.width / 2 - width / 2 - 18, 188, width + 36, 30);
    g.fill();
    g.stroke();
    label(g, run.message, VIEW.width / 2, 209, 17, '#eef6ff', 'center');
    g.globalAlpha = 1;
  }
}

const CONTROLS = [
  ['A / D', 'walk'],
  ['W / SPACE', 'jump away from your floor'],
  ['S', 'climb down a ladder'],
  ['F / SHIFT', 'flip gravity (costs a charge)'],
  ['1-4', 'pick a block'],
  ['LMB / RMB', 'mine / build'],
  ['P', 'pause'],
];

export function drawTitle(g, game, best) {
  // A graded scrim, darkest on the left where the title sits, so the staged world stays visible.
  const scrim = g.createLinearGradient(0, 0, VIEW.width, 0);
  scrim.addColorStop(0, 'rgba(5,8,18,0.93)');
  scrim.addColorStop(0.52, 'rgba(5,8,18,0.7)');
  scrim.addColorStop(1, 'rgba(5,8,18,0.08)');
  g.fillStyle = scrim;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  g.save();
  g.shadowColor = 'rgba(116,232,255,0.55)';
  g.shadowBlur = 26;
  label(g, 'FALLSKY', 84, 214, 84, '#eaf7ff', 'left');
  label(g, 'QUARRY', 84, 292, 84, THEME.accent, 'left');
  g.restore();
  label(g, 'TWO-TIER BLOCK SANDBOX', 86, 336, 15, THEME.gold);
  label(g, 'Gravity is a resource. Flip it, walk the island’s underside,', 86, 372, 15, '#b9c8dd', 'left', 'normal');
  label(g, 'and strip six deep ember gems plus four rare aether gems.', 86, 396, 15, '#b9c8dd', 'left', 'normal');

  CONTROLS.forEach(([key, what], i) => {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = 86 + col * 340;
    const y = 438 + row * 24;
    label(g, key, x, y, 11, THEME.accent);
    label(g, what, x + 150, y, 11, '#aebbd0', 'left', 'normal');
  });

  const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 300);
  g.globalAlpha = pulse;
  label(g, 'PRESS SPACE OR CLICK TO DIVE', 86, 582, 22, '#ffffff');
  g.globalAlpha = 1;
  if (best > 0) label(g, `BEST ${formatScore(best)}`, 86, 620, 13, THEME.gold, 'left', 'normal');
  label(g, 'a Freebuff build for make.fun', 86, 668, 11, '#5f6f8c', 'left', 'normal');
}

export function drawPaused(g) {
  g.fillStyle = 'rgba(5,8,18,0.62)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(g, VIEW.width / 2 - 240, 260, 480, 200);
  label(g, 'PAUSED', VIEW.width / 2, 330, 40, '#ffffff', 'center');
  label(g, 'SPACE or P to keep digging', VIEW.width / 2, 376, 15, '#aebbd0', 'center', 'normal');
  label(g, 'R restarts the run', VIEW.width / 2, 404, 13, '#6f7f9c', 'center', 'normal');
}

export function drawEnd(g, game, best, won) {
  const { run } = game;
  g.fillStyle = won ? 'rgba(6,14,24,0.74)' : 'rgba(20,6,10,0.76)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = VIEW.width / 2 - 300;
  const y = 148;
  panel(g, x, y, 600, 456, won ? 'rgba(116,232,255,0.8)' : 'rgba(255,95,87,0.8)');

  if (won) {
    label(g, 'BOTH TIERS CLEAN', VIEW.width / 2, y + 76, 38, THEME.accent, 'center');
    label(g, 'Every ember below, every aether above.', VIEW.width / 2, y + 110, 15, '#c9d7ea', 'center', 'normal');
  } else {
    label(g, 'RUN OVER', VIEW.width / 2, y + 76, 40, THEME.danger, 'center');
    label(g, run.cause || 'The quarry won', VIEW.width / 2, y + 110, 15, '#f0c3bd', 'center', 'normal');
  }

  const rows = [
    ['DEEP GEMS', `${run.gemsDeep} / ${GEMS_DEEP}`],
    ['SKY GEMS', `${run.gemsSky} / ${GEMS_SKY}`],
    ['BLOCKS MINED', String(run.dug)],
    ['BLOCKS BUILT', String(run.placed)],
    ['TIME', formatTime(run.time)],
    ['LIVES LEFT', `${run.lives}`],
  ];
  rows.forEach(([k, v], i) => {
    const rowY = y + 160 + i * 28;
    label(g, k, x + 70, rowY, 13, '#8fa0bb', 'left', 'normal');
    label(g, v, x + 300, rowY, 13, '#eef6ff', 'right');
  });

  label(g, 'FINAL SCORE', x + 70, y + 366, 13, '#8fa0bb', 'left', 'normal');
  label(g, formatScore(run.finalScore), x + 530, y + 372, 34, THEME.gold, 'right');
  if (best > 0) label(g, `BEST ${formatScore(best)}`, x + 530, y + 398, 12, '#93a2bd', 'right', 'normal');

  label(g, 'SPACE to run it again', VIEW.width / 2, y + 430, 16, '#ffffff', 'center');
}
