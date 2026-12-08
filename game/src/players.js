// Players: the squad factory, formation spots, movement with stamina,
// and the small helpers every other system shares (distances, facing).

import { FORMATION, PITCH, PLAYER, TEAMS } from './config.js';

let nextId = 1;

export function makeSquad(teamIndex) {
  const team = TEAMS[teamIndex];
  return FORMATION.map((spot, i) => ({
    id: nextId++,
    team: teamIndex,
    index: i,
    role: spot.role,
    isKeeper: spot.role === 'GK',
    home: spot,               // formation spot (fractions, for a team attacking +x)
    x: 0, y: 0, vx: 0, vy: 0,
    faceX: teamIndex === 0 ? 1 : -1, faceY: 0,
    moving: false,
    sprinting: false,
    stamina: PLAYER.staminaMax,
    tackleCooldown: 0,
    stun: 0,                  // brief pause after being tackled
    celebrate: 0,             // seconds of goal celebration left
    runPhase: Math.random() * Math.PI * 2, // leg-swing phase for the renderer
  }));
}

// World position of a formation spot for a team, given which way it attacks
// this half (attackDir = +1 attacks the right goal, -1 the left goal).
export function spotPosition(player, attackDir) {
  const fx = attackDir === 1 ? player.home.x : 1 - player.home.x;
  const fy = attackDir === 1 ? player.home.y : 1 - player.home.y;
  return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + fy * PITCH.height };
}

export function resetToFormation(players, attackDirs) {
  for (const p of players) {
    const pos = spotPosition(p, attackDirs[p.team]);
    p.x = pos.x;
    p.y = pos.y;
    p.vx = 0;
    p.vy = 0;
    p.faceX = attackDirs[p.team];
    p.faceY = 0;
    p.stun = 0;
    p.celebrate = 0;
    p.tackleCooldown = 0;
  }
}

// Steer a player toward a target at a speed; stamina decides how fast
// sprinting really is, and drains while it lasts.
export function moveToward(p, tx, ty, dt, { sprint = false, speedScale = 1 } = {}) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  const wantSprint = sprint && p.stamina > 4 && dist > 26;
  const tired = PLAYER.tiredFloor + (1 - PLAYER.tiredFloor) * (p.stamina / PLAYER.staminaMax);
  const top = (wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * tired * speedScale;
  if (dist < 3) {
    p.vx = 0; p.vy = 0; p.moving = false; p.sprinting = false;
    regain(p, dt);
    return;
  }
  const step = Math.min(dist, top * dt);
  p.vx = (dx / dist) * (step / dt);
  p.vy = (dy / dist) * (step / dt);
  p.x += (dx / dist) * step;
  p.y += (dy / dist) * step;
  p.faceX = dx / dist;
  p.faceY = dy / dist;
  p.moving = true;
  p.sprinting = wantSprint;
  p.runPhase += dt * (wantSprint ? 13 : 9);
  if (wantSprint) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrainPerSecond * dt);
  else regain(p, dt);
  clampToPitch(p);
}

function regain(p, dt) {
  p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.recoverPerSecond * dt);
}

// Free movement for the human-controlled player: velocity straight from input.
export function moveFree(p, vx, vy, dt, sprint) {
  const tired = PLAYER.tiredFloor + (1 - PLAYER.tiredFloor) * (p.stamina / PLAYER.staminaMax);
  const top = (sprint && p.stamina > 4 ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * tired;
  const len = Math.hypot(vx, vy);
  if (len < 0.01) {
    p.vx = 0; p.vy = 0; p.moving = false; p.sprinting = false;
    regain(p, dt);
    return;
  }
  const nx = vx / len;
  const ny = vy / len;
  const hasBallScale = p.hasBall ? PLAYER.dribbleSpeed / PLAYER.walkSpeed : 1;
  const speed = top * hasBallScale;
  p.vx = nx * speed;
  p.vy = ny * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.faceX = nx;
  p.faceY = ny;
  p.moving = true;
  p.sprinting = sprint && p.stamina > 4;
  p.runPhase += dt * (p.sprinting ? 13 : 9);
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrainPerSecond * dt);
  else regain(p, dt);
  clampToPitch(p);
}

export function clampToPitch(p) {
  p.x = Math.max(PITCH.x + 8, Math.min(PITCH.x + PITCH.width - 8, p.x));
  p.y = Math.max(PITCH.y + 8, Math.min(PITCH.y + PITCH.height - 8, p.y));
}

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function nearestOf(players, point, filter = () => true) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (!filter(p)) continue;
    const d = dist(p, point);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
