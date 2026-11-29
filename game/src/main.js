// EMBERCLASH — the game loop and the match state machine. Title, intro,
// fight, round end, match end: each phase has one job, and the loop only
// advances the phase it is in. Shot mode (?shot=) freezes one posed frame
// for the screenshots instead of playing.

import { ROUND_TIME, ROUNDS_TO_WIN, ARENA_LEFT, ARENA_RIGHT } from './config.js';
import { Fighter, FIGHTER_DEFS } from './fighters.js';
import { Effects } from './particles.js';
import { keyboard } from './input.js';
import { sfx } from './audio.js';
import { render } from './render.js';
import { poseForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const game = {
  p1: new Fighter(FIGHTER_DEFS.pyra, 380, 1),
  p2: new Fighter(FIGHTER_DEFS.glacia, 900, -1),
  effects: new Effects(),
  phase: 'title',
  phaseFrame: 0,
  timeLeft: ROUND_TIME,
  round: 1,
  roundWins: { p1: 0, p2: 0 },
  winner: null,
  hitstop: 0,
  frame: 0,
};

let shotGame = null;
if (shot) {
  shotGame = poseForShot(shot, seed);
}

function resetRound() {
  game.p1.reset(380, 1);
  game.p2.reset(900, -1);
  game.effects.projectiles = [];
  game.effects.sparks = [];
  game.effects.numbers = [];
  game.timeLeft = ROUND_TIME;
  game.phase = 'intro';
  game.phaseFrame = 0;
  game.winner = null;
}

function startMatch() {
  game.round = 1;
  game.roundWins = { p1: 0, p2: 0 };
  resetRound();
  sfx.bell();
}

function endRound(winner, byTimeout) {
  winner.roundsWon += 1;
  game.roundWins = { p1: game.p1.roundsWon, p2: game.p2.roundsWon };
  game.winner = winner;
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    game.phase = 'matchEnd';
    game.phaseFrame = 0;
    winner.celebrate();
    game.effects.flash = 0.6;
    sfx.ko();
    sfx.fanfare();
  } else {
    game.phase = byTimeout ? 'timeUp' : 'roundEnd';
    game.phaseFrame = 0;
    game.effects.flash = 0.6;
    sfx.ko();
  }
}

function nextRoundOrEnd() {
  if (game.phase === 'matchEnd') return;
  game.round += 1;
  resetRound();
  sfx.bell();
}

// One frame of the fight. Returns nothing; the match state lives on `game`.
function stepFight() {
  // Hitstop: freeze everything for a few frames after a blow lands.
  if (game.hitstop > 0) {
    game.hitstop -= 1;
    return;
  }

  const dt = 1 / 60;
  game.timeLeft = Math.max(0, game.timeLeft - dt);

  const r1 = game.p1.step(keyboard.p1, game.p2, game.effects, sfx);
  const r2 = game.p2.step(keyboard.p2, game.p1, game.effects, sfx);
  for (const p of game.effects.projectiles) {
    const foe = p.owner === game.p1 ? game.p2 : game.p1;
    const hit = p.owner.testProjectileHit(p, foe, game.effects, sfx);
    if (hit === 'ko') {
      endRound(p.owner, false);
      return;
    }
    if (typeof hit === 'number') game.hitstop = Math.max(game.hitstop, hit);
  }
  // The two fighters cannot walk through each other.
  const minGap = (game.p1.width + game.p2.width) / 2 - 6;
  if (Math.abs(game.p1.x - game.p2.x) < minGap && Math.abs(game.p1.y - game.p2.y) < 90) {
    const mid = (game.p1.x + game.p2.x) / 2;
    const dir = game.p1.x < game.p2.x ? -1 : 1;
    game.p1.x = mid + dir * minGap / 2;
    game.p2.x = mid - dir * minGap / 2;
    game.p1.x = Math.max(ARENA_LEFT + game.p1.width / 2, Math.min(ARENA_RIGHT - game.p1.width / 2, game.p1.x));
    game.p2.x = Math.max(ARENA_LEFT + game.p2.width / 2, Math.min(ARENA_RIGHT - game.p2.width / 2, game.p2.x));
  }

  for (const result of [r1, r2]) {
    if (result === 'ko') {
      endRound(result === r1 ? game.p1 : game.p2, false);
      return;
    }
    if (typeof result === 'number') game.hitstop = Math.max(game.hitstop, result);
  }

  game.effects.step();

  if (game.timeLeft <= 0 && game.phase === 'fight') {
    const winner = game.p1.health === game.p2.health
      ? null
      : game.p1.health > game.p2.health ? game.p1 : game.p2;
    if (winner) endRound(winner, true);
    else {
      game.phase = 'timeUp';
      game.phaseFrame = 0;
    }
  }
}

function loop() {
  requestAnimationFrame(loop);
  keyboard.poll();
  const t = game.frame;

  if (shotGame) {
    // Frozen pose: render the same frame forever, no simulation.
    render(ctx, shotGame, t);
    game.frame += 1;
    return;
  }

  game.phaseFrame += 1;
  if (game.phase === 'title') {
    if (keyboard.startPressed) startMatch();
    game.effects.step();
  } else if (game.phase === 'intro') {
    if (game.phaseFrame > 95) {
      game.phase = 'fight';
      game.phaseFrame = 0;
    }
    game.effects.step();
  } else if (game.phase === 'fight') {
    stepFight();
  } else if (game.phase === 'roundEnd' || game.phase === 'timeUp') {
    game.effects.step();
    if (game.phaseFrame > 150) nextRoundOrEnd();
  } else if (game.phase === 'matchEnd') {
    game.effects.step();
    if (keyboard.restartPressed) startMatch();
  }

  render(ctx, game, t);
  game.frame += 1;
}

keyboard.attach(window);
// Debug hook for automated play-tests: the match state, read-only.
window.__emberclash = game;
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => loop());
} else {
  loop();
}
