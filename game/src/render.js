// Everything the eye sees: the caldera stage, the two fighters, the HUD and
// the round banners. All art is drawn with canvas paths — no image files —
// so the game is one self-contained set of static files.

import { VIEW_W, VIEW_H, GROUND_Y, ARENA_LEFT, ARENA_RIGHT, MAX_HEALTH, MAX_METER, ROUND_TIME } from './config.js';

// ---------- stage ----------

function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#4b2358');
  sky.addColorStop(0.75, '#a03d2d');
  sky.addColorStop(1, '#2a1608');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // A low ember sun, half-sunk behind the far ridge.
  const sunY = 330 + Math.sin(t * 0.01) * 2;
  const sun = ctx.createRadialGradient(640, sunY, 10, 640, sunY, 150);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 140, 60, 0.55)');
  sun.addColorStop(1, 'rgba(255, 110, 40, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(440, sunY - 160, 400, 320);

  // Far ridge, then a nearer ridge: two parallax silhouettes.
  ctx.fillStyle = '#241534';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  const far = [[0, 430], [180, 330], [360, 400], [560, 310], [760, 395], [960, 320], [1120, 390], [1280, 340], [1280, 620], [0, 620]];
  for (const [x, y] of far) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#170d24';
  ctx.beginPath();
  ctx.moveTo(0, 500);
  const near = [[0, 500], [140, 420], [320, 480], [520, 410], [720, 470], [920, 415], [1100, 475], [1280, 430], [1280, 620], [0, 620]];
  for (const [x, y] of near) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

function drawTorch(ctx, x, t, seed) {
  // A stone brazier with a flickering flame.
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(x - 5, GROUND_Y - 52, 10, 52);
  ctx.fillStyle = '#54402e';
  ctx.beginPath();
  ctx.moveTo(x - 16, GROUND_Y - 52);
  ctx.lineTo(x + 16, GROUND_Y - 52);
  ctx.lineTo(x + 10, GROUND_Y - 38);
  ctx.lineTo(x - 10, GROUND_Y - 38);
  ctx.closePath();
  ctx.fill();
  const flick = Math.sin(t * 0.22 + seed) * 4 + Math.sin(t * 0.47 + seed * 2) * 2;
  const flame = ctx.createRadialGradient(x, GROUND_Y - 66, 2, x, GROUND_Y - 66, 30);
  flame.addColorStop(0, 'rgba(255, 230, 150, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 140, 40, 0.7)');
  flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y - 66 + flick * 0.4, 12, 22 + flick, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(ctx, t) {
  // Rocky floor with glowing cracks: ember orange on the left half,
  // frost blue on the right, where the two fighters' elements meet.
  const g = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  g.addColorStop(0, '#4a2c1e');
  g.addColorStop(1, '#1c100a');
  ctx.fillStyle = g;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

  ctx.strokeStyle = 'rgba(255, 120, 40, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, GROUND_Y + 18);
  ctx.lineTo(260, GROUND_Y + 34);
  ctx.lineTo(430, GROUND_Y + 22);
  ctx.lineTo(560, GROUND_Y + 40);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90, 200, 255, 0.5)';
  ctx.beginPath();
  ctx.moveTo(720, GROUND_Y + 38);
  ctx.lineTo(880, GROUND_Y + 20);
  ctx.lineTo(1040, GROUND_Y + 36);
  ctx.lineTo(1180, GROUND_Y + 24);
  ctx.stroke();

  // Soft contact shadows under the arena edges.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, GROUND_Y + 6, VIEW_W, 2);
}

function drawMotes(ctx, effects) {
  for (const m of effects.motes) {
    ctx.fillStyle = m.warm ? `rgba(255, ${140 + Math.floor(m.size * 20)}, 60, 0.75)` : 'rgba(180, 225, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------- fighters ----------

// Draw one fighter. The two read differently at a glance: Pyra is broad
// with spiky flame hair and a heavy stance; Glacia is tall and sleek with
// a crystalline crest and a long reach.
function drawFighter(ctx, f, t) {
  const c = f.def.colors;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + (f.def.id === 'pyra' ? 0 : 2)) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 10 : 0;

  ctx.save();
  ctx.translate(x, y + bob);
  // The geometry is drawn at a base height of 118 and scaled to the
  // fighter's own height, so both fighters share one set of proportions.
  const scale = f.height / 118;
  ctx.scale(dir * scale, scale);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 42, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const down = f.state === 'down';
  if (down) {
    // Lying flat, stars circling.
    ctx.rotate(0.06);
    drawBody(ctx, f, c, 0, true);
    ctx.restore();
    return;
  }

  const crouch = f.state === 'crouch' || f.state === 'block';
  const h = crouch ? 118 * 0.82 : 118;
  const legSpread = f.state === 'walk' ? walkSwing : 0;
  const lean = f.state === 'attack' && f.move === 'heavy' ? 0.16 : f.state === 'hit' ? -0.18 : 0.05;

  ctx.rotate(lean);
  // Legs.
  ctx.fillStyle = c.pants;
  ctx.fillRect(-16 + legSpread * 0.4, -46, 13, 46);
  ctx.fillRect(4 - legSpread * 0.4, -46, 13, 46);
  // Boots.
  ctx.fillStyle = '#241a1a';
  ctx.fillRect(-18 + legSpread * 0.4, -8, 17, 8);
  ctx.fillRect(2 - legSpread * 0.4, -8, 17, 8);
  // Torso.
  const torso = ctx.createLinearGradient(0, -h, 0, -40);
  torso.addColorStop(0, c.main);
  torso.addColorStop(1, c.dark);
  ctx.fillStyle = torso;
  ctx.beginPath();
  ctx.moveTo(-20, -44);
  ctx.lineTo(-16, -h + 8);
  ctx.lineTo(16, -h + 8);
  ctx.lineTo(20, -44);
  ctx.closePath();
  ctx.fill();
  // Belt.
  ctx.fillStyle = '#1d1420';
  ctx.fillRect(-20, -52, 40, 8);
  ctx.fillStyle = c.glow;
  ctx.fillRect(-4, -52, 8, 8);

  // Arms, posed by state.
  drawArms(ctx, f, c, h);

  // Head.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(2, -h - 12, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hair / crest: the silhouette that tells the fighters apart.
  if (f.def.id === 'pyra') {
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.moveTo(-12, -h - 14);
    ctx.lineTo(-18, -h - 34);
    ctx.lineTo(-8, -h - 26);
    ctx.lineTo(-2, -h - 40);
    ctx.lineTo(6, -h - 28);
    ctx.lineTo(14, -h - 36);
    ctx.lineTo(14, -h - 14);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.moveTo(-11, -h - 16);
    ctx.lineTo(-13, -h - 38);
    ctx.lineTo(-4, -h - 28);
    ctx.lineTo(2, -h - 44);
    ctx.lineTo(8, -h - 28);
    ctx.lineTo(14, -h - 34);
    ctx.lineTo(13, -h - 14);
    ctx.closePath();
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#14100c';
  ctx.fillRect(8, -h - 15, 4, 3);

  ctx.restore();
}

function drawBody(ctx, f, c, lean, lying) {
  // A simplified body for the down pose.
  ctx.fillStyle = c.pants;
  ctx.fillRect(-40, -8, 80, 12);
  ctx.fillStyle = c.main;
  ctx.fillRect(-16, -14, 46, 14);
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(38, -10, 11, 0, Math.PI * 2);
  ctx.fill();
}

function drawArms(ctx, f, c, h) {
  const armY = -h + 18;
  ctx.strokeStyle = c.skin;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  if (f.state === 'block') {
    // Both forearms up in front of the face: the block reads at a glance.
    ctx.beginPath();
    ctx.moveTo(-8, armY);
    ctx.lineTo(14, armY - 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(22, armY - 14);
    ctx.stroke();
    ctx.strokeStyle = c.glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(18, armY - 16, 12, -1.2, 1.2);
    ctx.stroke();
    return;
  }
  if (f.state === 'attack' && f.move === 'jab') {
    // Front arm snapped straight out.
    ctx.beginPath();
    ctx.moveTo(6, armY);
    ctx.lineTo(52, armY - 2);
    ctx.stroke();
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(54, armY - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    // Rear arm tucked.
    ctx.beginPath();
    ctx.moveTo(-6, armY);
    ctx.lineTo(-14, armY + 12);
    ctx.stroke();
    return;
  }
  if (f.state === 'attack' && f.move === 'heavy') {
    // Both arms swung overhead.
    ctx.beginPath();
    ctx.moveTo(4, armY);
    ctx.lineTo(30, armY - 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, armY);
    ctx.lineTo(16, armY - 30);
    ctx.stroke();
    return;
  }
  if (f.state === 'attack' && f.move === 'special') {
    // Palm forward, glowing with the element.
    ctx.beginPath();
    ctx.moveTo(6, armY);
    ctx.lineTo(44, armY - 6);
    ctx.stroke();
    ctx.fillStyle = c.glow;
    ctx.beginPath();
    ctx.arc(48, armY - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (f.state === 'win') {
    // Victor's raised fist.
    ctx.beginPath();
    ctx.moveTo(6, armY);
    ctx.lineTo(16, armY - 36);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, armY);
    ctx.lineTo(-16, armY + 10);
    ctx.stroke();
    return;
  }
  // Guard: fists up, ready.
  ctx.beginPath();
  ctx.moveTo(-6, armY);
  ctx.lineTo(12, armY - 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, armY);
  ctx.lineTo(20, armY - 2);
  ctx.stroke();
}

// ---------- projectiles ----------

function drawProjectile(ctx, p, t) {
  ctx.save();
  // Trail.
  for (let i = 0; i < p.trail.length; i++) {
    const tp = p.trail[i];
    const alpha = (i / p.trail.length) * 0.35;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, p.radius * (0.4 + 0.5 * (i / p.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2.2);
  glow.addColorStop(0, p.glow);
  glow.addColorStop(0.5, p.color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (p.kind === 'fireball') {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ice shard: a spinning diamond.
    ctx.translate(p.x, p.y);
    ctx.rotate(t * 0.15);
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(0, -p.radius);
    ctx.lineTo(p.radius * 0.6, 0);
    ctx.lineTo(0, p.radius);
    ctx.lineTo(-p.radius * 0.6, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------- HUD ----------

function healthBar(ctx, x, y, w, fighter, alignRight) {
  const frac = Math.max(0, fighter.health / MAX_HEALTH);
  const chip = Math.max(0, fighter.displayHealth / MAX_HEALTH);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 2, y - 2, w + 4, 22);
  // Chip damage: the white bar drains slowly behind the red/green one.
  ctx.fillStyle = '#f4f4f4';
  ctx.fillRect(x, y, w * chip, 18);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (alignRight) {
    grad.addColorStop(0, '#ffcf3f');
    grad.addColorStop(1, '#ff4d2e');
    ctx.fillStyle = grad;
    ctx.fillRect(x + w * (1 - frac), y, w * frac, 18);
  } else {
    grad.addColorStop(0, '#ff4d2e');
    grad.addColorStop(1, '#ffcf3f');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * frac, 18);
  }
  ctx.strokeStyle = '#0c0a12';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, 22);
}

function meterBar(ctx, x, y, w, fighter, alignRight) {
  const frac = Math.max(0, fighter.meter / MAX_METER);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 1, y - 1, w + 2, 10);
  ctx.fillStyle = frac >= 0.5 ? fighter.def.colors.glow : '#7a6a55';
  if (alignRight) ctx.fillRect(x + w * (1 - frac), y, w * frac, 8);
  else ctx.fillRect(x, y, w * frac, 8);
}

function drawHud(ctx, p1, p2, timeLeft, roundWins) {
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('PYRA', 40, 48);
  ctx.fillStyle = '#ffd9c2';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('the Ember Brawler  ·  A D move · W jump · S block · F jab · G heavy · H special', 40, 70);
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GLACIA', VIEW_W - 40, 48);
  ctx.fillStyle = '#cfeeff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('arrows move · Up jump · Down block · , jab · . heavy · / special', VIEW_W - 40, 70);

  // Health bars.
  healthBar(ctx, 40, 80, 480, p1, false);
  healthBar(ctx, VIEW_W - 520, 80, 480, p2, true);
  // Meter bars.
  meterBar(ctx, 40, 106, 300, p1, false);
  meterBar(ctx, VIEW_W - 340, 106, 300, p2, true);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.textAlign = 'left';
  ctx.fillText('METER', 40, 128);
  ctx.textAlign = 'right';
  ctx.fillText('METER', VIEW_W - 40, 128);

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(VIEW_W / 2 - 42, 66, 84, 52);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW_W / 2 - 42, 66, 84, 52);
  ctx.fillStyle = timeLeft <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(timeLeft)), VIEW_W / 2, 106);

  // Round pips under the timer.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < roundWins.p1 ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - 24 + i * 14, 132, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < roundWins.p2 ? '#7fd8ff' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 + 12 + i * 14, 132, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(text, VIEW_W / 2, 330);
  if (sub) {
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 380);
  }
  ctx.restore();
}

// ---------- the frame ----------

export function render(ctx, game, t) {
  const { p1, p2, effects, phase, phaseFrame, timeLeft, roundWins, winner } = game;
  ctx.save();
  const shake = effects.shakeOffset();
  ctx.translate(shake.x, shake.y);

  drawSky(ctx, t);
  drawMotes(ctx, effects);
  drawTorch(ctx, 120, t, 1.7);
  drawTorch(ctx, VIEW_W - 120, t, 4.2);
  drawGround(ctx, t);

  for (const p of effects.projectiles) drawProjectile(ctx, p, t);
  // Pyra draws first, Glacia second, so Glacia reads in front when they cross.
  drawFighter(ctx, p1, t);
  drawFighter(ctx, p2, t);

  // Sparks on top of the fighters.
  for (const s of effects.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Damage numbers.
  ctx.textAlign = 'center';
  for (const n of effects.numbers) {
    ctx.globalAlpha = Math.max(0, n.life / 42);
    ctx.fillStyle = n.color;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, p1, p2, timeLeft, roundWins);

  if (phase === 'intro') {
    if (phaseFrame < 50) banner(ctx, `ROUND ${game.round}`, '', '#ffffff');
    else banner(ctx, 'FIGHT!', '', '#ffb347');
  } else if (phase === 'roundEnd') {
    banner(ctx, 'K.O.!', '', '#ff5a3c');
  } else if (phase === 'timeUp') {
    banner(ctx, 'TIME UP', '', '#ffffff');
  } else if (phase === 'matchEnd') {
    const name = winner ? winner.def.name : 'DRAW';
    banner(ctx, `${name} WINS`, 'press R for a rematch', winner ? winner.def.colors.glow : '#ffffff');
  } else if (phase === 'title') {
    drawTitle(ctx, t);
  }

  ctx.restore();

  // KO flash: a white wash that fades.
  if (effects.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${effects.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#ff7a2a';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('EMBERCLASH', VIEW_W / 2, 210);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('PYRA  vs  GLACIA', VIEW_W / 2, 262);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Two fighters. One caldera. Best of three rounds.', VIEW_W / 2, 300);
  const pulse = 0.6 + Math.sin(t * 0.12) * 0.4;
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FIGHT', VIEW_W / 2, 470);
  ctx.fillStyle = '#c9c2d6';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G heavy · H special', VIEW_W / 2, 540);
  ctx.fillText('P2 — Arrows move · Up jump · Down block · , jab · . heavy · / special', VIEW_W / 2, 566);
  ctx.fillText('First to 2 rounds takes the match. Special costs half a meter.', VIEW_W / 2, 606);
}
