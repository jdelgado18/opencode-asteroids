'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyC'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle, color = '#fff') {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.color = color;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── PowerUp ───────────────────────────────────────────────────────────────────
const POWERUP_TYPES = ['speed', 'shield', 'triple'];

const POWERUP_STYLES = {
  speed:  { rgb: '0,255,220',  glyph: 'V' },
  shield: { rgb: '90,170,255', glyph: 'E' },
  triple: { rgb: '255,95,210', glyph: '3' },
};

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x      = x;
    this.y      = y;
    this.type   = type;
    this.radius = 12;
    this.ttl    = 9;
    this.age    = 0;
    this.dead   = false;

    const angle = rand(0, Math.PI * 2);
    const speed = rand(25, 45);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.age += dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const pulse = 0.7 + 0.3 * Math.sin(this.age * 5);
    const fade  = this.ttl < 2 ? this.ttl / 2 : 1;
    const alpha = (0.55 + 0.45 * pulse) * fade;
    const { rgb, glyph } = POWERUP_STYLES[this.type] || POWERUP_STYLES.speed;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = `rgba(${rgb},${alpha.toFixed(2)})`;
    ctx.fillStyle   = `rgba(${rgb},${(alpha * 0.12).toFixed(2)})`;
    ctx.lineWidth   = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(${rgb},${alpha.toFixed(2)})`;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 0, 1);
    ctx.restore();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3, opts = {}) {
    this.x       = x;
    this.y       = y;
    this.size    = size;
    this.special = opts.special || null;
    this.radius  = opts.radius ?? RADII[size];
    this.ttl     = opts.ttl ?? null;
    this.points  = opts.points ?? POINTS[size];
    this.dead    = false;

    const angle = opts.angle ?? rand(0, Math.PI * 2);
    const speed = opts.speed ?? (SPEEDS[size] + rand(-15, 15));
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = this.special === 'shootingStar' ? rand(-3, 3) : rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = this.special === 'shootingStar' ? randInt(6, 8) : randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(this.special === 'shootingStar' ? 0.75 : 0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rot += this.rotSpeed * dt;

    if (this.ttl !== null) {
      this.ttl -= dt;
      if (this.ttl <= 0) this.dead = true;
    }

    if (this.special === 'shootingStar') {
      const m = this.radius + 30;
      if (this.x < -m || this.x > W + m || this.y < -m || this.y > H + m) this.dead = true;
    } else {
      this.x = wrap(this.x, W);
      this.y = wrap(this.y, H);
    }
  }

  split() {
    if (this.special === 'shootingStar' || this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.special === 'shootingStar') {
      const tail = Math.min(28, Math.hypot(this.vx, this.vy) * 0.06);
      const nx = -this.vx / Math.hypot(this.vx, this.vy);
      const ny = -this.vy / Math.hypot(this.vx, this.vy);
      ctx.strokeStyle = 'rgba(255,255,210,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(nx * tail, ny * tail);
      ctx.stroke();
    }
    ctx.rotate(this.rot);
    ctx.strokeStyle = this.special === 'shootingStar' ? 'rgba(255,255,210,0.95)' : '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Skins ─────────────────────────────────────────────────────────────────────
// Cada skin dibuja su casco con ctx ya trasladado/rotado en la posición de la nave.
const SKINS = [
  {
    id: 'clasica',
    name: 'CLÁSICA',
    stroke: '#fff',
    fill: null,
    flame: 'rgba(255, 130, 0, 0.85)',
    hull() {
      ctx.beginPath();
      ctx.moveTo( 20,  0);   // nariz
      ctx.lineTo(-12, -9);   // ala izquierda
      ctx.lineTo( -7,  0);   // muesca trasera
      ctx.lineTo(-12,  9);   // ala derecha
      ctx.closePath();
    },
  },
  {
    id: 'caza',
    name: 'CAZA',
    stroke: '#69f7ff',
    fill: 'rgba(0, 255, 220, 0.16)',
    flame: 'rgba(0, 255, 220, 0.85)',
    hull() {
      ctx.beginPath();
      ctx.moveTo( 22,   0);
      ctx.lineTo(  2,  -6);
      ctx.lineTo(-11, -13);
      ctx.lineTo( -7,  -4);
      ctx.lineTo(-13,   0);
      ctx.lineTo( -7,   4);
      ctx.lineTo(-11,  13);
      ctx.lineTo(  2,   6);
      ctx.closePath();
    },
    detail() {
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-4, 0);
      ctx.stroke();
    },
  },
  {
    id: 'neon',
    name: 'NEÓN',
    stroke: '#ff4fd8',
    fill: 'rgba(255, 79, 216, 0.12)',
    flame: 'rgba(255, 79, 216, 0.9)',
    hull() {
      ctx.beginPath();
      ctx.moveTo( 21,   0);
      ctx.lineTo(-10, -10);
      ctx.lineTo( -4,   0);
      ctx.lineTo(-10,  10);
      ctx.closePath();
    },
    detail() {
      ctx.beginPath();
      ctx.moveTo( 14,  0);
      ctx.lineTo( -6, -5);
      ctx.lineTo( -2,  0);
      ctx.lineTo( -6,  5);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    id: 'fantasma',
    name: 'FANTASMA',
    stroke: 'rgba(190, 215, 255, 0.9)',
    fill: null,
    dash: [4, 3],
    flame: 'rgba(190, 215, 255, 0.6)',
    hull() {
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
    },
  },
  {
    id: 'titan',
    name: 'TITÁN',
    stroke: '#b86cff',
    fill: 'rgba(184, 108, 255, 0.2)',
    flame: 'rgba(184, 108, 255, 0.9)',
    scale: 2,
    scoreMultiplier: 2,
    hull() {
      ctx.beginPath();
      ctx.moveTo( 20,   0);
      ctx.lineTo( -8, -11);
      ctx.lineTo(-13,  -6);
      ctx.lineTo( -8,   0);
      ctx.lineTo(-13,   6);
      ctx.lineTo( -8,  11);
      ctx.closePath();
    },
    detail() {
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-5, 0);
      ctx.stroke();
    },
  },
];

const SKIN_STORAGE_KEY = 'asteroids.skin';

function currentSkin() {
  return SKINS[currentSkinIndex];
}

function loadSkinIndex() {
  try {
    const id = localStorage.getItem(SKIN_STORAGE_KEY);
    const index = SKINS.findIndex(s => s.id === id);
    if (index !== -1) return index;
  } catch (e) {
    // Almacenamiento no disponible: se usa la skin por defecto.
  }
  return 0;
}

function saveSkinIndex() {
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, currentSkin().id);
  } catch (e) {
    // Almacenamiento no disponible: el cambio solo dura esta partida.
  }
}

function cycleSkin() {
  currentSkinIndex = (currentSkinIndex + 1) % SKINS.length;
  saveSkinIndex();
}

let currentSkinIndex = loadSkinIndex();

// Dibuja el casco con ctx ya situado en la nave; también sirve para los iconos del HUD.
function drawShipSilhouette(skin, scale = 1, lineWidth = 1.5) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.strokeStyle = skin.stroke;
  ctx.lineWidth = lineWidth / scale;
  ctx.lineJoin = 'round';
  ctx.setLineDash(skin.dash ? skin.dash.map(v => v / scale) : []);
  skin.hull();
  if (skin.fill) {
    ctx.fillStyle = skin.fill;
    ctx.fill();
  }
  ctx.stroke();
  if (skin.detail) skin.detail();
  ctx.restore();
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12 * (currentSkin().scale || 1);
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.shieldTime    = 0;
    this.shieldFlash   = 0;
    this.tripleShot    = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    this.radius = 12 * (currentSkin().scale || 1);
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.shieldTime    > 0) this.shieldTime    -= dt;
    if (this.shieldFlash   > 0) this.shieldFlash   -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;

    const boost  = this.speedBoost > 0 ? 2 : 1;
    const ROT    = 3.5 * boost;   // rad/s
    const THRUST = 260 * boost;   // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21 * (currentSkin().scale || 1);
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      const SPREAD = 0.15;
      return [-SPREAD, 0, SPREAD].map(offset =>
        new Bullet(ox, oy, this.angle + offset, '#7df9ff'));
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;

    // Escudo: anillo centrado en la nave, visible también durante el parpadeo
    if (this.shieldTime > 0) {
      const scale = currentSkin().scale || 1;
      const flash = this.shieldFlash > 0 ? this.shieldFlash / 0.2 : 0;
      const alpha = Math.min(1, 0.5 + 0.2 * Math.sin(this.shieldTime * 6) + flash * 0.4);
      ctx.save();
      ctx.strokeStyle = `rgba(90,170,255,${alpha.toFixed(2)})`;
      ctx.fillStyle   = `rgba(90,170,255,${(alpha * 0.08).toFixed(2)})`;
      ctx.lineWidth   = 2 + flash * 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 19 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const skin = currentSkin();
    const scale = skin.scale || 1;
    drawShipSilhouette(skin, scale);

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8,  4);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = this.speedBoost > 0
        ? 'rgba(0, 255, 220, 0.9)'
        : skin.flame;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let shootingStarTimer;
const POWERUP_CHANCE = 0.15;
const SHOOTING_STAR_MIN = 10;
const SHOOTING_STAR_MAX = 20;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function spawnShootingStar() {
  const edge = randInt(0, 3);
  let x, y, angle;
  if (edge === 0) { x = rand(0, W); y = -20;      angle = rand(Math.PI * 0.15, Math.PI * 0.85); }
  else if (edge === 1) { x = W + 20; y = rand(0, H); angle = rand(Math.PI * 0.65, Math.PI * 1.35); }
  else if (edge === 2) { x = rand(0, W); y = H + 20; angle = rand(-Math.PI * 0.85, -Math.PI * 0.15); }
  else { x = -20; y = rand(0, H); angle = rand(-Math.PI * 0.35, Math.PI * 0.35); }
  asteroids.push(new Asteroid(x, y, 1, {
    special: 'shootingStar',
    radius: 9,
    speed: rand(300, 380),
    ttl: rand(2.8, 4.2),
    points: 150,
    angle,
  }));
}

function initGame() {
  ship      = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  shootingStarTimer = rand(SHOOTING_STAR_MIN, SHOOTING_STAR_MAX);
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  shootingStarTimer = rand(SHOOTING_STAR_MIN, SHOOTING_STAR_MAX);
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  // Cambiar de skin en cualquier estado del juego
  if (pressed('KeyC')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  shootingStarTimer -= dt;
  if (shootingStarTimer <= 0) {
    spawnShootingStar();
    shootingStarTimer = rand(SHOOTING_STAR_MIN, SHOOTING_STAR_MAX);
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerUps  = powerUps.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += a.points * (currentSkin().scoreMultiplier || 1);
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        if (!a.special && Math.random() < POWERUP_CHANCE) {
          const type = POWERUP_TYPES[randInt(0, POWERUP_TYPES.length - 1)];
          powerUps.push(new PowerUp(a.x, a.y, type));
        }
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs power-up
  for (const p of powerUps) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'speed') ship.speedBoost = 5;
      else if (p.type === 'shield') ship.shieldTime = 5;
      else if (p.type === 'triple') ship.tripleShot = 5;
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Nave vs asteroide
  for (const a of asteroids) {
    if (a.dead || dist(ship, a) >= ship.radius + a.radius * 0.82) continue;

    if (ship.shieldTime > 0) {
      // El escudo absorbe el asteroide: no se divide ni otorga puntos
      a.dead = true;
      ship.shieldFlash = 0.2;
      explode(a.x, a.y, a.size * 5);
    } else if (ship.invincible <= 0) {
      killShip();
      break;
    }
  }
  asteroids = asteroids.filter(a => !a.dead);

  // Nivel completado
  if (!asteroids.some(a => !a.special)) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  drawShipSilhouette(currentSkin(), 0.45, 1.2);
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);
  let hudY = 46;
  if (ship.speedBoost > 0) {
    ctx.fillStyle = 'rgba(0,255,220,0.95)';
    ctx.fillText(`VELOCIDAD ${ship.speedBoost.toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }
  if (ship.shieldTime > 0) {
    ctx.fillStyle = 'rgba(90,170,255,0.95)';
    ctx.fillText(`ESCUDO ${ship.shieldTime.toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }
  if (ship.tripleShot > 0) {
    ctx.fillStyle = 'rgba(255,95,210,0.95)';
    ctx.fillText(`TRIPLE ${ship.tripleShot.toFixed(1)}s`, 14, hudY);
  }
  ctx.fillStyle = '#fff';

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  const multiplier = currentSkin().scoreMultiplier || 1;
  const scoreBonus = multiplier > 1 ? `  PUNTOS x${multiplier}` : '';
  ctx.fillText(`NAVE  ${currentSkin().name}${scoreBonus}  (C)`, 14, H - 14);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
