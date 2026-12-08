// The ball: position, velocity, height (z) for lofted passes and shots,
// a sideways curve acceleration, and a spin that the renderer reads.
// A ball with an owner is dribbled; a loose ball rolls and can be claimed.

import { BALL, PITCH } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    z: 0, vx: 0, vy: 0, vz: 0,
    curve: 0,          // lateral acceleration (px/s^2), sign gives bend direction
    spin: 0,           // visual rotation
    owner: null,       // player object while dribbled
    flightTo: null,    // receiver a pass is travelling to (for AI runs + interceptions)
    lastTouch: null,   // team index that touched it last (corners / goal kicks)
    speed() { return Math.hypot(this.vx, this.vy); },
  };
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.curve = 0;
  ball.owner = null;
  ball.flightTo = null;
}

export function kickBall(ball, vx, vy, loft = 0, curve = 0) {
  ball.owner = null;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = loft;
  ball.curve = curve;
}

// Update a loose ball. Returns an event string when something the match
// must react to happens: 'goal-left' | 'goal-right' | 'out-left' | 'out-right'
// | 'out-top' | 'out-bottom' | 'post' | null. Goal lines are the left/right edges:
// a ball crossing inside the goal mouth is a goal, the posts themselves bounce.
export function updateBall(ball, dt) {
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.faceX * BALL.dribbleOffset;
    ball.y = o.y + o.faceY * BALL.dribbleOffset;
    ball.z = 0;
    ball.vx = o.vx;
    ball.vy = o.vy;
    ball.spin += dt * 6 * (o.moving ? 1 : 0.2);
    return null;
  }

  // Curve bends the flight sideways relative to travel direction.
  const speed = ball.speed();
  if (speed > 40 && ball.curve !== 0) {
    const nx = -ball.vy / speed;
    const ny = ball.vx / speed;
    ball.vx += nx * ball.curve * dt;
    ball.vy += ny * ball.curve * dt;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Height: loft rises then falls; a bouncing ball loses energy.
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 130 ? -ball.vz * 0.45 : 0;
      if (ball.vz === 0) ball.curve *= 0.4;
    }
  }

  const keep = Math.max(0, 1 - BALL.friction * dt * (ball.z > 0 ? 0.35 : 1));
  ball.vx *= keep;
  ball.vy *= keep;
  if (speed < 4 && ball.z === 0) { ball.vx = 0; ball.vy = 0; }
  ball.spin += dt * speed * 0.06;

  const top = PITCH.y;
  const bottom = PITCH.y + PITCH.height;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;
  const midY = PITCH.y + PITCH.height / 2;
  const inMouth = Math.abs(ball.y - midY) < PITCH.goalWidth / 2;

  // Posts: the two ends of the goal mouth bounce the ball back in.
  for (const gx of [left, right]) {
    for (const gy of [midY - PITCH.goalWidth / 2, midY + PITCH.goalWidth / 2]) {
      const d = Math.hypot(ball.x - gx, ball.y - gy);
      if (d < BALL.radius + 3 && ball.z < 26) {
        ball.vx = (gx === left ? Math.abs(ball.vx) : -Math.abs(ball.vx)) * 0.7;
        ball.x = gx + (gx === left ? BALL.radius + 4 : -BALL.radius - 4);
        return 'post';
      }
    }
  }

  // Crossing a goal line inside the mouth (and under the bar) is a goal;
  // crossing it anywhere else is a goal kick or a corner, which the match sorts out.
  if (ball.x < left) return inMouth && ball.z < 40 ? 'goal-left' : 'out-left';
  if (ball.x > right) return inMouth && ball.z < 40 ? 'goal-right' : 'out-right';
  if (ball.y < top) return 'out-top';
  if (ball.y > bottom) return 'out-bottom';
  return null;
}

// Shadow position: the ball's ground point; the renderer draws the ball
// itself lifted by z, so a rising shot visibly leaves its shadow.
export function ballShadow(ball) {
  return { x: ball.x, y: ball.y + ball.z * 0.35, lift: ball.z };
}
