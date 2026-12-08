// Actions with the ball: passing that leads a running team-mate, shooting
// that rises and bends, tackling, and claiming a loose ball. Both the human
// team and the AI team act through these same functions.

import { BALL, PITCH, PLAYER } from './config.js';
import { kickBall } from './ball.js';
import { dist } from './players.js';
import { playKick, playPostPing } from './audio.js';

export function attackedGoalX(match, team) {
  return match.attackDir[team] === 1 ? PITCH.x + PITCH.width : PITCH.x;
}

export function goalCentreY() {
  return PITCH.y + PITCH.height / 2;
}

// Pass to a team-mate: the ball is led ahead of his run, travels flat when
// short and lifts a little when long, and is marked as flying to him so he
// runs to meet it and opponents can step in.
export function passBall(match, passer, receiver) {
  const ball = match.ball;
  const lead = 0.34;
  const tx = receiver.x + receiver.vx * lead;
  const ty = receiver.y + receiver.vy * lead;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.max(24, Math.hypot(dx, dy));
  const speed = Math.min(BALL.passSpeed + d * 0.55, 640);
  const loft = d > 240 ? 190 : d > 130 ? 80 : 0;
  kickBall(ball, (dx / d) * speed, (dy / d) * speed, loft, 0);
  ball.flightTo = receiver;
  ball.lastTouch = passer.team;
  match.stats.passes[passer.team]++;
  playKick(0.35);
}

// Shoot at the goal the shooter's team attacks: aim inside a post, farther
// corner the wider the angle; longer shots rise more and bend.
export function shootBall(match, shooter) {
  const ball = match.ball;
  const gx = attackedGoalX(match, shooter.team);
  const midY = goalCentreY();
  const halfMouth = PITCH.goalWidth / 2 - 12;
  const aimY = midY + (shooter.y < midY ? halfMouth : -halfMouth) * 0.82;
  const dx = gx - ball.x;
  const dy = aimY - ball.y;
  const d = Math.max(40, Math.hypot(dx, dy));
  const speed = Math.min(BALL.shotSpeed, 380 + d * 0.9);
  const loft = d > 260 ? 320 : d > 150 ? 210 : 120;
  const bend = (shooter.y < midY ? 1 : -1) * Math.min(BALL.maxCurve, d * 0.55);
  kickBall(ball, (dx / d) * speed, (dy / d) * speed, loft, bend);
  ball.flightTo = null;
  ball.lastTouch = shooter.team;
  match.stats.shots[shooter.team]++;
  playKick(0.9);
}

// A defending player's lunge: close and fresh legs win the ball loose;
// a mistimed lunge leaves the tackler on the floor for a beat.
export function tryTackle(match, tackler) {
  if (tackler.tackleCooldown > 0 || tackler.stun > 0) return false;
  tackler.tackleCooldown = PLAYER.tackleCooldownSeconds;
  const ball = match.ball;
  const owner = ball.owner;
  if (!owner || owner.team === tackler.team) return false;
  if (dist(tackler, owner) > PLAYER.tackleRange + 8) return false;
  const freshLegs = 0.45 + 0.55 * (tackler.stamina / PLAYER.staminaMax);
  if (dist(tackler, owner) < PLAYER.tackleRange * freshLegs + 10) {
    kickBall(ball, tackler.faceX * 130, tackler.faceY * 130, 0, 0);
    ball.lastTouch = tackler.team;
    owner.stun = 0.45;
    playKick(0.5);
    return true;
  }
  tackler.stun = 0.35;
  return false;
}

// Whoever gets a boot to a loose ball first owns it. A pass's receiver is
// favoured; anyone else must be close and the ball must be playable height.
export function claimLooseBall(match) {
  const ball = match.ball;
  if (ball.owner || ball.z > 24) return;
  const speed = ball.speed();
  for (const p of match.players) {
    if (p.stun > 0) continue;
    const reach = PLAYER.radius + BALL.radius + (p === ball.flightTo ? 9 : 3);
    if (dist(p, ball) > reach) continue;
    const isReceiver = p === ball.flightTo;
    if (!isReceiver && speed > 430) continue;      // a driven ball skips past
    if (!isReceiver && ball.flightTo && ball.flightTo.team !== p.team && speed > 200) {
      // interception: possible, but the receiver is favoured while it travels
      if (dist(p, ball) > reach - 5) continue;
    }
    ball.owner = p;
    ball.flightTo = null;
    ball.vx = 0;
    ball.vy = 0;
    p.decide = 0.55; // a receiver holds the ball a beat before moving it on
    return;
  }
}

// The keeper's save: a ball arriving fast inside his box is punched clear
// toward the nearest wing; a slow one is gathered in.
export function keeperHandle(match, keeper) {
  const ball = match.ball;
  if (ball.owner || ball.z > 44) return false;
  if (dist(keeper, ball) > PLAYER.radius + BALL.radius + 10) return false;
  const speed = ball.speed();
  if (speed > 260) {
    const wingY = ball.y < goalCentreY() ? PITCH.y + 40 : PITCH.y + PITCH.height - 40;
    const dirX = match.attackDir[keeper.team] === 1 ? 1 : -1;
    kickBall(ball, dirX * 330, (wingY - ball.y) * 2.2, 150, 0);
    ball.lastTouch = keeper.team;
    playPostPing();
    return true;
  }
  ball.owner = keeper;
  ball.flightTo = null;
  return true;
}
