// Lantern Harbour Cup — tuning, pitch geometry and palette in one place.
// Everything else reads from here so the game's feel can be adjusted in one file.

export const VIEW = { width: 1280, height: 720 };

// The pitch is drawn inside a ring of stands. Play runs left to right.
export const PITCH = {
  x: 84, y: 118, width: 1112, height: 552,
  goalWidth: 132,          // mouth of each goal, centred on the goal line
  goalDepth: 26,           // how far the net box sticks out behind the line
  boxWidth: 168, boxHeight: 300,       // penalty box
  smallBoxWidth: 62, smallBoxHeight: 168, // six-yard box
  centreRadius: 78,
  cornerRadius: 14,
  spotFromGoal: 104,       // penalty spot distance from the goal line
};

export const MATCH = {
  halfSeconds: 90,         // real seconds per half; the clock shows 45 match minutes
  minutesPerHalf: 45,
  goalCelebrationSeconds: 3.6,
  restartSeconds: 1.4,
  halftimeSeconds: 3.0,
};

export const PLAYER = {
  radius: 13,
  walkSpeed: 168,
  sprintSpeed: 252,
  dribbleSpeed: 196,
  aiSpeedScale: 0.94,
  staminaMax: 100,
  sprintDrainPerSecond: 26,
  recoverPerSecond: 9,
  tiredFloor: 0.7,         // speed multiplier when fully spent
  tackleRange: 30,
  tackleCooldownSeconds: 0.8,
  controlSwitchHysteresis: 26, // a new player must be this much closer to take control
};

export const BALL = {
  radius: 8,
  friction: 0.42,          // velocity kept per second is (1 - friction*dt)-ish; see ball.js
  dribbleOffset: 17,
  passSpeed: 460,
  shotSpeed: 660,
  maxCurve: 260,           // lateral acceleration a curving shot can carry
  gravity: 1500,           // height fall for lofted balls
};

export const TEAMS = [
  {
    id: 'home', short: 'GLD', name: 'Gold Harbour',
    shirt: '#f2b01e', shirtStripe: '#173a5e', shorts: '#173a5e',
    socks: '#f2b01e', skin: '#e8b08a', keeper: '#37c978',
  },
  {
    id: 'away', short: 'REE', name: 'Reef City',
    shirt: '#12b5a5', shirtStripe: '#ffffff', shorts: '#f4f6f6',
    socks: '#12b5a5', skin: '#8a5a3b', keeper: '#e2543e',
  },
];

// Formation spots as fractions of pitch width/height for a team attacking +x.
// Roles: GK, DF, DF, MF, FW. The away team mirrors these.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'MF', x: 0.46, y: 0.50 },
  { role: 'FW', x: 0.66, y: 0.42 },
];

export const CROWD = {
  colours: ['#d94f30', '#f2b01e', '#12b5a5', '#e8e3d8', '#3e6fb0', '#e87fa1', '#7bc950'],
};
