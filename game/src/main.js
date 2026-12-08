// Boot and the one loop: a fixed-step match update and a canvas render.
// With ?shot=<name> the game stages that screenshot scene instead of
// playing, and flags window.__shotReady when the frame is on screen.

import { VIEW } from './config.js';
import { createMatch, startMatch, updateMatch } from './match.js';
import { renderGame } from './render.js';
import { applyShot } from './shots.js';
import { initInput, endFrame } from './input.js';
import { initAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const match = createMatch();
initInput(window);
window.addEventListener('keydown', () => initAudio(), { once: true });
window.addEventListener('pointerdown', () => initAudio(), { once: true });

// Exposed for local play-testing and screenshot tooling; the game itself
// never reads these.
window.__match = match;
window.__startMatch = () => startMatch(match);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  applyShot(match, shot);
  renderGame(ctx, match);
  window.__shotReady = shot;
} else {
  let last = performance.now();
  let accumulator = 0;
  const STEP = 1000 / 60;
  function frame(now) {
    accumulator += Math.min(100, now - last);
    last = now;
    while (accumulator >= STEP) {
      updateMatch(match, STEP / 1000);
      accumulator -= STEP;
    }
    endFrame();
    renderGame(ctx, match);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
