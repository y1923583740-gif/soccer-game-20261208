// Everything the eye sees: the striped pitch and its markings, both goals,
// the stands and their crowd, the players in readable kits, the ball with
// its shadow, the scoreboard with clock and stamina, goal confetti and
// the title / full-time cards. Pure canvas, no images, no fonts to load.

import { BALL, CROWD, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { ballShadow } from './ball.js';
import { makeRng, pick } from './random.js';
import { scoreboardText } from './match.js';

// The crowd is laid out once with a fixed seed: the same faces every match.
const crowd = [];
{
  const rng = makeRng(20261208);
  const regions = [
    { x: 10, y: 70, w: VIEW.width - 20, h: 40 },                    // top stand
    { x: 10, y: VIEW.height - 46, w: VIEW.width - 20, h: 38 },      // bottom stand
    { x: 8, y: 118, w: 62, h: PITCH.height },                        // left stand
    { x: VIEW.width - 70, y: 118, w: 62, h: PITCH.height },          // right stand
  ];
  for (const r of regions) {
    const n = Math.floor((r.w * r.h) / 210);
    for (let i = 0; i < n; i++) {
      crowd.push({
        x: r.x + rng() * r.w, y: r.y + rng() * r.h,
        colour: pick(rng, CROWD.colours), phase: rng() * Math.PI * 2,
      });
    }
  }
}

function crowdExcitement(match) {
  if (match.state === 'goal') return 1;
  if (match.state === 'fulltime' || match.state === 'halftime') return 0.65;
  const nearGoal = Math.min(Math.abs(match.ball.x - PITCH.x), Math.abs(match.ball.x - (PITCH.x + PITCH.width)));
  return nearGoal < 210 ? 0.5 : 0.16;
}

function drawStands(ctx, match) {
  ctx.fillStyle = '#232733';
  ctx.fillRect(0, 64, VIEW.width, VIEW.height - 64);
  const energy = crowdExcitement(match);
  for (const fan of crowd) {
    const jump = energy * Math.max(0, Math.sin(match.elapsed * 9 + fan.phase)) * 4.5;
    ctx.fillStyle = fan.colour;
    ctx.fillRect(fan.x, fan.y - jump, 3.4, 3.4);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★  LANTERN HARBOUR CUP  ★', VIEW.width / 2, 92);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('WASD / ARROWS move · J pass / tackle · K shoot · L sprint · M mute', VIEW.width / 2, VIEW.height - 14);
}

function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  // Mowing stripes along the length of the pitch.
  const bands = 14;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#359145';
    ctx.fillRect(x + (width / bands) * i, y, width / bands + 1, height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, width, height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, PITCH.centreRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Boxes, spots and corner arcs at both ends.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? x : x + width;
    ctx.strokeRect(
      dir === 1 ? gx : gx - PITCH.boxWidth, y + height / 2 - PITCH.boxHeight / 2,
      PITCH.boxWidth, PITCH.boxHeight,
    );
    ctx.strokeRect(
      dir === 1 ? gx : gx - PITCH.smallBoxWidth, y + height / 2 - PITCH.smallBoxHeight / 2,
      PITCH.smallBoxWidth, PITCH.smallBoxHeight,
    );
    ctx.beginPath();
    ctx.arc(gx + dir * PITCH.spotFromGoal, y + height / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [cx, cy, a0] of [[x, y, 0], [x + width, y, Math.PI / 2], [x + width, y + height, Math.PI], [x, y + height, -Math.PI / 2]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, PITCH.cornerRadius, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.height / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? -1 : 1;
    // Net box behind the line.
    ctx.fillStyle = 'rgba(240,244,248,0.28)';
    ctx.fillRect(dir === -1 ? gx - PITCH.goalDepth : gx, midY - PITCH.goalWidth / 2, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * (PITCH.goalDepth / 4) * i, midY - PITCH.goalWidth / 2);
      ctx.lineTo(gx + dir * (PITCH.goalDepth / 4) * i, midY + PITCH.goalWidth / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(dir === -1 ? gx - PITCH.goalDepth : gx, midY - PITCH.goalWidth / 2, PITCH.goalDepth, PITCH.goalWidth);
    // Posts.
    ctx.fillStyle = '#ffffff';
    for (const py of [midY - PITCH.goalWidth / 2, midY + PITCH.goalWidth / 2]) {
      ctx.beginPath();
      ctx.arc(gx, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayer(ctx, match, p) {
  const team = TEAMS[p.team];
  const bounce = p.celebrate > 0 ? Math.abs(Math.sin(match.elapsed * 10 + p.id)) * 7 : 0;
  const px = p.x;
  const py = p.y - bounce;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs: two studs swinging with the run phase while moving.
  ctx.fillStyle = '#20242c';
  const swing = p.moving ? Math.sin(p.runPhase) * 6 : 0;
  ctx.fillRect(px - 6 + swing * 0.4, py + 8, 4.5, 6);
  ctx.fillRect(px + 2 - swing * 0.4, py + 8, 4.5, 6);
  // Body: shirt with a contrasting chest band; the keeper wears his own colour.
  ctx.fillStyle = p.isKeeper ? team.keeper : team.shirt;
  ctx.beginPath();
  ctx.arc(px, py, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.isKeeper ? 'rgba(0,0,0,0.25)' : team.shirtStripe;
  ctx.fillRect(px - PLAYER.radius, py - 3.5, PLAYER.radius * 2, 7);
  // Head.
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(px + p.faceX * 3, py - 2 + p.faceY * 3, 5.6, 0, Math.PI * 2);
  ctx.fill();
  // The controlled player: a bright ring, a marker, and his stamina bar.
  if (match.controlled === p && (match.state === 'play' || match.state === 'restart' || match.state === 'kickoff')) {
    ctx.strokeStyle = '#ffe74a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, PLAYER.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe74a';
    ctx.beginPath();
    ctx.moveTo(px - 6, py - PLAYER.radius - 15);
    ctx.lineTo(px + 6, py - PLAYER.radius - 15);
    ctx.lineTo(px, py - PLAYER.radius - 8);
    ctx.closePath();
    ctx.fill();
  }
  // A slim stamina bar under every outfield player.
  if (!p.isKeeper) {
    const w = 26;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(px - w / 2, p.y + 17, w, 3.4);
    ctx.fillStyle = p.stamina > 45 ? '#7bc950' : p.stamina > 22 ? '#f2b01e' : '#e2543e';
    ctx.fillRect(px - w / 2, p.y + 17, (w * p.stamina) / 100, 3.4);
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  const shadow = ballShadow(ball);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(shadow.x, shadow.y + 6, BALL.radius + shadow.lift * 0.05, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - shadow.lift * 0.9;
  ctx.fillStyle = '#f7f7f2';
  ctx.beginPath();
  ctx.arc(bx, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a2e37';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#2a2e37';
  const rot = ball.spin;
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 4.6, by + Math.sin(a) * 4.6, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  ctx.fillStyle = '#141824';
  ctx.fillRect(0, 0, VIEW.width, 64);
  const board = scoreboardText(match);
  // Team chips.
  for (const [i, x] of [[0, 26], [1, VIEW.width - 26]]) {
    const team = TEAMS[i];
    ctx.fillStyle = team.shirt;
    ctx.fillRect(i === 0 ? x : x - 30, 17, 30, 30);
    ctx.fillStyle = '#141824';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(team.short, (i === 0 ? x : x - 30) + 15, 37);
  }
  ctx.fillStyle = '#f4f6f6';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[0].name, 68, 39);
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[1].name, VIEW.width - 68, 39);
  // Score and clock in the middle.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(board.score, VIEW.width / 2 - 58, 41);
  ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.fillStyle = '#ffe74a';
  ctx.fillText(board.clock, VIEW.width / 2 + 52, 40);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(board.half + ' HALF', VIEW.width / 2 + 52, 56);
  // The controlled player's stamina gauge, far left of the bar.
  const me = match.controlled;
  if (me) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('YOUR STAMINA', 330, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(330, 30, 130, 10);
    ctx.fillStyle = me.stamina > 45 ? '#7bc950' : me.stamina > 22 ? '#f2b01e' : '#e2543e';
    ctx.fillRect(330, 30, (130 * me.stamina) / 100, 10);
  }
}

function drawConfetti(ctx, match) {
  const palette = ['#f2b01e', '#12b5a5', '#e2543e', '#e8e3d8', '#3e6fb0', '#e87fa1'];
  for (let i = 0; i < 110; i++) {
    const fall = (match.elapsed * (120 + (i % 5) * 26) + i * 173) % (VIEW.height + 60);
    const sway = Math.sin(match.elapsed * 3 + i) * 16;
    ctx.save();
    ctx.translate(((i * 131) % VIEW.width) + sway, fall - 30);
    ctx.rotate(match.elapsed * (2 + (i % 3)) + i);
    ctx.fillStyle = palette[i % palette.length];
    ctx.fillRect(-4, -2.4, 8, 4.8);
    ctx.restore();
  }
}

function drawBanner(ctx, match, big) {
  if (!match.banner) return;
  const cx = VIEW.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  ctx.fillStyle = 'rgba(10,14,22,0.55)';
  const w = big ? 560 : 380;
  const h = big ? 128 : 84;
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `bold ${big ? 54 : 32}px system-ui, sans-serif`;
  ctx.fillText(match.banner.title, cx, cy + (big ? 6 : 2));
  ctx.font = `${big ? 20 : 15}px system-ui, sans-serif`;
  ctx.fillStyle = '#ffe74a';
  ctx.fillText(match.banner.sub, cx, cy + (big ? 42 : 30));
}

function drawTitleCard(ctx, match) {
  const cx = VIEW.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  ctx.fillStyle = 'rgba(10,14,22,0.66)';
  ctx.fillRect(cx - 330, cy - 150, 660, 300);
  ctx.strokeStyle = '#f2b01e';
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 330, cy - 150, 660, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2b01e';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText('LANTERN HARBOUR CUP', cx, cy - 84);
  ctx.fillStyle = '#f4f6f6';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Gold Harbour  vs  Reef City — five a side, two halves, one cup', cx, cy - 46);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('WASD / arrows — move        J — pass & tackle', cx, cy + 6);
  ctx.fillText('K — shoot        L / Shift — sprint (watch your stamina)', cx, cy + 34);
  ctx.fillText('Your player is ringed in yellow and switches to the man nearest the ball.', cx, cy + 62);
  ctx.fillStyle = '#ffe74a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER to kick off', cx, cy + 112);
}

function drawFullTimeCard(ctx, match) {
  const cx = VIEW.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(cx - 300, cy - 140, 600, 280);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 300, cy - 140, 600, 280);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('FULL TIME', cx, cy - 78);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short}  ${match.score[0]} - ${match.score[1]}  ${TEAMS[1].short}`, cx, cy - 30);
  const possTotal = match.stats.possession[0] + match.stats.possession[1] || 1;
  const poss = Math.round((match.stats.possession[0] / possTotal) * 100);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Shots  ${match.stats.shots[0]} - ${match.stats.shots[1]}`, cx, cy + 12);
  ctx.fillText(`Passes  ${match.stats.passes[0]} - ${match.stats.passes[1]}`, cx, cy + 40);
  ctx.fillText(`Possession  ${poss}% - ${100 - poss}%`, cx, cy + 68);
  const winner = match.score[0] === match.score[1] ? 'Honours shared at the harbour.'
    : `${TEAMS[match.score[0] > match.score[1] ? 0 : 1].name} take the cup!`;
  ctx.fillStyle = '#ffe74a';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(winner, cx, cy + 104);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press ENTER for the title screen', cx, cy + 130);
}

export function renderGame(ctx, match) {
  ctx.fillStyle = '#141824';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStands(ctx, match);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players in pitch order, then the ball above them when it is in the air.
  for (const p of match.players) drawPlayer(ctx, match, p);
  drawBall(ctx, match);
  drawScoreboard(ctx, match);
  if (match.state === 'goal') drawConfetti(ctx, match);
  if (match.state === 'goal' || match.state === 'halftime') drawBanner(ctx, match, true);
  else if (match.state === 'restart' || match.state === 'kickoff') drawBanner(ctx, match, false);
  if (match.state === 'title') drawTitleCard(ctx, match);
  if (match.state === 'fulltime') drawFullTimeCard(ctx, match);
}
