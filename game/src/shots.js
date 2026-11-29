// Screenshot poses. The game reads ?shot=start|play|end&seed=N from the URL
// and freezes on one exact frame, so the screenshots are real renders of the
// game's own code and the same every time they are taken.
//
//   start — the title screen, both fighters posed at their corners.
//   play  — mid-fight: Pyra landing a heavy on a blocking Glacia, sparks in
//           the air, health bars part-drained, the timer at 42.
//   end   — the knockout: Glacia down, Pyra in her victory pose, K.O. banner.

import { GROUND_Y, MAX_HEALTH } from './config.js';
import { Fighter, FIGHTER_DEFS } from './fighters.js';
import { Effects } from './particles.js';

export function poseForShot(shot, seed) {
  const effects = new Effects();
  const p1 = new Fighter(FIGHTER_DEFS.pyra, 380, 1);
  const p2 = new Fighter(FIGHTER_DEFS.glacia, 900, -1);

  if (shot === 'start') {
    p1.x = 210;
    p2.x = 1070;
    return {
      phase: 'title',
      phaseFrame: 0,
      p1, p2, effects,
      timeLeft: 60,
      round: 1,
      roundWins: { p1: 0, p2: 0 },
      winner: null,
    };
  }

  if (shot === 'end') {
    p1.x = 560;
    p1.y = GROUND_Y;
    p1.celebrate();
    p2.x = 760;
    p2.y = GROUND_Y;
    p2.health = 0;
    p2.displayHealth = 0;
    p2.state = 'down';
    p2.stateFrame = 30;
    p1.health = 58;
    p1.displayHealth = 58;
    p1.meter = 40;
    p2.meter = 70;
    effects.burst(700, 470, '#ffb347', 22, 2.4);
    effects.addNumber(700, 420, '12', '#ffffff');
    effects.flash = 0.4;
    return {
      phase: 'roundEnd',
      phaseFrame: 40,
      p1, p2, effects,
      timeLeft: 23,
      round: 2,
      roundWins: { p1: 1, p2: 0 },
      winner: p1,
    };
  }

  // play: the default pose.
  p1.x = 560;
  p1.y = GROUND_Y;
  p2.x = 700;
  p2.y = GROUND_Y;
  p1.state = 'attack';
  p1.move = 'heavy';
  p1.moveFrame = 14;
  p2.state = 'block';
  p2.blockHeld = true;
  p1.health = 82;
  p1.displayHealth = 82;
  p2.health = 65;
  p2.displayHealth = 74;
  p1.meter = 60;
  p2.meter = 35;
  const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed || 7);
  for (let i = 0; i < 10; i++) {
    effects.sparks.push({
      x: 660 + rng() * 60 - 30,
      y: 430 + rng() * 50 - 25,
      vx: (rng() - 0.5) * 4,
      vy: -rng() * 3,
      life: 12,
      maxLife: 20,
      size: 2 + rng() * 2,
      color: rng() < 0.5 ? '#ffb347' : '#ffffff',
      step() { this.x += this.vx; this.y += this.vy; this.life -= 1; },
      get dead() { return this.life <= 0; },
    });
  }
  return {
    phase: 'fight',
    phaseFrame: 0,
    p1, p2, effects,
    timeLeft: 42,
    round: 1,
    roundWins: { p1: 0, p2: 0 },
    winner: null,
  };
}
