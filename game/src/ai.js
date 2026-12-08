// Team behaviour: support runs that reward shaping a move, pressing that
// hunts the ball carrier, a keeper who guards his line, and an away team
// that dribbles, passes under pressure and shoots when the goal opens up.
// The human's team-mates are run from here too; only the controlled player
// is steered by the keyboard (see match.js).

import { PITCH, PLAYER } from './config.js';
import { dist, moveToward, nearestOf, spotPosition } from './players.js';
import { attackedGoalX, goalCentreY, keeperHandle, passBall, shootBall, tryTackle } from './actions.js';

function goalX(match, team) { return attackedGoalX(match, team); }
function ownGoalX(match, team) { return match.attackDir[team] === 1 ? PITCH.x : PITCH.x + PITCH.width; }

function inOwnBox(match, p) {
  const gx = ownGoalX(match, p.team);
  const nearLine = Math.abs(p.x - gx) < PITCH.boxWidth;
  return nearLine && Math.abs(p.y - goalCentreY()) < PITCH.boxHeight / 2;
}

// Where a player should be when his team has the ball: push up toward the
// attack, spread wide, and give the carrier an option ahead of the ball.
function supportSpot(match, p) {
  const base = spotPosition(p, match.attackDir[p.team]);
  const ball = match.ball;
  let x = base.x + (ball.x - (PITCH.x + PITCH.width / 2)) * 0.22;
  let y = base.y + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.14;
  if (p.role === 'FW') { x += match.attackDir[p.team] * 66; }
  if (p.role === 'MF') { y += (p.id % 2 === 0 ? -34 : 34); }
  return { x, y };
}

// Where a player should be without the ball: goal-side, in shape, with the
// nearest man stepping out to press.
function defensiveSpot(match, p) {
  const base = spotPosition(p, match.attackDir[p.team]);
  const ball = match.ball;
  return {
    x: base.x + (ball.x - (PITCH.x + PITCH.width / 2)) * 0.3,
    y: base.y + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.3,
  };
}

function updateKeeper(match, keeper, dt) {
  const ball = match.ball;
  const gx = ownGoalX(match, keeper.team);
  const midY = goalCentreY();
  const dirOut = match.attackDir[keeper.team] === 1 ? 1 : -1;
  // Guard the line: track the ball's height across the goal, a step out.
  const targetY = midY + Math.max(-52, Math.min(52, (ball.y - midY) * 0.48));
  const targetX = gx + dirOut * 20;
  const threat = Math.abs(ball.x - gx) < 240 && ball.speed() > 60 && !ball.owner;
  moveToward(keeper, threat ? ball.x * 0.25 + targetX * 0.75 : targetX, threat ? ball.y : targetY, dt, { sprint: threat });
  if (Math.abs(ball.x - gx) < PITCH.boxWidth + 26 && Math.abs(ball.y - midY) < PITCH.boxHeight / 2 + 20) {
    keeperHandle(match, keeper);
  }
  // A keeper with the ball launches it upfield to the furthest team-mate.
  if (ball.owner === keeper) {
    keeper.holdTime = (keeper.holdTime || 0) + dt;
    if (keeper.holdTime > 0.9) {
      keeper.holdTime = 0;
      const mates = match.players.filter((q) => q.team === keeper.team && q !== keeper);
      const target = mates.reduce((a, b) => (Math.abs(b.x - goalX(match, keeper.team)) < Math.abs(a.x - goalX(match, keeper.team)) ? b : a));
      passBall(match, keeper, target);
    }
  }
}

function updateOutfield(match, p, dt) {
  const ball = match.ball;
  const myBall = ball.owner && ball.owner.team === p.team;
  const theirBall = ball.owner && ball.owner.team !== p.team;

  if (p.isKeeper) { updateKeeper(match, p, dt); return; }

  // A pass is coming to me: run to meet it.
  if (!ball.owner && ball.flightTo === p) {
    moveToward(p, ball.x + ball.vx * 0.22, ball.y + ball.vy * 0.22, dt, { sprint: dist(p, ball) > 90 });
    return;
  }

  // Loose ball: the closest man on each side goes for it, the rest hold shape.
  if (!ball.owner) {
    const closest = nearestOf(match.players, ball, (q) => q.team === p.team && !q.isKeeper);
    if (closest === p) {
      moveToward(p, ball.x, ball.y, dt, { sprint: dist(p, ball) > 70 });
      return;
    }
    const spot = defensiveSpot(match, p);
    moveToward(p, spot.x, spot.y, dt, {});
    return;
  }

  if (myBall) {
    if (ball.owner === p) { updateCarrier(match, p, dt); return; }
    const spot = supportSpot(match, p);
    const d = dist(p, spot);
    moveToward(p, spot.x, spot.y, dt, { sprint: d > 120 });
    return;
  }

  if (theirBall) {
    // Pressing: nearest man hunts the carrier and tries a tackle in range;
    // the second man cuts the passing lane to the carrier's best option.
    const presser = nearestOf(match.players, ball.owner, (q) => q.team === p.team && !q.isKeeper);
    if (presser === p) {
      moveToward(p, ball.owner.x, ball.owner.y, dt, { sprint: dist(p, ball.owner) > 60 });
      if (dist(p, ball.owner) < PLAYER.tackleRange + 6) tryTackle(match, p);
      return;
    }
    const spot = defensiveSpot(match, p);
    moveToward(p, spot.x, spot.y, dt, { sprint: dist(p, spot) > 150 });
  }
}

// Decisions for a computer-controlled carrier (the whole away team, and no
// one on the human's team — the human passes and shoots himself).
function updateCarrier(match, p, dt) {
  const ball = match.ball;
  const gx = goalX(match, p.team);
  const midY = goalCentreY();
  const distGoal = Math.abs(gx - p.x);
  p.decide = (p.decide || 0) - dt;

  // Shoot when the goal is close and the angle is not hopeless.
  if (distGoal < 300 && Math.abs(p.y - midY) < 205 && p.decide <= 0) {
    shootBall(match, p);
    p.decide = 0.8;
    return;
  }
  // Pressed: move it on at once. Unpressed: only when a mate is clearly
  // better placed — otherwise keep dribbling and think again shortly.
  const pressure = nearestOf(match.players, p, (q) => q.team !== p.team && !q.isKeeper);
  const pressed = pressure && dist(pressure, p) < 74;
  if (p.decide <= 0 && (pressed || Math.random() < 0.4)) {
    const mates = match.players.filter((q) => q.team === p.team && q !== p && !q.isKeeper);
    let best = null;
    let bestScore = -Infinity;
    for (const m of mates) {
      const forward = (m.x - p.x) * match.attackDir[p.team];
      const open = nearestOf(match.players, m, (q) => q.team !== p.team) ;
      const openDist = open ? dist(open, m) : 60;
      const score = forward * 0.8 + openDist - dist(p, m) * 0.25;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (best && (pressed || bestScore > -30)) {
      passBall(match, p, best);
      p.decide = 0.7 + Math.random() * 0.5;
      return;
    }
  }
  if (p.decide <= 0) p.decide = 0.4;
  // Otherwise dribble at the goal, veering away from the nearest opponent.
  let ty = midY + (p.y - midY) * 0.55;
  if (pressure && dist(pressure, p) < 90) ty = p.y + (p.y < pressure.y ? -70 : 70);
  moveToward(p, gx, ty, dt, { sprint: distGoal > 200 && p.stamina > 30, speedScale: PLAYER.aiSpeedScale });
  p.hasBall = true;
}

export function updateAI(match, dt) {
  for (const p of match.players) {
    if (p === match.controlled) continue;
    if (p.stun > 0) { p.moving = false; continue; }
    if (p.celebrate > 0) continue;
    updateOutfield(match, p, dt);
  }
}

export { inOwnBox };
