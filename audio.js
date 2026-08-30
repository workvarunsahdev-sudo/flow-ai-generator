/**
 * Fart sound engine — HTML5 Audio (mobile-safe) + iOS unlock + procedural fallback.
 */
const AudioEngine = (() => {
  let ctx = null;
  let enabled = true;
  let ready = false;
  let unlocked = false;

  const CDN = 'https://cdn.jsdelivr.net/gh/workvarunsahdev-sudo/flow-ai-generator@cursor/fart-game-cec1/sounds/';
  const MIXKIT = 'https://assets.mixkit.co/active_storage/sfx';

  const SOUND_DEFS = [
    { name: 'tiny',    file: 'tiny.mp3',    fallback: `${MIXKIT}/2568/2568-preview.mp3` },
    { name: 'squeak',  file: 'squeak.mp3',  fallback: `${MIXKIT}/2579/2579-preview.mp3` },
    { name: 'quick',   file: 'quick.mp3',   fallback: `${MIXKIT}/2567/2567-preview.mp3` },
    { name: 'wet',     file: 'wet.mp3',     fallback: `${MIXKIT}/2580/2580-preview.mp3` },
    { name: 'splat',   file: 'splat.mp3',   fallback: `${MIXKIT}/2556/2556-preview.mp3` },
    { name: 'accident',file: 'accident.mp3',fallback: `${MIXKIT}/2575/2575-preview.mp3` },
    { name: 'cartoon', file: 'cartoon.mp3', fallback: `${MIXKIT}/2569/2569-preview.mp3` },
    { name: 'strong',  file: 'strong.mp3',  fallback: `${MIXKIT}/2570/2570-preview.mp3` },
    { name: 'trumpet', file: 'trumpet.mp3', fallback: `${MIXKIT}/2577/2577-preview.mp3` },
    { name: 'deflate', file: 'deflate.mp3', fallback: `${MIXKIT}/2573/2573-preview.mp3` },
    { name: 'brap',    file: 'brap.mp3',    fallback: `${MIXKIT}/2576/2576-preview.mp3` },
    { name: 'long',    file: 'long.mp3',    fallback: `${MIXKIT}/2550/2550-preview.mp3` },
    { name: 'triple',  file: 'triple.mp3',  fallback: `${MIXKIT}/2555/2555-preview.mp3` },
    { name: 'fail',    file: 'fail.mp3',    fallback: `${MIXKIT}/2574/2574-preview.mp3` },
  ];

  const BANKS = {
    tiny:   ['tiny', 'squeak', 'quick'],
    wet:    ['wet', 'splat', 'accident'],
    medium: ['cartoon', 'strong', 'trumpet', 'deflate'],
    big:    ['brap', 'long', 'triple', 'fail'],
  };

  const TIER_BANKS = [
    ['tiny', 'wet'],
    ['medium', 'wet', 'medium'],
    ['big', 'big', 'medium'],
  ];

  /** @type {Map<string, { src: string, pool: HTMLAudioElement[] }>} */
  const clips = new Map();

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('WebAudio unavailable', e);
    }
  }

  /** Call synchronously inside tap/click — required for iOS. */
  function unlock() {
    init();
    if (unlocked) return;
    unlocked = true;
    if (!ctx) return;

    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  async function resume() {
    init();
    if (ctx && ctx.state === 'suspended') await ctx.resume();
  }

  function toggle() { enabled = !enabled; return enabled; }
  function isEnabled() { return enabled; }
  function isReady() { return ready; }
  function getLoadedCount() { return clips.size; }

  function tryLoadUrl(url) {
    return new Promise((resolve) => {
      const a = new Audio();
      a.preload = 'auto';
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok ? a : null);
      };
      a.oncanplaythrough = () => finish(true);
      a.onerror = () => finish(false);
      a.src = url;
      a.load();
      setTimeout(() => finish(a.readyState >= 2), 5000);
    });
  }

  async function loadOne(def) {
    // 1. Embedded base64 (always works, real recordings)
    if (typeof SOUND_DATA !== 'undefined' && SOUND_DATA[def.name]) {
      const src = `data:audio/mpeg;base64,${SOUND_DATA[def.name]}`;
      const a = await tryLoadUrl(src);
      if (a) {
        clips.set(def.name, { src, pool: [a] });
        return true;
      }
    }

    const candidates = [
      `sounds/${def.file}`,
      CDN + def.file,
      def.fallback,
    ];
    for (const url of candidates) {
      const a = await tryLoadUrl(url);
      if (a) {
        clips.set(def.name, { src: a.src, pool: [a] });
        return true;
      }
    }
    console.warn('Sound load failed:', def.name);
    return false;
  }

  async function loadAll() {
    unlock();
    clips.clear();
    const results = await Promise.all(SOUND_DEFS.map(loadOne));
    ready = results.some(Boolean);
    return clips.size;
  }

  function pickName(bankKeys) {
    const key = bankKeys[Math.floor(Math.random() * bankKeys.length)];
    const list = BANKS[key];
    return list[Math.floor(Math.random() * list.length)];
  }

  function getAudio(name) {
    const clip = clips.get(name);
    if (!clip) return null;
    let a = clip.pool.find((el) => el.paused || el.ended);
    if (!a) {
      a = new Audio(clip.src);
      a.preload = 'auto';
      clip.pool.push(a);
    }
    return a;
  }

  function playClip(name, opts = {}) {
    if (!enabled) return false;
    resume();

    const a = getAudio(name);
    if (a) {
      try {
        a.volume = Math.min(1, opts.vol ?? 1);
        a.playbackRate = opts.rate ?? (0.9 + Math.random() * 0.25);
        a.currentTime = 0;
        const p = a.play();
        if (p && p.catch) p.catch(() => proceduralFart(opts.tier ?? 0));
        return true;
      } catch (e) {
        console.warn('play failed', name, e);
      }
    }
    proceduralFart(opts.tier ?? 0);
    return false;
  }

  /** Procedural fallback when MP3s unavailable */
  function proceduralFart(tier = 0) {
    if (!enabled || !ctx) return;
    resume();
    const t = ctx.currentTime;
    const dur = [0.2, 0.45, 0.8][tier] || 0.3;
    const vol = [0.4, 0.6, 0.8][tier] || 0.4;

    const noiseLen = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < noiseLen; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.02 * white) / 1.02;
      const env = 1 - i / noiseLen;
      d[i] = brown * env * vol;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(400 - tier * 80, t);
    filt.frequency.exponentialRampToValueAtTime(60, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.01, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.1);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90 - tier * 15, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + dur);
    og.gain.setValueAtTime(vol * 0.5, t);
    og.gain.exponentialRampToValueAtTime(0.01, t + dur);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.1);
  }

  function fart(tier = 0, rainbow = false) {
    unlock();
    if (rainbow) {
      playClip(pickName(['big']), { vol: 1, tier: 2 });
      setTimeout(() => playClip(pickName(['medium']), { vol: 0.8, rate: 1.15, tier: 1 }), 100);
      setTimeout(() => playClip(pickName(['wet']), { vol: 0.6, rate: 1.3, tier: 0 }), 200);
      return;
    }
    const banks = TIER_BANKS[Math.min(tier, 2)];
    playClip(pickName(banks), { vol: 1.0, tier });
    if (tier >= 1 && Math.random() < 0.5) {
      setTimeout(() => playClip(pickName(['tiny', 'wet']), { vol: 0.35, rate: 0.8, tier: 0 }), 70);
    }
  }

  function chargeTick(intensity) {
    playClip(pickName(['tiny']), { vol: 0.15 + intensity * 0.15, rate: 0.7, tier: 0 });
  }

  function silentPoot() {
    playClip(pickName(['tiny']), { vol: 0.25, rate: 0.65, tier: 0 });
  }

  function playTone(freq, duration, type = 'sine', vol = 0.2) {
    if (!enabled || !ctx) return;
    resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.05);
  }

  function hit() {
    playTone(523, 0.08, 'square', 0.15);
    playTone(784, 0.06, 'square', 0.1);
  }

  function combo(level) {
    const f = [440, 554, 659, 784, 988][Math.min(level, 4)];
    playTone(f, 0.1, 'sine', 0.2);
  }

  function guestGasp() {
    playClip(pickName(['wet']), { vol: 0.5, rate: 1.2, tier: 0 });
  }

  function guestFlee() {
    playClip(pickName(['medium']), { vol: 0.45, rate: 1.1, tier: 1 });
  }

  function dogBark() {
    playTone(280, 0.07, 'square', 0.25);
    setTimeout(() => playTone(220, 0.1, 'square', 0.2), 70);
  }

  function fanSpin() { playTone(120, 0.3, 'sawtooth', 0.08); }
  function beanPickup() { playTone(660, 0.06, 'sine', 0.2); playTone(880, 0.08, 'sine', 0.15); }
  function suspicionRise() { playTone(180, 0.25, 'sawtooth', 0.12); }
  function gameOver() {
    playClip(pickName(['big']), { vol: 0.7, rate: 0.75, tier: 2 });
    setTimeout(() => playTone(150, 0.4, 'sawtooth', 0.2), 300);
  }
  function waveStart() {
    playTone(330, 0.1, 'square', 0.15);
    setTimeout(() => playTone(440, 0.1, 'square', 0.15), 100);
    setTimeout(() => playTone(550, 0.15, 'square', 0.2), 200);
  }
  function uiClick() { playTone(600, 0.05, 'sine', 0.12); }

  /** Play a test fart — call after load to confirm audio works */
  function testFart() {
    unlock();
    fart(1);
  }

  return {
    init, unlock, resume, toggle, isEnabled, isReady, getLoadedCount,
    loadAll, testFart,
    fart, chargeTick, silentPoot, hit, combo,
    guestGasp, guestFlee, dogBark, fanSpin,
    beanPickup, suspicionRise, gameOver, waveStart, uiClick,
  };
})();
