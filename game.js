/**
 * TOOT COMMANDO — Mobile-only 2D stealth-fart game (touch controls)
 */
(() => {
  'use strict';

  const GAME_W = 540;
  const GAME_H = 900;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W = GAME_W;
  let H = GAME_H;

  const $ = (id) => document.getElementById(id);
  const ui = {
    score: $('score'),
    combo: $('combo'),
    wave: $('wave'),
    gasMeter: $('gas-meter'),
    suspicionMeter: $('suspicion-meter'),
    chargeBar: $('charge-bar'),
    chargeFill: $('charge-fill'),
    chargeLabel: $('charge-label'),
    toast: $('toast'),
    screenStart: $('screen-start'),
    screenOver: $('screen-over'),
    screenDesktop: $('screen-desktop'),
    touchControls: $('touch-controls'),
    overTitle: $('over-title'),
    overMsg: $('over-msg'),
    finalScore: $('final-score'),
    highScoreDisplay: $('high-score-display'),
    btnStart: $('btn-start'),
    btnRetry: $('btn-retry'),
    btnToot: $('btn-toot'),
    btnSilent: $('btn-silent'),
    soundToggle: $('sound-toggle'),
  };

  let running = false;
  let lastTime = 0;
  let score = 0;
  let combo = 1;
  let comboTimer = 0;
  let wave = 1;
  let gas = 100;
  let suspicion = 0;
  let shake = 0;
  let tacoMode = false;
  let highScore = parseInt(localStorage.getItem('tootHighScore') || '0', 10);
  let chargeStart = 0;
  let lastAimAngle = -Math.PI / 2;

  const moveInput = { x: 0, y: 0 };
  const aimInput = { x: 0, y: 0 };

  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  let player = null;
  let guests = [];
  let particles = [];
  let gasClouds = [];
  let beans = [];
  let fans = [];
  let dogs = [];
  let furniture = [];
  let floatingTexts = [];
  let waveTimer = 0;

  const GUEST_NAMES = [
    'Baron von Snoot', 'Lady Windemere', 'Sir Reginald', 'Countess Pomp',
    'Duke Flatula', 'Madame Bouquet', 'Lord Stiffupper', 'Princess Gassy',
    'Chef Beanington', 'Detective Noseworthy', 'Aunt Mildred', 'Uncle Herb',
  ];

  const GUEST_QUOTES = [
    'Did someone...?', 'How dreadful!', 'My pearls!', 'The AUDACITY!',
    'Was that YOU?!', 'I need fresh air!', 'Unbelievable!', 'Good heavens!',
    'Someone open a window!', 'This is a formal event!', 'I blame the dog!',
  ];

  // ─── Entity factories ───────────────────────────────────────────

  function createPlayer() {
    return {
      x: W / 2, y: H - 100,
      vx: 0, vy: 0,
      radius: 22,
      angle: 0,
      charge: 0,
      charging: false,
      buttInflate: 0,
      color: '#7fff5c',
      speed: 220,
    };
  }

  function createGuest(x, y) {
    const facing = Math.random() < 0.5 ? 1 : -1;
    return {
      x, y,
      vx: 0, vy: 0,
      radius: 20,
      facing,
      angle: facing > 0 ? 0 : Math.PI,
      state: 'idle', // idle, sniff, flee, stunned
      stateTimer: 0,
      name: GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)],
      suspicion: 0,
      gasExposure: 0,
      color: `hsl(${Math.random() * 60 + 200}, 50%, 65%)`,
      speed: 80 + wave * 10,
      wobble: Math.random() * Math.PI * 2,
    };
  }

  function createDog(x, y) {
    return {
      x, y, vx: 0, vy: 0,
      radius: 16,
      angle: 0,
      state: 'patrol',
      stateTimer: 0,
      speed: 140 + wave * 15,
      patrolTarget: { x, y },
      color: '#c4a35a',
    };
  }

  function createFan(x, y, angle) {
    return {
      x, y, angle,
      radius: 28,
      spin: 0,
      spinSpeed: 0,
      knocked: false,
      wobble: 0,
    };
  }

  function createBean(x, y) {
    return { x, y, radius: 10, bob: Math.random() * Math.PI * 2, collected: false };
  }

  function createFurniture(x, y, w, h, type) {
    return { x, y, w, h, type, vx: 0, vy: 0, angle: 0 };
  }

  // ─── Level setup ──────────────────────────────────────────────────

  function setupLevel() {
    guests = [];
    dogs = [];
    fans = [];
    beans = [];
    furniture = [];
    gasClouds = [];
    particles = [];
    floatingTexts = [];

    // Room boundary furniture
    furniture.push(createFurniture(60, 80, 120, 30, 'table'));
    furniture.push(createFurniture(W - 180, 80, 120, 30, 'table'));
    furniture.push(createFurniture(200, 200, 80, 80, 'sofa'));
    furniture.push(createFurniture(W - 280, 350, 80, 80, 'sofa'));
    furniture.push(createFurniture(W / 2 - 40, 50, 80, 20, 'buffet'));
    furniture.push(createFurniture(30, H / 2, 20, 100, 'plant'));
    furniture.push(createFurniture(W - 50, H / 2, 20, 100, 'plant'));

    fans.push(createFan(150, H / 2, 0));
    fans.push(createFan(W - 150, H / 2, Math.PI));

    const guestCount = 3 + wave;
    for (let i = 0; i < guestCount; i++) {
      const x = 120 + Math.random() * (W - 240);
      const y = 120 + Math.random() * (H - 240);
      guests.push(createGuest(x, y));
    }

    if (wave >= 2) {
      dogs.push(createDog(80, H - 80));
    }
    if (wave >= 3) {
      dogs.push(createDog(W - 80, H - 80));
    }

    const beanCount = 4 + Math.floor(wave / 2);
    for (let i = 0; i < beanCount; i++) {
      beans.push(createBean(
        80 + Math.random() * (W - 160),
        80 + Math.random() * (H - 160)
      ));
    }

    player = createPlayer();
    AudioEngine.waveStart();
    showToast(`WAVE ${wave} — Clear the room!`);
  }

  // ─── Fart mechanics ───────────────────────────────────────────────

  function getChargeTier(charge) {
    if (charge < 0.5) return 0;
    if (charge < 1.5) return 1;
    return 2;
  }

  function getChargeLabel(tier, rainbow) {
    if (rainbow) return '🌈 RAINBOW NUKE';
    return ['POOT', 'BRAAAP', 'MEGA BLAST'][tier];
  }

  function getAimDirection() {
    const len = Math.hypot(aimInput.x, aimInput.y);
    if (len > 0.15) {
      lastAimAngle = Math.atan2(aimInput.y, aimInput.x);
    }
    return { nx: Math.cos(lastAimAngle), ny: Math.sin(lastAimAngle) };
  }

  function releaseFart(silent = false) {
    if (!running) return;

    let tier, power, cost, radius;
    const charge = player.charging ? (performance.now() - chargeStart) / 1000 : 0;
    const rainbow = charge >= 3 && gas >= 30;

    if (silent) {
      tier = 0; power = 80; cost = 5; radius = 40;
      AudioEngine.silentPoot();
      addFloatingText(player.x, player.y - 30, 'shh~', '#a8d8ff', 0.8);
    } else {
      tier = getChargeTier(charge);
      const powers = [120, 220, 380];
      const costs = [12, 25, 45];
      const radii = [55, 90, 140];
      power = powers[tier];
      cost = costs[tier];
      radius = radii[tier];
      if (rainbow) { power *= 1.8; cost = 50; radius = 180; }
      AudioEngine.fart(tier, rainbow);
    }

    if (gas < cost) {
      showToast('Not enough gas! Eat beans! 🫘');
      player.charging = false;
      ui.chargeBar.classList.add('hidden');
      ui.btnToot.classList.remove('charging');
      return;
    }

    gas -= cost;
    player.buttInflate = 1;
    shake = 3 + tier * 2;

    const { nx, ny } = getAimDirection();

    // Recoil
    player.vx -= nx * power * 0.3;
    player.vy -= ny * power * 0.3;

    // Spawn gas cloud
    gasClouds.push({
      x: player.x + nx * 25,
      y: player.y + ny * 25,
      vx: nx * power * 0.8,
      vy: ny * power * 0.8,
      radius: radius * 0.4,
      maxRadius: radius,
      life: 3 + tier,
      maxLife: 3 + tier,
      tier,
      rainbow,
      damage: 10 + tier * 15,
    });

    // Burst particles
    const pCount = 15 + tier * 10 + (rainbow ? 30 : 0);
    for (let i = 0; i < pCount; i++) {
      const a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.5;
      const spd = power * (0.3 + Math.random() * 0.7);
      particles.push({
        x: player.x + nx * 20,
        y: player.y + ny * 20,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.5 + Math.random() * 1,
        maxLife: 1.5,
        size: 3 + Math.random() * 6,
        color: rainbow
          ? `hsl(${Math.random() * 360}, 80%, 60%)`
          : `hsl(${60 + Math.random() * 40}, 70%, ${40 + Math.random() * 30}%)`,
      });
    }

    player.charging = false;
    ui.chargeBar.classList.add('hidden');
    ui.btnToot.classList.remove('charging');
  }

  // ─── Collision helpers ────────────────────────────────────────────

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function circleRect(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    return Math.hypot(cx - closestX, cy - closestY) < cr;
  }

  function resolveCircleRect(entity, rect) {
    const cx = entity.x;
    const cy = entity.y;
    const cr = entity.radius;
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    const d = Math.hypot(dx, dy);
    if (d < cr && d > 0) {
      const overlap = cr - d;
      entity.x += (dx / d) * overlap;
      entity.y += (dy / d) * overlap;
    } else if (d === 0) {
      entity.x += cr;
    }
  }

  // ─── Game logic updates ───────────────────────────────────────────

  function addScore(pts, x, y, text) {
    const multiplied = Math.round(pts * combo);
    score += multiplied;
    comboTimer = 3;
    addFloatingText(x, y, text || `+${multiplied}`, '#ffd93d');
    AudioEngine.hit();
  }

  function addCombo() {
    combo = Math.min(combo + 1, 10);
    comboTimer = 4;
    AudioEngine.combo(combo);
    showToast(`COMBO x${combo}! 🔥`);
  }

  function addFloatingText(x, y, text, color = '#ffd93d', scale = 1) {
    floatingTexts.push({ x, y, text, color, life: 1.5, maxLife: 1.5, scale });
  }

  function showToast(msg) {
    ui.toast.textContent = msg;
    ui.toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => ui.toast.classList.add('hidden'), 2000);
  }

  function updatePlayer(dt) {
    const p = player;
    const mx = moveInput.x;
    const my = moveInput.y;
    const moveLen = Math.hypot(mx, my);
    if (moveLen > 0.1) {
      p.vx += (mx / moveLen) * p.speed * dt * 3;
      p.vy += (my / moveLen) * p.speed * dt * 3;
    }

    p.vx *= 0.85;
    p.vy *= 0.85;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(p.radius, Math.min(W - p.radius, p.x));
    p.y = Math.max(p.radius, Math.min(H - p.radius, p.y));

    furniture.forEach((f) => resolveCircleRect(p, f));

    const aimLen = Math.hypot(aimInput.x, aimInput.y);
    if (aimLen > 0.15) {
      lastAimAngle = Math.atan2(aimInput.y, aimInput.x);
    }
    p.angle = lastAimAngle;

    if (p.charging) {
      p.charge = (performance.now() - chargeStart) / 1000;
      const tier = getChargeTier(p.charge);
      const rainbow = p.charge >= 3;
      ui.chargeFill.style.width = `${Math.min(p.charge / 3 * 100, 100)}%`;
      ui.chargeLabel.textContent = getChargeLabel(tier, rainbow);
      p.buttInflate = 0.3 + Math.min(p.charge / 3, 1) * 0.7;

      if (Math.random() < 0.15) {
        AudioEngine.chargeTick(p.charge / 3);
        particles.push({
          x: p.x - Math.cos(p.angle) * 15,
          y: p.y - Math.sin(p.angle) * 15,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          life: 0.3,
          maxLife: 0.3,
          size: 2,
          color: '#7fff5c',
        });
      }
    } else {
      p.buttInflate *= 0.9;
    }

    // Passive gas regen
    gas = Math.min(100, gas + 3 * dt);
  }

  function updateGuests(dt) {
    guests.forEach((g) => {
      g.wobble += dt * 3;
      g.stateTimer -= dt;

      if (g.state === 'flee') {
        const dx = g.x - player.x;
        const dy = g.y - player.y;
        const len = Math.hypot(dx, dy) || 1;
        g.vx = (dx / len) * g.speed * 2;
        g.vy = (dy / len) * g.speed * 2;
        g.facing = dx > 0 ? 1 : -1;
        if (g.x < -50 || g.x > W + 50 || g.y < -50 || g.y > H + 50) {
          g.dead = true;
          addScore(200, g.x, g.y, 'FLED! +200');
          addCombo();
          AudioEngine.guestFlee();
        }
      } else if (g.state === 'stunned') {
        g.vx *= 0.8;
        g.vy *= 0.8;
        if (g.stateTimer <= 0) g.state = 'idle';
      } else if (g.state === 'sniff') {
        // Turn toward nearest gas
        let nearest = null, nearDist = Infinity;
        gasClouds.forEach((c) => {
          const d = dist(g, c);
          if (d < nearDist) { nearDist = d; nearest = c; }
        });
        if (nearest && nearDist < 150) {
          const dx = nearest.x - g.x;
          g.facing = dx > 0 ? 1 : -1;
          g.angle = g.facing > 0 ? 0 : Math.PI;
        }
        if (g.stateTimer <= 0) {
          g.state = 'idle';
          // Check if facing player while suspicious
          if (g.suspicion > 50 && isFacingPlayer(g)) {
            g.state = 'accuse';
            g.stateTimer = 2;
            AudioEngine.guestGasp();
            addFloatingText(g.x, g.y - 30, 'WAS THAT YOU?!', '#ff4757');
            suspicion += 25;
            AudioEngine.suspicionRise();
          }
        }
      } else {
        // Wander
        if (g.stateTimer <= 0) {
          g.vx = (Math.random() - 0.5) * g.speed;
          g.vy = (Math.random() - 0.5) * g.speed;
          g.stateTimer = 1 + Math.random() * 3;
          if (Math.random() < 0.3) g.facing *= -1;
        }
      }

      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.x = Math.max(g.radius, Math.min(W - g.radius, g.x));
      g.y = Math.max(g.radius, Math.min(H - g.radius, g.y));
      furniture.forEach((f) => resolveCircleRect(g, f));

      g.gasExposure *= 0.95;
      g.suspicion = Math.max(0, g.suspicion - 5 * dt);
    });

    guests = guests.filter((g) => !g.dead);
  }

  function isFacingPlayer(g) {
    const dx = player.x - g.x;
    return (g.facing > 0 && dx > 0) || (g.facing < 0 && dx < 0);
  }

  function updateDogs(dt) {
    dogs.forEach((d) => {
      d.stateTimer -= dt;

      // Sniff gas trails
      let nearest = null, nearDist = Infinity;
      gasClouds.forEach((c) => {
        const dist2 = dist(d, c);
        if (dist2 < nearDist) { nearDist = dist2; nearest = c; }
      });

      if (nearest && nearDist < 200) {
        d.state = 'track';
        const dx = nearest.x - d.x;
        const dy = nearest.y - d.y;
        const len = Math.hypot(dx, dy) || 1;
        d.vx = (dx / len) * d.speed * 1.5;
        d.vy = (dy / len) * d.speed * 1.5;
        d.angle = Math.atan2(dy, dx);

        if (nearDist < 30) {
          // Track to player
          const pdx = player.x - d.x;
          const pdy = player.y - d.y;
          const plen = Math.hypot(pdx, pdy) || 1;
          d.vx = (pdx / plen) * d.speed * 2;
          d.vy = (pdy / plen) * d.speed * 2;
        }
      } else if (d.stateTimer <= 0) {
        d.state = 'patrol';
        const dx = d.patrolTarget.x - d.x;
        const dy = d.patrolTarget.y - d.y;
        if (Math.hypot(dx, dy) < 20) {
          d.patrolTarget = {
            x: 60 + Math.random() * (W - 120),
            y: 60 + Math.random() * (H - 120),
          };
          d.stateTimer = 2 + Math.random() * 3;
        }
        const len = Math.hypot(dx, dy) || 1;
        d.vx = (dx / len) * d.speed;
        d.vy = (dy / len) * d.speed;
        d.angle = Math.atan2(dy, dx);
      }

      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.x = Math.max(d.radius, Math.min(W - d.radius, d.x));
      d.y = Math.max(d.radius, Math.min(H - d.radius, d.y));

      if (dist(d, player) < d.radius + player.radius) {
        suspicion += 40 * dt;
        if (Math.random() < 0.02) {
          AudioEngine.dogBark();
          addFloatingText(d.x, d.y - 20, 'WOOF! 🐕', '#c4a35a');
        }
      }
    });
  }

  function updateGasClouds(dt) {
    gasClouds.forEach((c) => {
      c.life -= dt;
      c.radius = Math.min(c.maxRadius, c.radius + c.maxRadius * 0.5 * dt);

      // Fan interaction
      fans.forEach((f) => {
        if (f.knocked) return;
        const d = dist(c, f);
        if (d < 80) {
          const pushAngle = f.angle;
          c.vx += Math.cos(pushAngle) * 60 * dt;
          c.vy += Math.sin(pushAngle) * 60 * dt;
        }
      });

      c.vx *= 0.97;
      c.vy *= 0.97;
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      // Hit guests
      guests.forEach((g) => {
        if (dist(c, g) < c.radius + g.radius) {
          g.gasExposure += c.damage * dt;
          if (g.gasExposure > 30 && g.state !== 'flee') {
            const stealth = !isFacingPlayer(g);
            if (stealth) {
              addScore(150, g.x, g.y - 20, 'STEALTH! +150');
              addCombo();
            } else {
              addScore(50, g.x, g.y - 20, '+50');
              g.suspicion += 30;
              g.state = 'sniff';
              g.stateTimer = 2;
              AudioEngine.guestGasp();
              suspicion += 8;
            }

            if (g.gasExposure > 80) {
              g.state = 'flee';
              g.stateTimer = 5;
              addFloatingText(g.x, g.y - 40, GUEST_QUOTES[Math.floor(Math.random() * GUEST_QUOTES.length)], '#ff6bcb');
            }
          }
        }
      });

      // Hit fans
      fans.forEach((f) => {
        if (!f.knocked && dist(c, f) < c.radius + f.radius) {
          f.knocked = true;
          f.spinSpeed = 15;
          f.wobble = 0.5;
          AudioEngine.fanSpin();
          addScore(100, f.x, f.y, 'FAN HIT! +100');
          addCombo();
        }
      });
    });

    gasClouds = gasClouds.filter((c) => c.life > 0);
  }

  function updateFans(dt) {
    fans.forEach((f) => {
      if (f.knocked) {
        f.spin += f.spinSpeed * dt;
        f.spinSpeed *= 0.98;
        f.wobble *= 0.95;

        // Spread nearby gas
        gasClouds.forEach((c) => {
          if (dist(c, f) < 100) {
            const a = f.angle + f.spin;
            c.vx += Math.cos(a) * 100 * dt;
            c.vy += Math.sin(a) * 100 * dt;
            c.radius = Math.min(c.maxRadius * 1.5, c.radius + 20 * dt);
          }
        });
      }
    });
  }

  function updateBeans(dt) {
    beans.forEach((b) => {
      if (b.collected) return;
      b.bob += dt * 4;
      if (dist(b, player) < b.radius + player.radius + 5) {
        b.collected = true;
        gas = Math.min(100, gas + 30);
        addScore(25, b.x, b.y, '+25 🫘');
        AudioEngine.beanPickup();
        for (let i = 0; i < 8; i++) {
          particles.push({
            x: b.x, y: b.y,
            vx: (Math.random() - 0.5) * 100,
            vy: (Math.random() - 0.5) * 100,
            life: 0.5,
            maxLife: 0.5,
            size: 4,
            color: '#8B4513',
          });
        }
      }
    });
  }

  function updateParticles(dt) {
    particles.forEach((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
    });
    particles = particles.filter((p) => p.life > 0);
  }

  function updateFloatingTexts(dt) {
    floatingTexts.forEach((t) => {
      t.life -= dt;
      t.y -= 40 * dt;
    });
    floatingTexts = floatingTexts.filter((t) => t.life > 0);
  }

  function updateCombo(dt) {
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }
  }

  function updateWave(dt) {
    waveTimer -= dt;
    if (guests.length === 0 && running) {
      wave++;
      waveTimer = 2;
      setupLevel();
    }
  }

  function checkGameOver() {
    if (suspicion >= 100) {
      endGame(false, 'Everyone knows it was you. The party is ruined.');
    }
  }

  // ─── Rendering ────────────────────────────────────────────────────

  function drawRoom() {
    // Floor
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#3d2b5e');
    grad.addColorStop(1, '#2a1f3d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Floor pattern
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Chandelier
    ctx.fillStyle = 'rgba(255,215,0,0.15)';
    ctx.beginPath();
    ctx.arc(W / 2, 30, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,215,0,0.4)';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + performance.now() / 2000;
      ctx.beginPath();
      ctx.arc(W / 2 + Math.cos(a) * 20, 30 + Math.sin(a) * 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFurniture(f) {
    ctx.save();
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.rotate(f.angle);
    const colors = {
      table: '#6b4423',
      sofa: '#4a3060',
      buffet: '#5c4033',
      plant: '#2d5a27',
    };
    ctx.fillStyle = colors[f.type] || '#555';
    ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);

    if (f.type === 'plant') {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(0, -f.h / 2 - 10, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.type === 'table') {
      ctx.fillStyle = 'rgba(255,215,0,0.3)';
      ctx.fillRect(-f.w / 4, -f.h / 2 - 5, f.w / 2, 8);
    }
    ctx.restore();
  }

  function drawFan(f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.knocked) ctx.rotate(f.wobble * Math.sin(performance.now() / 100));

    // Stand
    ctx.fillStyle = '#888';
    ctx.fillRect(-3, 0, 6, 20);

    // Blades
    ctx.save();
    ctx.rotate(f.knocked ? f.spin : performance.now() / 500);
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillStyle = f.knocked ? '#ff6bcb' : '#aaa';
      ctx.beginPath();
      ctx.ellipse(0, -18, 6, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Center
    ctx.fillStyle = '#666';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    if (f.knocked) {
      ctx.fillStyle = '#ffd93d';
      ctx.font = 'bold 10px Nunito';
      ctx.textAlign = 'center';
      ctx.fillText('💨', 0, -30);
    }
    ctx.restore();
  }

  function drawBean(b) {
    if (b.collected) return;
    const bob = Math.sin(b.bob) * 3;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5C2E0A';
    ctx.beginPath();
    ctx.ellipse(-2, -2, 3, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🫘', 0, -14);
    ctx.restore();
  }

  function drawGuest(g) {
    ctx.save();
    ctx.translate(g.x, g.y);

    // Body
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, g.radius, g.radius * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#f5d0a9';
    ctx.beginPath();
    ctx.arc(g.facing * 8, -g.radius - 8, 12, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    const eyeX = g.facing * 10;
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(eyeX - 3, -g.radius - 10, 2, 0, Math.PI * 2);
    ctx.arc(eyeX + 3, -g.radius - 10, 2, 0, Math.PI * 2);
    ctx.fill();

    // State indicators
    if (g.state === 'sniff') {
      ctx.font = '14px sans-serif';
      ctx.fillText('👃', 0, -g.radius - 28);
    } else if (g.state === 'flee') {
      ctx.font = '14px sans-serif';
      ctx.fillText('😱', 0, -g.radius - 28);
    } else if (g.gasExposure > 20) {
      ctx.font = '12px sans-serif';
      ctx.fillText('💀', 0, -g.radius - 28);
    }

    // Suspicion bar
    if (g.suspicion > 10) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(-15, g.radius + 5, 30, 4);
      ctx.fillStyle = `hsl(${120 - g.suspicion}, 80%, 50%)`;
      ctx.fillRect(-15, g.radius + 5, 30 * (g.suspicion / 100), 4);
    }

    ctx.restore();
  }

  function drawDog(d) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);

    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.radius, d.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.radius, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#a08040';
    ctx.beginPath();
    ctx.ellipse(d.radius + 2, -8, 5, 8, 0.3, 0, Math.PI * 2);
    ctx.ellipse(d.radius + 2, 8, 5, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(d.radius + 8, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    if (d.state === 'track') {
      ctx.font = '12px sans-serif';
      ctx.fillText('👃', 0, -20);
    }

    ctx.restore();
  }

  function drawPlayer(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    // Body
    ctx.fillStyle = tacoMode ? '#ff6b35' : p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius, p.radius * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Face (front)
    ctx.rotate(-p.angle);
    ctx.fillStyle = '#f5d0a9';
    ctx.beginPath();
    ctx.arc(0, -5, 14, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(-5, -7, 3, 0, Math.PI * 2);
    ctx.arc(5, -7, 3, 0, Math.PI * 2);
    ctx.fill();

    // Mischievous grin
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Butt (back)
    ctx.rotate(p.angle);
    const buttSize = 8 + p.buttInflate * 12;
    ctx.fillStyle = tacoMode ? '#ffd93d' : '#5cb83a';
    ctx.beginPath();
    ctx.arc(-p.radius + 2, 0, buttSize, 0, Math.PI * 2);
    ctx.fill();

    if (p.buttInflate > 0.5) {
      ctx.font = `${10 + p.buttInflate * 8}px sans-serif`;
      ctx.fillText('💨', -p.radius - 5, -buttSize);
    }

    if (tacoMode) {
      ctx.font = '16px sans-serif';
      ctx.fillText('🌮', 0, -25);
    }

    ctx.restore();
  }

  function drawGasCloud(c) {
    const alpha = (c.life / c.maxLife) * 0.5;
    const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.radius);
    if (c.rainbow) {
      grad.addColorStop(0, `hsla(${(performance.now() / 10) % 360}, 80%, 60%, ${alpha})`);
      grad.addColorStop(0.5, `hsla(${(performance.now() / 10 + 120) % 360}, 70%, 50%, ${alpha * 0.6})`);
      grad.addColorStop(1, 'transparent');
    } else {
      grad.addColorStop(0, `hsla(80, 70%, 50%, ${alpha})`);
      grad.addColorStop(0.6, `hsla(60, 60%, 40%, ${alpha * 0.4})`);
      grad.addColorStop(1, 'transparent');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticle(p) {
    const alpha = p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawFloatingText(t) {
    const alpha = t.life / t.maxLife;
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${16 * t.scale}px Bangers, cursive`;
    ctx.fillStyle = t.color;
    ctx.textAlign = 'center';
    ctx.fillText(t.text, t.x, t.y);
    ctx.globalAlpha = 1;
  }

  function updateUI() {
    ui.score.textContent = score;
    ui.combo.textContent = `x${combo}`;
    ui.wave.textContent = wave;
    ui.gasMeter.style.width = `${gas}%`;
    ui.suspicionMeter.style.width = `${suspicion}%`;
  }

  function render() {
    ctx.save();
    if (shake > 0) {
      const sx = (Math.random() - 0.5) * shake * 2;
      const sy = (Math.random() - 0.5) * shake * 2;
      ctx.translate(sx, sy);
      shake *= 0.9;
      if (shake < 0.1) shake = 0;
    }

    drawRoom();
    furniture.forEach(drawFurniture);
    fans.forEach(drawFan);
    beans.forEach(drawBean);
    gasClouds.forEach(drawGasCloud);
    guests.forEach(drawGuest);
    dogs.forEach(drawDog);
    if (player) drawPlayer(player);
    particles.forEach(drawParticle);
    floatingTexts.forEach(drawFloatingText);

    ctx.restore();
    updateUI();
  }

  // ─── Game loop ────────────────────────────────────────────────────

  function update(dt) {
    if (!running) return;
    updatePlayer(dt);
    updateGuests(dt);
    updateDogs(dt);
    updateGasClouds(dt);
    updateFans(dt);
    updateBeans(dt);
    updateParticles(dt);
    updateFloatingTexts(dt);
    updateCombo(dt);
    updateWave(dt);
    suspicion = Math.max(0, suspicion - 2 * dt);
    checkGameOver();
  }

  function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ─── Touch input ──────────────────────────────────────────────────

  function createJoystick(zoneEl, knobEl, maxRadius, output) {
    const state = { touchId: null };

    function center() {
      const r = zoneEl.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    }

    function setKnob(dx, dy) {
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxRadius);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;
      knobEl.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
      output.x = kx / maxRadius;
      output.y = ky / maxRadius;
    }

    function reset() {
      state.touchId = null;
      output.x = 0;
      output.y = 0;
      knobEl.style.transform = 'translate(-50%, -50%)';
    }

    zoneEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (state.touchId !== null) continue;
        state.touchId = t.identifier;
        const { cx, cy } = center();
        setKnob(t.clientX - cx, t.clientY - cy);
      }
    }, { passive: false });

    zoneEl.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== state.touchId) continue;
        const { cx, cy } = center();
        setKnob(t.clientX - cx, t.clientY - cy);
      }
    }, { passive: false });

    function endTouch(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === state.touchId) reset();
      }
    }

    zoneEl.addEventListener('touchend', endTouch);
    zoneEl.addEventListener('touchcancel', endTouch);
  }

  function setupTouchControls() {
    createJoystick($('zone-move'), $('knob-move'), 42, moveInput);
    createJoystick($('zone-aim'), $('knob-aim'), 38, aimInput);

    ui.btnToot.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (!running) return;
      chargeStart = performance.now();
      player.charging = true;
      ui.chargeBar.classList.remove('hidden');
      ui.btnToot.classList.add('charging');
      AudioEngine.resume();
    }, { passive: false });

    ui.btnToot.addEventListener('touchend', (e) => {
      e.preventDefault();
      if (!running || !player.charging) return;
      releaseFart(false);
    });

    ui.btnToot.addEventListener('touchcancel', (e) => {
      e.preventDefault();
      if (player.charging) releaseFart(false);
    });

    ui.btnSilent.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (!running) return;
      releaseFart(true);
      ui.btnSilent.style.transform = 'scale(0.88)';
    }, { passive: false });

    ui.btnSilent.addEventListener('touchend', () => {
      ui.btnSilent.style.transform = '';
    });

    // Taco Tuesday easter egg: triple-tap combo pill
    let tacoTaps = 0;
    let tacoTapTimer = null;
    ui.combo.parentElement.addEventListener('touchstart', (e) => {
      if (!running) return;
      tacoTaps++;
      clearTimeout(tacoTapTimer);
      tacoTapTimer = setTimeout(() => { tacoTaps = 0; }, 600);
      if (tacoTaps >= 3) {
        tacoTaps = 0;
        tacoMode = !tacoMode;
        showToast(tacoMode ? '🌮 TACO TUESDAY!' : 'Taco mode off');
        AudioEngine.uiClick();
      }
    });
  }

  function resizeCanvas() {
    canvas.width = GAME_W;
    canvas.height = GAME_H;
    W = GAME_W;
    H = GAME_H;
  }

  function preventMobileScroll() {
    document.body.addEventListener('touchmove', (e) => {
      if (e.target === canvas) e.preventDefault();
    }, { passive: false });
  }

  // ─── Game flow ────────────────────────────────────────────────────

  function startGame() {
    AudioEngine.init();
    AudioEngine.resume();
    AudioEngine.uiClick();
    score = 0;
    combo = 1;
    wave = 1;
    gas = 100;
    suspicion = 0;
    tacoMode = false;
    lastAimAngle = -Math.PI / 2;
    running = true;
    ui.screenStart.classList.add('hidden');
    ui.screenOver.classList.add('hidden');
    ui.touchControls.classList.remove('hidden');
    setupLevel();
  }

  function endGame(won, msg) {
    running = false;
    player.charging = false;
    ui.chargeBar.classList.add('hidden');
    ui.btnToot.classList.remove('charging');
    moveInput.x = moveInput.y = 0;
    aimInput.x = aimInput.y = 0;
    AudioEngine.gameOver();
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('tootHighScore', String(highScore));
    }
    ui.overTitle.textContent = won ? '🏆 LEGENDARY!' : '😳 BUSTED!';
    ui.overMsg.textContent = msg;
    ui.finalScore.textContent = score;
    ui.highScoreDisplay.textContent = `High Score: ${highScore}`;
    ui.screenOver.classList.remove('hidden');
  }

  ui.btnStart.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startGame();
  }, { passive: false });

  ui.btnRetry.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startGame();
  }, { passive: false });

  ui.soundToggle.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const on = AudioEngine.toggle();
    ui.soundToggle.textContent = on ? '🔊' : '🔇';
    AudioEngine.uiClick();
  }, { passive: false });

  // Init
  resizeCanvas();
  preventMobileScroll();
  setupTouchControls();

  if (!isTouchDevice) {
    ui.screenDesktop.classList.remove('hidden');
    ui.screenStart.classList.add('hidden');
  }

  window.addEventListener('resize', resizeCanvas);

  requestAnimationFrame(loop);
})();
