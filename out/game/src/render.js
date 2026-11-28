// Painting: the dusk void behind everything, the two tiers of blocks, glowing gems and gates, the
// runner with a helmet lamp, sparks, the aim cell, and then the HUD or an end card over the top.
// All art is drawn from code; there are no image files.

import {
  AIR,
  AETHER,
  BLOCKS,
  EMBER,
  GATE,
  GLOWMOSS,
  GRIT,
  LADDER,
  MAGMA,
  PLAYER,
  THEME,
  TILE,
  TURF,
  VIEW,
} from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { drawEnd, drawHud, drawPaused, drawTitle } from './hud.js';

const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** A cheap deterministic 0..1 from two integer coordinates, for block texture. */
function hash2(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  // Stars are fixed to the camera with a slow parallax, so they never need regenerating.
  const stars = [];
  for (let i = 0; i < 190; i += 1) {
    const u = hash2(i * 7 + 3, i * 13 + 11);
    const v = hash2(i * 31 + 5, i * 17 + 2);
    stars.push({ x: u * VIEW.width, y: v * VIEW.height, r: 0.5 + hash2(i, i * 3) * 1.7, p: 0.05 + hash2(i * 11, 4) * 0.2, tw: hash2(i * 5, 9) * 6.28 });
  }

  function drawBackground(game, t) {
    const { camera } = game;
    const up = game.run.gravity < 0;
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#050816');
    grad.addColorStop(0.45, up ? '#122a4a' : '#101d3a');
    grad.addColorStop(0.78, '#2a2b4a');
    grad.addColorStop(1, '#3c2c33');
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // Slow nebulae.
    const blobs = [
      { x: 0.22, y: 0.3, r: 380, c: up ? 'rgba(70,140,190,0.16)' : 'rgba(80,120,190,0.13)' },
      { x: 0.78, y: 0.2, r: 430, c: 'rgba(120,90,190,0.14)' },
      { x: 0.62, y: 0.86, r: 520, c: 'rgba(200,110,70,0.13)' },
    ];
    for (const b of blobs) {
      const bx = b.x * VIEW.width - camera.x * 0.025;
      const by = b.y * VIEW.height - camera.y * 0.02;
      const rg = g.createRadialGradient(bx, by, 10, bx, by, b.r);
      rg.addColorStop(0, b.c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    // Stars.
    for (const s of stars) {
      const x = ((s.x - camera.x * s.p) % VIEW.width + VIEW.width) % VIEW.width;
      const y = ((s.y - camera.y * s.p * 0.6) % VIEW.height + VIEW.height) % VIEW.height;
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + s.tw));
      g.globalAlpha = (0.3 + s.p * 2) * twinkle;
      g.fillStyle = '#dff3ff';
      g.fillRect(x, y, s.r, s.r);
    }
    g.globalAlpha = 1;

    // Aurora ribbons that drift with time and lean with gravity.
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 2; band += 1) {
      const y0 = 120 + band * 90 + Math.sin(t * 0.25 + band) * 22;
      const grad2 = g.createLinearGradient(0, y0 - 70, 0, y0 + 70);
      grad2.addColorStop(0, 'rgba(0,0,0,0)');
      grad2.addColorStop(0.5, band === 0 ? 'rgba(60,220,200,0.07)' : 'rgba(130,120,255,0.07)');
      grad2.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad2;
      g.beginPath();
      g.moveTo(0, y0);
      for (let x = 0; x <= VIEW.width; x += 32) {
        g.lineTo(x, y0 + Math.sin(x * 0.006 + t * 0.4 + band * 2) * 34);
      }
      g.lineTo(VIEW.width, y0 + 90);
      g.lineTo(0, y0 + 90);
      g.closePath();
      g.fill();
    }
    g.restore();

    // A faint horizontal haze where the two tiers meet.
    const hazeY = 30 * TILE - camera.y;
    if (hazeY > -200 && hazeY < VIEW.height + 200) {
      const hz = g.createLinearGradient(0, hazeY - 160, 0, hazeY + 160);
      hz.addColorStop(0, 'rgba(0,0,0,0)');
      hz.addColorStop(0.5, 'rgba(150,180,220,0.05)');
      hz.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hz;
      g.fillRect(0, hazeY - 160, VIEW.width, 320);
    }
  }

  function blockTexture(x, y, id) {
    const b = BLOCKS[id];
    const h = hash2(x, y);
    return { b, h };
  }

  function drawTile(x, y, id, world, t) {
    const sx = Math.round(x * TILE);
    const sy = Math.round(y * TILE);
    const { b, h } = blockTexture(x, y, id);

    if (id === LADDER) {
      g.strokeStyle = b.color;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(sx + 7, sy + 2);
      g.lineTo(sx + 7, sy + TILE - 2);
      g.moveTo(sx + TILE - 7, sy + 2);
      g.lineTo(sx + TILE - 7, sy + TILE - 2);
      for (let r = 0; r < 3; r += 1) {
        g.moveTo(sx + 7, sy + 6 + r * 6);
        g.lineTo(sx + TILE - 7, sy + 6 + r * 6);
      }
      g.stroke();
      return;
    }
    if (id === GATE) return;

    if (id === EMBER || id === AETHER) {
      g.fillStyle = b.shade;
      g.fillRect(sx, sy, TILE, TILE);
      const pulse = 0.6 + 0.4 * Math.sin(t * 2.6 + h * 6.28);
      g.save();
      g.shadowColor = b.color;
      g.shadowBlur = 14 * pulse;
      g.fillStyle = b.color;
      g.beginPath();
      g.moveTo(sx + TILE / 2, sy + 3);
      g.lineTo(sx + TILE - 4, sy + TILE / 2);
      g.lineTo(sx + TILE / 2, sy + TILE - 3);
      g.lineTo(sx + 4, sy + TILE / 2);
      g.closePath();
      g.fill();
      g.restore();
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.fillRect(sx + TILE / 2 - 1, sy + TILE / 2 - 5, 2, 10);
      g.fillRect(sx + TILE / 2 - 5, sy + TILE / 2 - 1, 10, 2);
      return;
    }

    if (id === MAGMA) {
      g.fillStyle = b.shade;
      g.fillRect(sx, sy, TILE, TILE);
      const bob = Math.sin(t * 2 + x * 0.6 + y) * 2;
      g.fillStyle = b.color;
      g.fillRect(sx, sy + 5 + bob, TILE, TILE - 8);
      g.fillStyle = 'rgba(255,220,140,0.55)';
      g.fillRect(sx + 4, sy + 9 + bob, TILE - 10, 3);
      return;
    }

    // Solid rock: base, small pebbles, and bright edges where it faces open air.
    g.fillStyle = b.color;
    g.fillRect(sx, sy, TILE, TILE);
    g.fillStyle = h > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
    g.fillRect(sx, sy, TILE, TILE);
    g.fillStyle = b.shade;
    const p1x = sx + 3 + Math.floor(hash2(x + 9, y) * (TILE - 10));
    const p1y = sy + 4 + Math.floor(hash2(x, y + 4) * (TILE - 12));
    g.fillRect(p1x, p1y, 4, 3);
    const p2x = sx + 3 + Math.floor(hash2(x + 2, y + 7) * (TILE - 9));
    const p2y = sy + 4 + Math.floor(hash2(x + 8, y + 1) * (TILE - 10));
    g.fillRect(p2x, p2y, 3, 3);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.fillRect(sx + p2x - sx + 1, sy + p2y - sy + 1, 2, 2);

    if (world.get(x, y - 1) === AIR) {
      g.fillStyle = id === TURF ? '#5a9a4e' : 'rgba(255,255,255,0.13)';
      g.fillRect(sx, sy, TILE, id === TURF ? 5 : 2);
      if (id === TURF) {
        g.fillStyle = 'rgba(120,190,95,0.6)';
        for (let i = 0; i < 3; i += 1) g.fillRect(sx + 2 + i * 8, sy + 1, 3, 2);
      }
    }
    if (world.get(x, y + 1) === AIR) {
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(sx, sy + TILE - 3, TILE, 3);
    }
    if (id === GLOWMOSS) {
      const glow = 0.35 + 0.25 * Math.sin(t * 1.8 + x * 0.5);
      g.fillStyle = `rgba(120,255,230,${glow})`;
      g.fillRect(sx + 4 + Math.floor(h * 10), sy + TILE - 6, 3, 3);
      g.fillRect(sx + 13, sy + TILE - 4, 2, 2);
      g.fillStyle = 'rgba(116,232,255,0.16)';
      g.fillRect(sx, sy + TILE - 4, TILE, 4);
    }
    if (id === GRIT) {
      g.fillStyle = 'rgba(80,55,25,0.35)';
      g.fillRect(sx + 5, sy + 8, 2, 2);
      g.fillRect(sx + 15, sy + 16, 2, 2);
      g.fillRect(sx + 10, sy + 12, 2, 2);
    }
  }

  function drawWorld(game, t) {
    const { world, camera } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE) - 1);
    const y0 = Math.max(0, Math.floor(camera.y / TILE) - 1);
    const x1 = Math.min(world.width - 1, Math.ceil((camera.x + VIEW.width) / TILE) + 1);
    const y1 = Math.min(world.height - 1, Math.ceil((camera.y + VIEW.height) / TILE) + 1);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id !== AIR) drawTile(x, y, id, world, t);
      }
    }

    // Gem light bleeding over the neighbouring rock, drawn additively after the tiles.
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const gem of world.state.gems) {
      if (gem.taken) continue;
      if (gem.x < x0 || gem.x > x1 || gem.y < y0 || gem.y > y1) continue;
      const px = (gem.x + 0.5) * TILE;
      const py = (gem.y + 0.5) * TILE;
      const b = BLOCKS[gem.kind === 'deep' ? EMBER : AETHER];
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.2 + gem.x);
      const rg = g.createRadialGradient(px, py, 2, px, py, TILE * 2.1);
      rg.addColorStop(0, gem.kind === 'deep' ? `rgba(255,160,60,${0.32 * pulse})` : `rgba(116,232,255,${0.34 * pulse})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(px - TILE * 2.2, py - TILE * 2.2, TILE * 4.4, TILE * 4.4);
      void b;
    }
    g.restore();

    // Flip gates: a broken arch of violet light standing on the crust.
    for (const gate of world.state.gates) {
      if (gate.used) continue;
      const cx = (gate.x + 0.5) * TILE;
      const baseY = (gate.y + 1) * TILE;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + gate.x);
      g.save();
      g.globalCompositeOperation = 'lighter';
      const rg = g.createRadialGradient(cx, baseY, 4, cx, baseY, TILE * 3);
      rg.addColorStop(0, `rgba(150,120,255,${0.35 + pulse * 0.15})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(cx - TILE * 3, baseY - TILE * 6, TILE * 6, TILE * 7);
      g.restore();
      g.save();
      g.strokeStyle = `rgba(185,160,255,${0.55 + pulse * 0.4})`;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(cx, baseY - TILE, TILE * 0.52, TILE * 1.05, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = 'rgba(200,180,255,0.75)';
      for (let i = 0; i < 4; i += 1) {
        const a = t * 1.4 + i * 1.57;
        g.fillRect(cx + Math.cos(a) * TILE * 0.52 - 1.5, baseY - TILE + Math.sin(a) * TILE * 1.05 - 1.5, 3, 3);
      }
      g.restore();
      g.fillStyle = 'rgba(120,100,200,0.55)';
      g.fillRect(cx - TILE * 0.65, baseY - 3, TILE * 1.3, 4);
      g.fillStyle = '#3a2f5c';
      g.fillRect(cx - TILE * 0.8, baseY - 2, 5, 7);
      g.fillRect(cx + TILE * 0.8 - 5, baseY - 2, 5, 7);
    }
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const occupied = game.world.get(cell.x, cell.y) !== AIR;
    g.save();
    g.strokeStyle = occupied ? 'rgba(255,255,255,0.9)' : 'rgba(116,232,255,0.9)';
    g.lineWidth = 2;
    g.setLineDash([4, 3]);
    g.strokeRect(cell.x * TILE + 1, cell.y * TILE + 1, TILE - 2, TILE - 2);
    g.restore();
  }

  function drawPlayer(game, t) {
    const b = game.player.body;
    const up = game.run.gravity < 0;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const cx = (b.x + PLAYER.width / 2) * TILE;
    const cy = (b.y + PLAYER.height / 2) * TILE;
    const blink = game.run.invuln > 0 && Math.floor(t * 12) % 2 === 0;
    if (blink) g.globalAlpha = 0.35;

    // Aura ring that reads the gravity state even at a distance.
    g.save();
    g.translate(cx, cy);
    g.rotate(t * 0.6);
    g.strokeStyle = up ? 'rgba(116,232,255,0.55)' : 'rgba(255,180,87,0.45)';
    g.lineWidth = 2;
    g.setLineDash([5, 7]);
    g.beginPath();
    g.arc(0, 0, h * 0.62, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    g.save();
    g.translate(cx, cy);
    if (up) g.scale(1, -1);
    const face = b.facing >= 0 ? 1 : -1;
    const walk = Math.abs(b.vx) > 0.1 && b.onGround ? Math.sin(t * 14) : 0;

    // Ladder-grip pose: arms reach toward the ladder.
    const climb = b.climbing;

    // Backpack.
    g.fillStyle = '#5a3f2e';
    g.fillRect(-w / 2 + (face > 0 ? 1 : w - 7), -h * 0.14, 6, h * 0.32);

    // Legs.
    g.fillStyle = '#2f4a63';
    g.fillRect(-w * 0.32, h * 0.16, w * 0.26, h * 0.32 + walk * 2);
    g.fillRect(w * 0.06, h * 0.16, w * 0.26, h * 0.32 - walk * 2);
    g.fillStyle = '#1b2b3c';
    g.fillRect(-w * 0.34, h * 0.46 + walk * 2, w * 0.3, h * 0.07);
    g.fillRect(w * 0.04, h * 0.46 - walk * 2, w * 0.3, h * 0.07);

    // Torso: a quilted jacket.
    g.fillStyle = '#d8732f';
    g.fillRect(-w / 2 + 1, -h * 0.16, w - 2, h * 0.34);
    g.fillStyle = '#b4561f';
    g.fillRect(-w / 2 + 1, h * 0.1, w - 2, h * 0.08);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(-w / 2 + 3, -h * 0.14, w - 6, 3);

    // Arms; raised when climbing.
    g.fillStyle = '#e8b48a';
    if (climb) {
      g.fillRect(-w / 2 - 2, -h * 0.36, 5, h * 0.22);
      g.fillRect(w / 2 - 3, -h * 0.36, 5, h * 0.22);
    } else {
      g.fillRect(-w / 2 - 2, -h * 0.1, 5, h * 0.2);
      g.fillRect(w / 2 - 3, -h * 0.1, 5, h * 0.2);
    }

    // Head and helmet with a lamp.
    g.fillStyle = '#e8b48a';
    g.fillRect(-w * 0.34, -h * 0.48, w * 0.68, h * 0.28);
    g.fillStyle = '#3b4557';
    g.fillRect(-w * 0.4, -h * 0.53, w * 0.8, h * 0.15);
    g.fillRect(-w * 0.4, -h * 0.53, w * 0.18, h * 0.26);
    g.fillStyle = '#f7d868';
    g.fillRect(face > 0 ? w * 0.18 : -w * 0.34, -h * 0.5, w * 0.22, h * 0.06);
    g.fillStyle = '#20242e';
    g.fillRect(face > 0 ? w * 0.16 : -w * 0.3, -h * 0.37, 4, 4);
    g.fillStyle = '#2b1d15';
    g.fillRect(-w * 0.2, -h * 0.24, w * 0.4, 3);

    g.restore();
    g.globalAlpha = 1;

    // The lamp's light, drawn additively so it reads in the dark.
    const lampX = cx + face * w * 0.32;
    const lampY = cy + (up ? h * 0.3 : -h * 0.34);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const lg = g.createRadialGradient(lampX, lampY, 4, lampX, lampY, 92);
    lg.addColorStop(0, 'rgba(255,220,140,0.28)');
    lg.addColorStop(0.5, 'rgba(255,190,90,0.09)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lg;
    g.beginPath();
    g.arc(lampX, lampY, 92, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawParticles(game) {
    for (const p of game.particles) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      g.fillStyle = p.color;
      g.fillRect(p.x * TILE - p.size / 2, p.y * TILE - p.size / 2, p.size, p.size);
    }
    g.globalAlpha = 1;
  }

  function drawVignette(game) {
    const rg = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.34, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.92);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0.48)');
    g.fillStyle = rg;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    if (game.run.flash > 0) {
      g.fillStyle = `rgba(255,90,70,${game.run.flash * 0.3})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  /** Paint the whole frame for `game` in its mode, `best` the best score kept (0 for none). */
  function draw(game, mouse, best) {
    const t = performance.now() / 1000;
    const { camera, run } = game;
    drawBackground(game, t);

    const shake = camera.shake;
    const sx = Math.sin(t * 73) * shake * 7;
    const sy = Math.cos(t * 61) * shake * 6;
    g.save();
    g.translate(-Math.round(camera.x) + sx, -Math.round(camera.y) + sy);
    drawWorld(game, t);
    drawParticles(game);
    if (run.mode === MODE_PLAY || run.mode === MODE_PAUSED) drawAim(game, mouse);
    drawPlayer(game, t);
    g.restore();

    drawVignette(game);

    if (run.mode === MODE_PLAY || run.mode === MODE_PAUSED) drawHud(g, game);
    if (run.mode === MODE_PLAY && run.invuln > 0) {
      g.globalAlpha = 0.7;
      g.fillStyle = THEME.accent;
      g.font = `bold 12px ${FONT}`;
      g.textAlign = 'center';
      g.fillText('RESPAWNING', VIEW.width / 2, VIEW.height / 2 - 60);
      g.globalAlpha = 1;
    }
    if (run.mode === MODE_TITLE) drawTitle(g, game, best);
    else if (run.mode === MODE_PAUSED) drawPaused(g);
    else if (run.mode === MODE_WON) {
      drawHud(g, game);
      drawEnd(g, game, best, true);
    } else if (run.mode === MODE_LOST) {
      drawHud(g, game);
      drawEnd(g, game, best, false);
    }
  }

  return { draw };
}
