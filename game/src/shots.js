// Staged scenes for the screenshots in shots.json. Each one arranges a real
// match state — the same players, ball and renderer as live play — and
// freezes it, so every screenshot is a true render of the game's own code.

import { PITCH } from './config.js';
import { placeBall } from './ball.js';

const CX = PITCH.x + PITCH.width / 2;
const CY = PITCH.y + PITCH.height / 2;

function setPlayer(match, team, role, x, y, faceX = 1, faceY = 0, stamina = 90) {
  const p = match.players.find((q) => q.team === team && q.role === role && !q.usedInShot);
  if (!p) return null;
  p.usedInShot = true;
  p.x = x;
  p.y = y;
  p.faceX = faceX;
  p.faceY = faceY;
  p.vx = faceX * 60;
  p.vy = faceY * 60;
  p.moving = true;
  p.stamina = stamina;
  return p;
}

function clearShotFlags(match) {
  for (const p of match.players) p.usedInShot = false;
}

// Cover: kickoff. Both teams in formation on a striped pitch, the ball on
// the centre spot, scoreboard reading 0 - 0 and the clock at 00:00.
function shotKickoff(match) {
  match.state = 'kickoff';
  match.stateTime = 5;
  match.clock = 0;
  match.score = [0, 0];
  match.elapsed = 1.2;
  match.controlled = match.players.find((p) => p.team === 0 && p.role === 'MF');
  match.ball.owner = match.controlled;
}

// Attack: Gold Harbour passing their way forward — the ball is mid-flight,
// arcing toward the striker's run while Reef City press the pass.
function shotAttack(match) {
  clearShotFlags(match);
  match.state = 'play';
  match.clock = 47; // shows 23:30
  match.score = [1, 0];
  match.elapsed = 8.4;
  const passer = setPlayer(match, 0, 'MF', CX + 60, CY + 96, 1, -0.2, 78);
  const striker = setPlayer(match, 0, 'FW', CX + 330, CY - 60, 1, 0, 64);
  setPlayer(match, 0, 'DF', CX - 260, CY - 150, 1, 0, 88);
  setPlayer(match, 0, 'DF', CX - 300, CY + 170, 1, 0, 92);
  setPlayer(match, 0, 'GK', PITCH.x + 40, CY, 1, 0, 100);
  setPlayer(match, 1, 'DF', CX + 380, CY - 6, -1, 0, 81);   // pressing the receiver
  setPlayer(match, 1, 'MF', CX + 170, CY + 60, -1, 0.2, 73); // chasing the pass
  setPlayer(match, 1, 'FW', CX + 30, CY - 190, -1, 0, 69);
  setPlayer(match, 1, 'DF', CX + 470, CY + 190, -1, 0, 85);
  setPlayer(match, 1, 'GK', PITCH.x + PITCH.width - 40, CY + 26, -1, 0, 100);
  placeBall(match.ball, CX + 215, CY + 18);
  match.ball.z = 30;
  match.ball.vx = 300;
  match.ball.vy = -60;
  match.ball.flightTo = striker;
  match.controlled = striker;
  if (passer) passer.hasBall = false;
}

// Goal: the ball is in the Reef City net, the crowd is up, confetti is
// falling and the scoreboard has just turned to 2 - 0.
function shotGoal(match) {
  clearShotFlags(match);
  match.state = 'goal';
  match.stateTime = 3;
  match.clock = 74; // shows 37:00
  match.score = [2, 0];
  match.elapsed = 12.6;
  match.banner = { title: 'GOAL!', sub: 'Gold Harbour score' };
  match.lastScorer = 0;
  const scorer = setPlayer(match, 0, 'FW', PITCH.x + PITCH.width - 170, CY - 30, 1, 0, 58);
  setPlayer(match, 0, 'MF', PITCH.x + PITCH.width - 320, CY + 90, 1, 0, 71);
  setPlayer(match, 0, 'DF', CX - 120, CY - 170, 1, 0, 84);
  setPlayer(match, 0, 'DF', CX - 200, CY + 150, 1, 0, 88);
  setPlayer(match, 0, 'GK', PITCH.x + 40, CY, 1, 0, 100);
  setPlayer(match, 1, 'GK', PITCH.x + PITCH.width - 46, CY + 58, -1, 0, 100);
  setPlayer(match, 1, 'DF', PITCH.x + PITCH.width - 130, CY + 120, -1, 0, 77);
  setPlayer(match, 1, 'DF', PITCH.x + PITCH.width - 260, CY - 140, -1, 0, 80);
  setPlayer(match, 1, 'MF', CX + 180, CY + 40, -1, 0, 66);
  setPlayer(match, 1, 'FW', CX - 40, CY - 60, -1, 0, 74);
  for (const p of match.players) if (p.team === 0) p.celebrate = 3;
  placeBall(match.ball, PITCH.x + PITCH.width + 12, CY + 14);
  match.controlled = scorer;
}

// Full time: the card over the pitch — a match that ended, with its stats.
function shotFulltime(match) {
  match.state = 'fulltime';
  match.half = 2;
  match.clock = 90;
  match.score = [2, 1];
  match.elapsed = 20;
  match.stats = { shots: [7, 5], passes: [38, 31], possession: [96, 84] };
  match.banner = { title: 'FULL TIME', sub: 'Gold Harbour 2 - 1 Reef City' };
}

export const SHOTS = {
  kickoff: shotKickoff,
  attack: shotAttack,
  goal: shotGoal,
  fulltime: shotFulltime,
};

export function applyShot(match, name) {
  const scene = SHOTS[name];
  if (!scene) return false;
  scene(match);
  return true;
}
