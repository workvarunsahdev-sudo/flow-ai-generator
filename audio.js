/**
 * Real fart sounds + game SFX — loads Mixkit MP3 library with pitch variety.
 */
const AudioEngine = (() => {
  let ctx = null;
  let masterGain = null;
  let enabled = true;
  let ready = false;
  const buffers = new Map();

  const FART_BANK = {
    tiny:    ['sounds/tiny.mp3', 'sounds/squeak.mp3', 'sounds/quick.mp3'],
    wet:     ['sounds/wet.mp3', 'sounds/splat.mp3', 'sounds/accident.mp3'],
    medium:  ['sounds/cartoon.mp3', 'sounds/strong.mp3', 'sounds/trumpet.mp3', 'sounds/deflate.mp3'],
    big:     ['sounds/brap.mp3', 'sounds/long.mp3', 'sounds/triple.mp3', 'sounds/fail.mp3'],
  };

  const CDN_BASE = 'https://cdn.jsdelivr.net/gh/workvarunsahdev-sudo/flow-ai-generator@cursor/fart-game-cec1/sounds/';

  const TIER_BANKS = [
    ['tiny', 'wet'],
    ['medium', 'wet', 'medium'],
    ['big', 'big', 'medium'],
  ];

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;
    masterGain.connect(ctx.destination);
  }

  async function loadAll() {
    init();
    const files = new Set();
    Object.values(FART_BANK).flat().forEach((f) => files.add(f));

    await Promise.all([...files].map(async (file) => {
      const urls = [file, CDN_BASE + file.replace('sounds/', '')];
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const ab = await res.arrayBuffer();
          buffers.set(file, await ctx.decodeAudioData(ab));
          return;
        } catch { /* try next */ }
      }
      console.warn('SFX load failed:', file);
    }));
    ready = buffers.size > 0;
  }

  function resume() {
    init();
    if (ctx.state === 'suspended') ctx.resume();
  }

  function toggle() {
    enabled = !enabled;
    return enabled;
  }

  function isEnabled() { return enabled; }
  function isReady() { return ready; }

  function pick(banks) {
    const bank = banks[Math.floor(Math.random() * banks.length)];
    const list = FART_BANK[bank];
    return list[Math.floor(Math.random() * list.length)];
  }

  function playBuffer(file, opts = {}) {
    if (!enabled || !ctx) return;
    const buf = buffers.get(file);
    if (!buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = opts.rate ?? (0.88 + Math.random() * 0.28);
    if (opts.detune) src.detune.value = opts.detune;

    const gain = ctx.createGain();
    const vol = opts.vol ?? 1;
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + buf.duration / src.playbackRate.value + 0.05);

    if (opts.lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.lowpass;
      src.connect(f);
      f.connect(gain);
    } else {
      src.connect(gain);
    }

    gain.connect(masterGain);
    src.start(t);
  }

  function fart(tier = 0, rainbow = false) {
    if (!enabled || !ctx) return;
    resume();

    if (rainbow) {
      playBuffer(pick(['big']), { vol: 1.1, rate: 0.95 });
      setTimeout(() => playBuffer(pick(['medium']), { vol: 0.7, rate: 1.2, detune: 200 }), 120);
      setTimeout(() => playBuffer(pick(['wet']), { vol: 0.5, rate: 1.4 }), 240);
      return;
    }

    const banks = TIER_BANKS[Math.min(tier, 2)];
    playBuffer(pick(banks), { vol: 0.7 + tier * 0.15 });

    // Layer a second subtle variant for richness on big farts
    if (tier >= 1 && Math.random() < 0.6) {
      setTimeout(() => playBuffer(pick(['tiny', 'wet']), { vol: 0.25 + tier * 0.1, rate: 0.75 + Math.random() * 0.3 }), 80);
    }
  }

  function chargeTick(intensity) {
    if (!enabled || !ctx) return;
    playBuffer(pick(['tiny']), { vol: 0.08 + intensity * 0.12, rate: 0.6 + intensity * 0.4, lowpass: 400 });
  }

  function silentPoot() {
    if (!enabled || !ctx) return;
    playBuffer(pick(['tiny']), { vol: 0.15, rate: 0.7, lowpass: 600 });
  }

  function playTone(freq, duration, type = 'sine', vol = 0.2) {
    if (!enabled || !ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.05);
  }

  function hit() {
    playTone(523, 0.08, 'square', 0.15);
    playTone(784, 0.06, 'square', 0.1);
  }

  function combo(level) {
    const freqs = [440, 554, 659, 784, 988];
    playTone(freqs[Math.min(level, freqs.length - 1)], 0.1, 'sine', 0.2);
  }

  function guestGasp() {
    playBuffer(pick(['wet']), { vol: 0.3, rate: 1.5 });
    playTone(900, 0.12, 'sine', 0.15);
  }

  function guestFlee() {
    playBuffer(pick(['medium']), { vol: 0.35, rate: 1.3 });
  }

  function dogBark() {
    playTone(280, 0.07, 'square', 0.25);
    setTimeout(() => playTone(220, 0.1, 'square', 0.2), 70);
  }

  function fanSpin() {
    playTone(120, 0.3, 'sawtooth', 0.08);
  }

  function beanPickup() {
    playTone(660, 0.06, 'sine', 0.2);
    playTone(880, 0.08, 'sine', 0.15);
  }

  function suspicionRise() {
    playTone(180, 0.25, 'sawtooth', 0.12);
  }

  function gameOver() {
    playBuffer(pick(['big']), { vol: 0.5, rate: 0.6 });
    setTimeout(() => playTone(150, 0.4, 'sawtooth', 0.2), 300);
  }

  function waveStart() {
    playTone(330, 0.1, 'square', 0.15);
    setTimeout(() => playTone(440, 0.1, 'square', 0.15), 100);
    setTimeout(() => playTone(550, 0.15, 'square', 0.2), 200);
  }

  function uiClick() {
    playTone(600, 0.05, 'sine', 0.12);
  }

  return {
    init, loadAll, resume, toggle, isEnabled, isReady,
    fart, chargeTick, silentPoot, hit, combo,
    guestGasp, guestFlee, dogBark, fanSpin,
    beanPickup, suspicionRise, gameOver, waveStart, uiClick,
  };
})();
