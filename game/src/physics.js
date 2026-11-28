// The collision and gravity maths: an axis-aligned box against the block grid, and the one place
// that knows which way "down" is. Gravity is passed in as +1 (down) or -1 (up); every vertical
// landing, head bump and pop-out is mirrored by that sign.

/** Whether a box overlaps any solid cell. */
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

/** Move the box in x by `dx`, stopping against a wall. Returns true when it hit one. */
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
 * Move the box in y with gravity-aware resolution: a tile-step toward gravity sets `grounded`,
 * a tile-step against gravity is a head bump, and either way the body is left just clear of the
 * block it touched. Returns the landing state.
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
