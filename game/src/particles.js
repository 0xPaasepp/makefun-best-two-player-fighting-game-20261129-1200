// Particles, hit sparks, drifting stage embers and floating damage numbers.
// Everything visual that is not a fighter or the stage itself lives here,
// so the render step stays a list of draws instead of a pile of state.

import { makeRng, range } from './random.js';

// One spark: a short-lived streak that flies out of a hit.
class Spark {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  step() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.25;
    this.life -= 1;
  }

  get dead() {
    return this.life <= 0;
  }
}

// One floating damage number.
class DamageNumber {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 42;
  }

  step() {
    this.y -= 1.1;
    this.life -= 1;
  }

  get dead() {
    return this.life <= 0;
  }
}

// A projectile: a fireball or an ice shard, with a glowing trail.
export class Projectile {
  constructor(x, y, vx, owner, kind, color, glow) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.owner = owner;
    this.kind = kind;
    this.color = color;
    this.glow = glow;
    this.radius = 14;
    this.dead = false;
    this.trail = [];
  }

  step() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();
    this.x += this.vx;
    if (this.x < -40 || this.x > 1320) this.dead = true;
  }
}

export class Effects {
  constructor() {
    this.sparks = [];
    this.numbers = [];
    this.projectiles = [];
    this.shake = 0;
    this.flash = 0;
    // Ambient stage motes: embers rising on the left, snowflakes drifting
    // on the right, seeded so a screenshot render is stable.
    const rng = makeRng(20261129);
    this.motes = [];
    for (let i = 0; i < 70; i++) {
      this.motes.push({
        x: range(rng, 0, 1280),
        y: range(rng, 0, 620),
        speed: range(rng, 0.3, 1.1),
        size: range(rng, 1, 3.2),
        warm: rng() < 0.5,
        wobble: range(rng, 0, Math.PI * 2),
      });
    }
  }

  // A burst of sparks at a hit: bright streaks plus a white core flash.
  burst(x, y, color, count, power) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (1 + Math.random() * 2.2) * power;
      this.sparks.push(
        new Spark(
          x, y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 1.5,
          14 + Math.floor(Math.random() * 10),
          2 + Math.random() * 2.5,
          i === 0 ? '#ffffff' : color,
        ),
      );
    }
    this.shake = Math.max(this.shake, power * 1.6);
  }

  addNumber(x, y, text, color) {
    this.numbers.push(new DamageNumber(x, y, text, color));
  }

  addProjectile(p) {
    this.projectiles.push(p);
  }

  step() {
    for (const s of this.sparks) s.step();
    this.sparks = this.sparks.filter((s) => !s.dead);
    for (const n of this.numbers) n.step();
    this.numbers = this.numbers.filter((n) => !n.dead);
    for (const p of this.projectiles) p.step();
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    if (this.shake > 0) this.shake *= 0.82;
    if (this.shake < 0.3) this.shake = 0;
    if (this.flash > 0) this.flash -= 0.05;
    for (const m of this.motes) {
      m.y -= m.speed;
      m.wobble += 0.02;
      m.x += Math.sin(m.wobble) * 0.3;
      if (m.y < -6) {
        m.y = 620;
        m.x = Math.random() * 1280;
      }
    }
  }

  // Screen shake offset for this frame, from the last hit's power.
  shakeOffset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shake,
      y: (Math.random() - 0.5) * this.shake,
    };
  }
}
