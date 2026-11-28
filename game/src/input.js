// Input plumbing. Held keys are polled every frame (walk, climb, jump); the pointer tracks a canvas
// cell; left/right click dig and place; digits pick a hotbar block. One-shot key presses (start,
// pause, flip, restart) are queued as bit flags and consumed once per frame by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FLIP = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  let actions = 0;
  let slot = -1;

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (['KeyF', 'ShiftLeft', 'ShiftRight'].includes(event.code) && !event.repeat) actions |= ACTION_FLIP;
    if (event.code === 'KeyR' && !event.repeat) actions |= ACTION_RESTART;
    if (/^Digit[1-4]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 0) mouse.dig = true;
    if (event.button === 2) mouse.place = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    up() {
      return held.has('KeyW') || held.has('ArrowUp');
    },
    down() {
      return held.has('KeyS') || held.has('ArrowDown');
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeClicks() {
      const clicks = { dig: mouse.dig, place: mouse.place };
      mouse.dig = false;
      mouse.place = false;
      return clicks;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
