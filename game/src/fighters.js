// The two fighters and everything a fighter can do. Pyra is a fire brawler
// who hits hard up close; Glacia is an ice duelist whose reach and speed
// keep her safe. Same frame data, different reach and flair, so the match-up
// is about spacing, not about one fighter being better.

import {
  ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, WALK_SPEED, JUMP_SPEED,
  MAX_HEALTH, MAX_METER, SPECIAL_COST, DAMAGE_JAB, DAMAGE_HEAVY,
  DAMAGE_SPECIAL, DAMAGE_CHIP, REACH_JAB, REACH_HEAVY, MOVE_FRAMES,
  PROJECTILE_SPEED, PROJECTILE_RADIUS, HITSTOP_LIGHT, HITSTOP_HEAVY,
  HITSTOP_SPECIAL, PYRA, GLACIA,
} from './config.js';
import { Projectile } from './particles.js';

export const FIGHTER_DEFS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Brawler',
    colors: PYRA,
    width: 72,
    height: 150,
    reachJab: REACH_JAB,
    reachHeavy: REACH_HEAVY + 6,
    projectileKind: 'fireball',
    projectileColor: '#ff7a2a',
    projectileGlow: '#ffb347',
  },
  glacia: {
    id: 'glacia',
    name: 'GLACIA',
    title: 'the Frost Duelist',
    colors: GLACIA,
    width: 66,
    height: 156,
    reachJab: REACH_JAB - 4,
    reachHeavy: REACH_HEAVY + 14,
    projectileKind: 'iceshard',
    projectileColor: '#5fd4ff',
    projectileGlow: '#bfefff',
  },
};

// Fighter states.
const IDLE = 'idle';
const WALK = 'walk';
const JUMP = 'jump';
const CROUCH = 'crouch';
const BLOCK = 'block';
const ATTACK = 'attack';
const HIT = 'hit';
const DOWN = 'down';
const WIN = 'win';

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.width = def.width;
    this.height = def.height;
    this.health = MAX_HEALTH;
    this.displayHealth = MAX_HEALTH; // chip bar drains behind it
    this.meter = 0;
    this.state = IDLE;
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.projectileSpawned = false;
    this.roundsWon = 0;
    this.walkCycle = 0;
    this.blockHeld = false;
    // Edge detection for attack buttons, so holding one never repeats it.
    this.prevJab = false;
    this.prevHeavy = false;
    this.prevSpecial = false;
    this.prevJump = false;
  }

  get onGround() {
    return this.y >= GROUND_Y;
  }

  get busy() {
    return this.state === ATTACK || this.state === HIT || this.state === DOWN || this.state === WIN;
  }

  // The front edge of the fighter, where a punch starts.
  frontX() {
    return this.x + (this.facing * this.width) / 2;
  }

  // The point a blow lands on: chest height, at the front edge.
  hitPoint() {
    return { x: this.frontX(), y: this.y - this.height * 0.55 };
  }

  startMove(name) {
    this.move = name;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.projectileSpawned = false;
    this.state = ATTACK;
    this.stateFrame = 0;
  }

  takeHit(damage, knockback, attacker) {
    if (this.state === DOWN || this.state === WIN) return 'ignored';
    if (this.state === BLOCK || (this.blockHeld && this.onGround && !this.busy)) {
      this.health = Math.max(0, this.health - DAMAGE_CHIP);
      this.vx = -knockback * 0.25 * this.facing;
      this.meter = Math.min(MAX_METER, this.meter + 6);
      return 'blocked';
    }
    this.health = Math.max(0, this.health - damage);
    this.vx = -knockback * this.facing;
    this.meter = Math.min(MAX_METER, this.meter + 8);
    attacker.meter = Math.min(MAX_METER, attacker.meter + 10);
    if (this.health <= 0) {
      this.state = DOWN;
      this.stateFrame = 0;
      this.vy = -7;
      return 'ko';
    }
    this.state = HIT;
    this.stateFrame = 0;
    return 'hit';
  }

  // One frame of the fighter. `pad` is its input pad, `foe` the other
  // fighter, `fx` the effects bus (sparks, projectiles, shake), `sfx` the
  // sound effects. Returns 'ko' the frame a knockout lands, else null.
  step(pad, foe, fx, sfx) {
    this.stateFrame += 1;
    this.displayHealth += (this.health - this.displayHealth) * 0.08;

    // Face the foe, always.
    this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === DOWN || this.state === WIN) {
      this.applyPhysics();
      return null;
    }

    if (this.state === HIT) {
      // Hitstun: 10 frames of doing nothing, then back to idle.
      if (this.stateFrame >= 10) {
        this.state = IDLE;
        this.stateFrame = 0;
      }
      this.applyPhysics();
      return null;
    }

    if (this.state === ATTACK) {
      const frames = MOVE_FRAMES[this.move];
      this.moveFrame += 1;
      const total = frames.startup + frames.active + frames.recover;
      // The active window: the frames the blow can connect.
      const inWindow = this.moveFrame > frames.startup && this.moveFrame <= frames.startup + frames.active;
      if (inWindow && !this.moveHasHit) {
        const result = this.tryHit(foe, fx, sfx);
        if (result) return result;
      }
      if (this.move === 'special' && this.moveFrame === frames.startup + 1 && !this.projectileSpawned) {
        this.spawnProjectile(fx, sfx);
      }
      if (this.moveFrame >= total) {
        this.state = IDLE;
        this.stateFrame = 0;
        this.move = null;
      }
      this.applyPhysics();
      return null;
    }

    // Free state: read the pad.
    this.blockHeld = pad.block;
    const jabEdge = pad.jab && !this.prevJab;
    const heavyEdge = pad.heavy && !this.prevHeavy;
    const specialEdge = pad.special && !this.prevSpecial;
    const jumpEdge = pad.jump && !this.prevJump;
    this.prevJab = pad.jab;
    this.prevHeavy = pad.heavy;
    this.prevSpecial = pad.special;
    this.prevJump = pad.jump;

    if (jabEdge) {
      this.startMove('jab');
      sfx.jab();
      return null;
    }
    if (heavyEdge) {
      this.startMove('heavy');
      return null;
    }
    if (specialEdge && this.meter >= SPECIAL_COST) {
      this.meter -= SPECIAL_COST;
      this.startMove('special');
      return null;
    }

    if (this.onGround) {
      if (pad.block) {
        this.state = BLOCK;
      } else if (pad.jump && jumpEdge) {
        this.vy = -JUMP_SPEED;
        this.state = JUMP;
        sfx.jump();
      } else if (pad.left || pad.right) {
        const dir = pad.left ? -1 : 1;
        this.vx = dir * WALK_SPEED;
        this.state = WALK;
        this.walkCycle += 1;
      } else {
        this.vx = 0;
        this.state = IDLE;
      }
    } else {
      this.state = JUMP;
      if (pad.left) this.vx = -WALK_SPEED * 0.8;
      else if (pad.right) this.vx = WALK_SPEED * 0.8;
    }

    this.applyPhysics();
    return null;
  }

  applyPhysics() {
    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) this.vy += GRAVITY;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
    }
    // Friction on the ground, so a knocked fighter slides and stops.
    if (this.onGround) this.vx *= 0.82;
    if (Math.abs(this.vx) < 0.1) this.vx = 0;
    // Stay inside the arena.
    const half = this.width / 2;
    if (this.x < ARENA_LEFT + half) this.x = ARENA_LEFT + half;
    if (this.x > ARENA_RIGHT - half) this.x = ARENA_RIGHT - half;
  }

  // Test whether the current attack's active frames connect with the foe.
  tryHit(foe, fx, sfx) {
    const reach = this.move === 'jab' ? this.def.reachJab : this.def.reachHeavy;
    const myFront = this.frontX();
    const foeFront = foe.frontX();
    const gap = Math.abs(foeFront - myFront);
    const verticalOverlap = Math.abs(foe.y - this.y) < 90;
    if (gap > reach || !verticalOverlap) return null;
    this.moveHasHit = true;
    const damage = this.move === 'jab' ? DAMAGE_JAB : DAMAGE_HEAVY;
    const knockback = this.move === 'jab' ? 5 : 9;
    const point = foe.hitPoint();
    const outcome = foe.takeHit(damage, knockback, this);
    if (outcome === 'blocked') {
      fx.burst(point.x, point.y, '#cfe8ff', 8, 1.2);
      sfx.block();
      return null;
    }
    if (outcome === 'hit' || outcome === 'ko') {
      const color = this.def.id === 'pyra' ? '#ffb347' : '#8fe3ff';
      fx.burst(point.x, point.y, color, this.move === 'jab' ? 12 : 22, this.move === 'jab' ? 1.6 : 2.6);
      fx.addNumber(point.x, point.y - 30, String(damage), '#ffffff');
      if (this.move === 'jab') sfx.jab();
      else sfx.heavy();
      if (outcome === 'ko') return 'ko';
      return this.move === 'jab' ? HITSTOP_LIGHT : HITSTOP_HEAVY;
    }
    return null;
  }

  spawnProjectile(fx, sfx) {
    this.projectileSpawned = true;
    const start = this.frontX() + this.facing * 20;
    const p = new Projectile(
      start,
      this.y - this.height * 0.6,
      this.facing * PROJECTILE_SPEED,
      this,
      this.def.projectileKind,
      this.def.projectileColor,
      this.def.projectileGlow,
    );
    p.radius = PROJECTILE_RADIUS;
    fx.addProjectile(p);
    sfx.special();
  }

  // Projectiles test their own hits, once per frame.
  testProjectileHit(p, foe, fx, sfx) {
    if (p.dead || p.owner === foe) return null;
    const dx = Math.abs(p.x - foe.x);
    const dy = Math.abs(p.y - (foe.y - foe.height * 0.55));
    if (dx > foe.width / 2 + p.radius || dy > foe.height * 0.55 + p.radius) return null;
    p.dead = true;
    const outcome = foe.takeHit(DAMAGE_SPECIAL, 7, p.owner);
    const point = { x: p.x, y: p.y };
    if (outcome === 'blocked') {
      fx.burst(point.x, point.y, '#cfe8ff', 8, 1.2);
      sfx.block();
      return null;
    }
    if (outcome === 'hit' || outcome === 'ko') {
      fx.burst(point.x, point.y, p.color, 18, 2.2);
      fx.addNumber(point.x, point.y - 30, String(DAMAGE_SPECIAL), '#ffffff');
      sfx.heavy();
      if (outcome === 'ko') return 'ko';
      return HITSTOP_SPECIAL;
    }
    return null;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.displayHealth = MAX_HEALTH;
    this.meter = 0;
    this.state = IDLE;
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.projectileSpawned = false;
    this.blockHeld = false;
  }

  celebrate() {
    this.state = WIN;
    this.stateFrame = 0;
  }
}
