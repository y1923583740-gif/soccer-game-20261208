// The match itself: states (title, kickoff, play, goal, restart, halftime,
// fulltime), the clock, the score, restarts, and the human's control —
// steering the gold player nearest the ball, passing with J, shooting
// with K, sprinting with L, tackling with J when defending.

import { MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { makeBall, placeBall, updateBall } from './ball.js';
import { dist, moveFree, nearestOf, resetToFormation, makeSquad } from './players.js';
import { claimLooseBall, passBall, shootBall, tryTackle } from './actions.js';
import { updateAI } from './ai.js';
import * as input from './input.js';
import { playCrowdGoal, playPostPing, playWhistle, toggleMute } from './audio.js';

export function createMatch() {
  const players = [...makeSquad(0), ...makeSquad(1)];
  const match = {
    state: 'title',
    stateTime: 0,
    elapsed: 0,
    half: 1,
    clock: 0,
    score: [0, 0],
    attackDir: [1, -1], // per team: +1 attacks the right goal
    players,
    ball: makeBall(),
    controlled: null,
    banner: null,       // { title, sub } shown centre-pitch
    lastScorer: -1,
    stats: { shots: [0, 0], passes: [0, 0], possession: [0, 0] },
    muted: false,
  };
  resetToFormation(players, match.attackDir);
  match.controlled = players[3];
  return match;
}

export function startMatch(match) {
  match.score = [0, 0];
  match.stats = { shots: [0, 0], passes: [0, 0], possession: [0, 0] };
  match.half = 1;
  match.attackDir = [1, -1];
  for (const p of match.players) p.stamina = PLAYER.staminaMax;
  setupKickoff(match, 0);
  playWhistle(1);
}

function setupKickoff(match, teamWithBall) {
  resetToFormation(match.players, match.attackDir);
  placeBall(match.ball, PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2);
  const taker = match.players.find((p) => p.team === teamWithBall && p.role === 'MF');
  match.ball.owner = taker;
  match.state = 'kickoff';
  match.stateTime = 1.1;
  match.banner = null;
  pickControlled(match);
}

function pickControlled(match) {
  const ball = match.ball;
  if (ball.owner && ball.owner.team === 0) { match.controlled = ball.owner; return; }
  const candidate = nearestOf(match.players, ball, (p) => p.team === 0 && !p.isKeeper);
  const current = match.controlled;
  if (!current || current.team !== 0 || current.isKeeper) { match.controlled = candidate; return; }
  if (ball.owner && ball.owner.team === 0) { match.controlled = ball.owner; return; }
  if (candidate && candidate !== current && dist(candidate, ball) + PLAYER.controlSwitchHysteresis < dist(current, ball)) {
    match.controlled = candidate;
  }
}

function clockText(match) {
  const shown = Math.min(MATCH.minutesPerHalf, Math.floor((match.clock / MATCH.halfSeconds) * MATCH.minutesPerHalf));
  const secs = Math.floor(((match.clock / MATCH.halfSeconds) * MATCH.minutesPerHalf - shown) * 60);
  return `${String(shown).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function scoreboardText(match) {
  return {
    home: TEAMS[0].short, away: TEAMS[1].short,
    score: `${match.score[0]} - ${match.score[1]}`,
    clock: clockText(match),
    half: match.half === 1 ? '1ST' : '2ND',
  };
}

function onGoal(match, side) {
  // side 'goal-left': the ball entered the left goal, so the team attacking left scores.
  const scorer = match.attackDir[0] === (side === 'goal-left' ? -1 : 1) ? 0 : 1;
  match.score[scorer]++;
  match.lastScorer = scorer;
  match.state = 'goal';
  match.stateTime = MATCH.goalCelebrationSeconds;
  match.banner = { title: 'GOAL!', sub: `${TEAMS[scorer].name} score` };
  for (const p of match.players) if (p.team === scorer) p.celebrate = MATCH.goalCelebrationSeconds;
  playCrowdGoal();
  playWhistle(1);
}

function onOut(match, side) {
  const ball = match.ball;
  const midY = PITCH.y + PITCH.height / 2;
  const defendingLeft = match.attackDir[0] === 1 ? 0 : 1; // team whose goal is on the left
  const attackingLeft = 1 - defendingLeft;
  const restart = (team, x, y, takerFilter) => {
    placeBall(ball, x, y);
    const taker = nearestOf(match.players, ball, takerFilter || ((p) => p.team === team && !p.isKeeper));
    if (taker) { taker.x = x - match.attackDir[team] * 6; taker.y = y; ball.owner = taker; }
    match.state = 'restart';
    match.stateTime = MATCH.restartSeconds;
  };
  if (side === 'out-left' || side === 'out-right') {
    const attackTeam = side === 'out-left' ? attackingLeft : defendingLeft;
    const defendTeam = 1 - attackTeam;
    const gx = side === 'out-left' ? PITCH.x : PITCH.x + PITCH.width;
    if (ball.lastTouch === attackTeam) {
      // Goal kick: the defending keeper restarts from his box.
      match.banner = { title: 'GOAL KICK', sub: TEAMS[defendTeam].name };
      const keeper = match.players.find((p) => p.team === defendTeam && p.isKeeper);
      placeBall(ball, gx + (side === 'out-left' ? 60 : -60), midY + (ball.y < midY ? -40 : 40));
      if (keeper) { keeper.x = ball.x; keeper.y = ball.y; ball.owner = keeper; }
      match.state = 'restart';
      match.stateTime = MATCH.restartSeconds;
    } else {
      match.banner = { title: 'CORNER', sub: TEAMS[attackTeam].name };
      const cy = ball.y < midY ? PITCH.y + 12 : PITCH.y + PITCH.height - 12;
      restart(attackTeam, gx + (side === 'out-left' ? 12 : -12), cy);
    }
    return;
  }
  // Throw-in on the long sides: the team that did not touch it last takes it.
  const team = ball.lastTouch === 0 ? 1 : 0;
  const y = side === 'out-top' ? PITCH.y + 6 : PITCH.y + PITCH.height - 6;
  const x = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.width - 30, ball.x));
  match.banner = { title: 'THROW-IN', sub: TEAMS[team].name };
  restart(team, x, y);
}

function updateTimers(match, dt) {
  for (const p of match.players) {
    p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.celebrate = Math.max(0, p.celebrate - dt);
    p.hasBall = match.ball.owner === p;
  }
}

function updateHuman(match, dt) {
  const me = match.controlled;
  if (!me || me.stun > 0) return;
  const mv = input.moveVector();
  const sprint = input.held('KeyL', 'ShiftLeft', 'ShiftRight');
  moveFree(me, mv.x, mv.y, dt, sprint);
  if (match.ball.owner === me) {
    if (input.pressed('KeyJ', 'KeyZ')) {
      const target = bestPassTarget(match, me, mv);
      if (target) passBall(match, me, target);
    } else if (input.pressed('KeyK', 'KeyX')) {
      shootBall(match, me);
    }
  } else if (input.pressed('KeyJ', 'KeyZ')) {
    if (!tryTackle(match, me)) {
      // No tackle in range: J also calls for the ball — switch to the nearest man.
      match.controlled = nearestOf(match.players, match.ball, (p) => p.team === 0 && !p.isKeeper) || me;
    }
  }
}

// The pass goes to the team-mate best aligned with where the player is
// pointing (or moving); with no direction held, the most forward open man.
export function bestPassTarget(match, passer, mv) {
  const mates = match.players.filter((p) => p.team === passer.team && p !== passer && !p.isKeeper);
  const dirX = mv.x !== 0 || mv.y !== 0 ? mv.x : passer.faceX;
  const dirY = mv.x !== 0 || mv.y !== 0 ? mv.y : passer.faceY;
  const len = Math.hypot(dirX, dirY) || 1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const d = Math.hypot(dx, dy) || 1;
    const alignment = (dx / d) * (dirX / len) + (dy / d) * (dirY / len);
    const score = alignment * 100 - d * 0.12;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export function updateMatch(match, dt) {
  match.elapsed += dt;
  if (input.pressed('KeyM')) match.muted = toggleMute();

  switch (match.state) {
    case 'title': {
      if (input.pressed('Enter')) startMatch(match);
      return;
    }
    case 'fulltime': {
      updateTimers(match, dt);
      if (input.pressed('Enter')) { match.state = 'title'; resetToFormation(match.players, match.attackDir); placeBall(match.ball, PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2); }
      return;
    }
    case 'kickoff': {
      match.stateTime -= dt;
      updateTimers(match, dt);
      if (match.stateTime <= 0) match.state = 'play';
      return;
    }
    case 'halftime': {
      match.stateTime -= dt;
      updateTimers(match, dt);
      if (match.stateTime <= 0) {
        match.half = 2;
        match.clock = 0;
        match.attackDir = [-match.attackDir[0], -match.attackDir[1]];
        for (const p of match.players) p.stamina = Math.min(PLAYER.staminaMax, p.stamina + 45);
        setupKickoff(match, 1);
      }
      return;
    }
    case 'goal': {
      match.stateTime -= dt;
      updateTimers(match, dt);
      updateBall(match.ball, dt);
      if (match.stateTime <= 0) {
        match.banner = null;
        setupKickoff(match, 1 - match.lastScorer);
      }
      return;
    }
    case 'restart': {
      match.stateTime -= dt;
      updateTimers(match, dt);
      updateAI(match, dt);
      pickControlled(match);
      if (match.stateTime <= 0) { match.state = 'play'; match.banner = null; }
      return;
    }
    case 'play': {
      match.clock += dt;
      if (match.ball.owner) match.stats.possession[match.ball.owner.team] += dt;
      pickControlled(match);
      updateHuman(match, dt);
      updateAI(match, dt);
      claimLooseBall(match);
      const event = updateBall(match.ball, dt);
      updateTimers(match, dt);
      if (event === 'post') playPostPing();
      if (event === 'goal-left' || event === 'goal-right') { onGoal(match, event); return; }
      if (event && event.startsWith('out-')) { onOut(match, event); return; }
      if (match.clock >= MATCH.halfSeconds) {
        if (match.half === 1) {
          match.state = 'halftime';
          match.stateTime = MATCH.halftimeSeconds;
          match.banner = { title: 'HALF TIME', sub: `${TEAMS[0].short} ${match.score[0]} - ${match.score[1]} ${TEAMS[1].short}` };
          playWhistle(2);
        } else {
          match.state = 'fulltime';
          match.banner = { title: 'FULL TIME', sub: `${TEAMS[0].name} ${match.score[0]} - ${match.score[1]} ${TEAMS[1].name}` };
          playWhistle(3);
        }
      }
      return;
    }
    default:
      return;
  }
}
