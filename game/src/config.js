// EMBERCLASH — arena and tuning constants. One place for every number the
// fight, the stage and the HUD share, so a balance change is a one-line edit.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The floor the fighters stand on.
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = VIEW_W - 70;

// Physics.
export const GRAVITY = 0.9;
export const WALK_SPEED = 5.0;
export const JUMP_SPEED = 15.5;

// A match is best of 3 rounds; a round is 60 seconds.
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// Hitstop: frames the action freezes when a blow lands (feel, criterion 3).
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 8;
export const HITSTOP_SPECIAL = 6;

// Damage numbers.
export const DAMAGE_JAB = 6;
export const DAMAGE_HEAVY = 12;
export const DAMAGE_SPECIAL = 16;
export const DAMAGE_CHIP = 2; // blocked hits still sting a little

// How far each move reaches (pixels from the fighter's front edge).
export const REACH_JAB = 74;
export const REACH_HEAVY = 108;
export const REACH_SPECIAL = 900; // projectile flies across the arena

// Startup / active / recovery frames for each move. Jab is quick and short,
// heavy is slow and long, so the two moves play differently (criterion 2).
export const MOVE_FRAMES = {
  jab: { startup: 5, active: 4, recover: 9 },
  heavy: { startup: 12, active: 5, recover: 18 },
  special: { startup: 14, active: 3, recover: 22 },
};

export const PROJECTILE_SPEED = 11;
export const PROJECTILE_RADIUS = 14;

// Colours.
export const PYRA = {
  main: '#ff5a2a',
  dark: '#b3270e',
  glow: '#ffb347',
  hair: '#ff8c1a',
  skin: '#f2c19b',
  pants: '#3a2a4d',
};
export const GLACIA = {
  main: '#37c8f5',
  dark: '#0e6db3',
  glow: '#bfefff',
  hair: '#d8f4ff',
  skin: '#e8f6ff',
  pants: '#1d3a5f',
};
