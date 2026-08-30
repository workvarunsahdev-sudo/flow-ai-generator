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

  let player = null;
  let guests = [];
  let particles = [];
  let gasClouds = [];
  let beans = [];
  let fans = [];
  let dogs = [];
  let furniture = [];
  let floatingTexts = [];
  let comicBursts = [];
  let waveTimer = 0;

  const COMIC_FARTS = [
    'PFFT!', 'BRAAAP!', 'SPLORT!', 'PHBBBT!', 'BRRRT!', 'PPPFFFFT!',
    'TOOT!', 'BLARP!', 'FWOOMP!', 'SKRT!', 'HONK!', 'BLEGH!',
  ];

  const GUEST_NAMES = [
    'Baron von Snoot', 'Lady Windemere', 'Sir Reginald', 'Countess Pomp',
    'Duke Flatula', 'Madame Bouquet', 'Lord Stiffupper', 'Princess Gassy',
    'Chef Beanington', 'Detective Noseworthy', 'Aunt Mildred', 'Uncle Herb',
    'The Queen\'s Cousin', 'Professor Sniff', 'Karen (she complains)',
  ];

  const GUEST_QUOTES = [
    'GOOD LORD!', 'My heirloom nose!', 'I taste it in my soul!',
    'Was that a HUMAN?!', 'Security!!', 'Not the silk drapes!',
    'I blame the hors d\'oeuvres!', 'This is assault!', 'MY NOSE HAIRS!',
    'Cancel the wedding!', 'I need a new face!', 'Call the Pope!',
    'That was WET!', 'I felt the breeze!', 'Biohazard!!!',
    'Darling, I\'m leaving!', 'My monocle fogged!', 'ABSOLUTELY NOT!',
  ];

  const BUSTED_MSGS = [
    'Everyone knows it was you. The party is ruined forever.',
    'Aunt Mildred disowned you on the spot.',
    'They added your face to the "Do Not Toot" registry.',
    'The dog identified you in a police lineup.',
    'You\'ve been banned from all bean-related events.',
  ];

  const FUNNY_TOASTS = [
    'Nice cheek control!', 'That was moist!', 'Chemical warfare detected!',
    'Stealth toot master!', 'The plants are wilting!', 'Chef is impressed!',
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
    const hue = Math.random() * 60 + 200;
    return {
      x, y,
      vx: 0, vy: 0,
      radius: 22,
      facing,
      angle: facing > 0 ? 0 : Math.PI,
      state: 'idle',
      stateTimer: 0,
      name: GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)],
      suspicion: 0,
      gasExposure: 0,
      suitDark: `hsl(${hue}, 45%, 25%)`,
      suitLight: `hsl(${hue}, 50%, 40%)`,
      hairColor: `hsl(${Math.random() * 40}, 40%, ${20 + Math.random() * 20}%)`,
      fancy: Math.random() < 0.4,
      bubbleText: '',
      bubbleTimer: 0,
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
    showToast(`WAVE ${wave} — Crop-dust the snobs!`);
  }

  function addComicBurst(x, y, text, color = '#e63946', fontSize = 22) {
    comicBursts.push({
      x, y, text, color, fontSize,
      life: 1.2, maxLife: 1.2,
      scale: 0.6 + Math.random() * 0.3,
      rotation: (Math.random() - 0.5) * 0.5,
    });
  }

  function guestSay(g, text) {
    g.bubbleText = text;
    g.bubbleTimer = 2.5;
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
    } else {
      tier = getChargeTier(charge);
      const powers = [120, 220, 380];
      const costs = [12, 25, 45];
      const radii = [55, 90, 140];
      power = powers[tier];
      cost = costs[tier];
      radius = radii[tier];
      if (rainbow) { power *= 1.8; cost = 50; radius = 180; }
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

    AudioEngine.unlock();
    if (silent) {
      AudioEngine.silentPoot();
      addFloatingText(player.x, player.y - 30, 'shh~', '#a8d8ff', 0.8);
    } else {
      AudioEngine.fart(tier, rainbow);
    }

    const comic = silent ? 'shh~' : COMIC_FARTS[Math.floor(Math.random() * COMIC_FARTS.length)];
    const colors = ['#e63946', '#ff6b35', '#7fff5c', '#ffd93d', '#ff6bcb'];
    addComicBurst(
      player.x + Math.cos(lastAimAngle) * 40,
      player.y + Math.sin(lastAimAngle) * 40,
      comic,
      rainbow ? '#ff00ff' : colors[Math.floor(Math.random() * colors.length)],
      18 + tier * 6
    );

    if (!silent && Math.random() < 0.3) {
      showToast(FUNNY_TOASTS[Math.floor(Math.random() * FUNNY_TOASTS.length)]);
    }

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
    const emojis = ['💨', '☁️', '💀', '🫧', '✨'];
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
        emoji: Math.random() < 0.15 ? emojis[Math.floor(Math.random() * emojis.length)] : null,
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
      if (g.bubbleTimer > 0) g.bubbleTimer -= dt;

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
            guestSay(g, GUEST_QUOTES[Math.floor(Math.random() * GUEST_QUOTES.length)]);
            addComicBurst(g.x, g.y - 40, 'PEE-YEW!', '#7fff5c', 16);
            suspicion += 8;
            }

            if (g.gasExposure > 80) {
              g.state = 'flee';
              g.stateTimer = 5;
              const quote = GUEST_QUOTES[Math.floor(Math.random() * GUEST_QUOTES.length)];
              guestSay(g, quote);
              addFloatingText(g.x, g.y - 50, quote, '#ff6bcb', 1.1);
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
      t.y -= 50 * dt;
    });
    floatingTexts = floatingTexts.filter((t) => t.life > 0);
  }

  function updateComicBursts(dt) {
    comicBursts.forEach((b) => { b.life -= dt; });
    comicBursts = comicBursts.filter((b) => b.life > 0);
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
      endGame(false, BUSTED_MSGS[Math.floor(Math.random() * BUSTED_MSGS.length)]);
    }
  }

  // ─── Rendering (delegates to Renderer) ────────────────────────────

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

    Renderer.drawRoom(ctx, W, H);
    furniture.forEach((f) => Renderer.drawFurniture(ctx, f));
    fans.forEach((f) => Renderer.drawFan(ctx, f));
    beans.forEach((b) => Renderer.drawBean(ctx, b));
    gasClouds.forEach((c) => Renderer.drawGasCloud(ctx, c));
    guests.forEach((g) => Renderer.drawGuest(ctx, g));
    dogs.forEach((d) => Renderer.drawDog(ctx, d));
    if (player) {
      const aimLen = Math.hypot(aimInput.x, aimInput.y);
      const aimAngle = aimLen > 0.15 ? Math.atan2(aimInput.y, aimInput.x) : null;
      Renderer.drawPlayer(ctx, player, tacoMode, aimAngle);
    }
    particles.forEach((p) => Renderer.drawParticle(ctx, p));
    comicBursts.forEach((b) => Renderer.drawComicBurst(ctx, b));
    floatingTexts.forEach((t) => Renderer.drawFloatingText(ctx, t));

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
    updateComicBursts(dt);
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
    const state = { pointerId: null };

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
      state.pointerId = null;
      output.x = 0;
      output.y = 0;
      knobEl.style.transform = 'translate(-50%, -50%)';
    }

    function onPointerDown(e) {
      if (state.pointerId !== null) return;
      state.pointerId = e.pointerId;
      zoneEl.setPointerCapture(e.pointerId);
      const { cx, cy } = center();
      setKnob(e.clientX - cx, e.clientY - cy);
      e.preventDefault();
    }

    function onPointerMove(e) {
      if (e.pointerId !== state.pointerId) return;
      const { cx, cy } = center();
      setKnob(e.clientX - cx, e.clientY - cy);
      e.preventDefault();
    }

    function onPointerUp(e) {
      if (e.pointerId !== state.pointerId) return;
      zoneEl.releasePointerCapture(e.pointerId);
      reset();
      e.preventDefault();
    }

    zoneEl.addEventListener('pointerdown', onPointerDown);
    zoneEl.addEventListener('pointermove', onPointerMove);
    zoneEl.addEventListener('pointerup', onPointerUp);
    zoneEl.addEventListener('pointercancel', onPointerUp);
  }

  function setupTouchControls() {
    createJoystick($('zone-move'), $('knob-move'), 42, moveInput);
    createJoystick($('zone-aim'), $('knob-aim'), 38, aimInput);

    function startCharge(e) {
      e.preventDefault();
      if (!running) return;
      AudioEngine.unlock();
      chargeStart = performance.now();
      player.charging = true;
      ui.chargeBar.classList.remove('hidden');
      ui.btnToot.classList.add('charging');
      AudioEngine.resume();
    }

    function endCharge(e) {
      e.preventDefault();
      if (!running || !player.charging) return;
      releaseFart(false);
    }

    ui.btnToot.addEventListener('pointerdown', startCharge);
    ui.btnToot.addEventListener('pointerup', endCharge);
    ui.btnToot.addEventListener('pointercancel', endCharge);
    ui.btnToot.addEventListener('pointerleave', (e) => {
      if (player.charging && e.buttons === 0) endCharge(e);
    });

    ui.btnSilent.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!running) return;
      AudioEngine.unlock();
      releaseFart(true);
      ui.btnSilent.style.transform = 'scale(0.88)';
    });

    ui.btnSilent.addEventListener('pointerup', () => {
      ui.btnSilent.style.transform = '';
    });

    // Taco Tuesday easter egg: triple-tap combo pill
    let tacoTaps = 0;
    let tacoTapTimer = null;
    const comboPill = ui.combo.closest('.stat-pill');
    if (comboPill) {
      comboPill.addEventListener('pointerdown', () => {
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

  async function startGame() {
    AudioEngine.unlock();
    AudioEngine.init();
    ui.btnStart.textContent = 'LOADING FARTS...';
    ui.btnStart.disabled = true;

    const count = await AudioEngine.loadAll();
    await AudioEngine.resume();

    if (count === 0) {
      showToast('Using backup farts — turn volume up! 🔊');
    } else {
      AudioEngine.testFart();
      showToast(`${count} farts loaded! 💨`);
    }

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

  ui.btnStart.addEventListener('click', (e) => {
    e.preventDefault();
    AudioEngine.unlock();
    startGame();
  });
  ui.btnStart.addEventListener('pointerdown', (e) => { AudioEngine.unlock(); });

  ui.btnRetry.addEventListener('click', (e) => {
    e.preventDefault();
    AudioEngine.unlock();
    startGame();
  });
  ui.btnRetry.addEventListener('pointerdown', (e) => { AudioEngine.unlock(); });

  ui.soundToggle.addEventListener('click', (e) => {
    e.preventDefault();
    AudioEngine.unlock();
    const on = AudioEngine.toggle();
    ui.soundToggle.textContent = on ? '🔊' : '🔇';
    AudioEngine.uiClick();
  });

  // Init
  resizeCanvas();
  preventMobileScroll();
  setupTouchControls();

  window.addEventListener('resize', resizeCanvas);

  requestAnimationFrame(loop);
})();
