// Collision against the block grid, written so that both gravity directions share one code path.
// `gravity` is +1 when down is toward larger y and -1 when down is toward smaller y; landings and
// head bumps are the same resolution mirrored by that sign.

/** True if the axis-aligned box at (x, y) touches any solid cell. */
export function boxBlocked(world, x, y, width, height) {
  const x0 = Math.floor(x);
  const x1 = Math.floor(x + width - 1e-4);
  const y0 = Math.floor(y);
  const y1 = Math.floor(y + height - 1e-4);
  for (let cy = y0; cy <= y1; cy += 1) {
    for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
  }
  return false;
}

/** Slide the body horizontally by dx; stops dead on a wall and reports the hit. */
export function moveX(world, body, dx, width, height) {
  if (dx === 0) return false;
  const nx = body.x + dx;
  if (!boxBlocked(world, nx, body.y, width, height)) {
    body.x = nx;
    return false;
  }
  body.vx = 0;
  return true;
}

/**
 * Move the body vertically by dy, resolving against the grid. A step toward gravity grounds the
 * body; a step against gravity is a head bump. Either way the body ends clear of the block.
 */
export function moveY(world, body, dy, gravity, width, height) {
  if (dy === 0) return { grounded: false, bumped: false };
  const ny = body.y + dy;
  if (!boxBlocked(world, body.x, ny, width, height)) {
    body.y = ny;
    return { grounded: false, bumped: false };
  }
  const towardFloor = dy * gravity > 0;
  if (towardFloor) {
    if (gravity > 0) body.y = Math.floor(ny + height) - height - 0.001;
    else body.y = Math.ceil(ny) + 0.001;
    body.vy = 0;
    return { grounded: true, bumped: false };
  }
  if (gravity > 0) body.y = Math.ceil(ny);
  else body.y = Math.floor(ny + height) - height - 0.001;
  body.vy = 0;
  return { grounded: false, bumped: true };
}
