// Synthesised sound with WebAudio: no audio files, nothing loaded.
// A kick thump, a referee whistle, a post "ping" and a crowd that swells
// when the ball crosses the line. The crowd bed is filtered noise, looped quietly.

let ctx = null;
let master = null;
let crowdGain = null;
let muted = false;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startCrowdBed();
}

function startCrowdBed() {
  const seconds = 2;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown-ish murmur
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.05;
  source.connect(filter).connect(crowdGain).connect(master);
  source.start();
}

function tone(freqFrom, freqTo, seconds, type, volume, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

export function playKick(power = 0.5) {
  tone(150 + power * 60, 55, 0.09, 'sine', 0.25 + power * 0.2);
}

export function playWhistle(times = 1) {
  for (let i = 0; i < times; i++) tone(2350, 2250, i === times - 1 ? 0.5 : 0.16, 'square', 0.06, i * 0.24);
}

export function playPostPing() {
  tone(1240, 1180, 0.35, 'triangle', 0.22);
}

export function playCrowdGoal() {
  if (!ctx || muted || !crowdGain) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
  crowdGain.gain.linearRampToValueAtTime(0.34, t + 0.18);
  crowdGain.gain.exponentialRampToValueAtTime(0.05, t + 3.4);
  tone(523, 523, 0.5, 'triangle', 0.05, 0.05);
  tone(659, 659, 0.5, 'triangle', 0.05, 0.12);
  tone(784, 784, 0.7, 'triangle', 0.06, 0.2);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}
