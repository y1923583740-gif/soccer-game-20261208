// Keyboard input: a held-key set plus edge-triggered "pressed" queries.
// Keys: WASD / arrows move, J passes (or tackles when defending),
// K shoots, L or Shift sprints, Enter starts and restarts, M mutes.

const HELD = new Set();
const PRESSED = new Set();

const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

export function initInput(window) {
  window.addEventListener('keydown', (event) => {
    if (PREVENT.has(event.code)) event.preventDefault();
    if (!event.repeat) PRESSED.add(event.code);
    HELD.add(event.code);
  });
  window.addEventListener('keyup', (event) => HELD.delete(event.code));
  window.addEventListener('blur', () => { HELD.clear(); PRESSED.clear(); });
}

export function held(...codes) {
  return codes.some((code) => HELD.has(code));
}

export function pressed(...codes) {
  return codes.some((code) => PRESSED.has(code));
}

export function endFrame() {
  PRESSED.clear();
}

// The player's steering direction as a unit-ish vector (not normalised on diagonals by design:
// callers normalise). Mouse aim is not used; the game is keyboard-first.
export function moveVector() {
  let x = 0;
  let y = 0;
  if (held('KeyA', 'ArrowLeft')) x -= 1;
  if (held('KeyD', 'ArrowRight')) x += 1;
  if (held('KeyW', 'ArrowUp')) y -= 1;
  if (held('KeyS', 'ArrowDown')) y += 1;
  return { x, y };
}
