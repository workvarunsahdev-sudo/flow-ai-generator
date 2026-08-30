/**
 * Procedural audio engine — all sounds synthesized, no external files.
 */
const AudioEngine = (() => {
  let ctx = null;
  let masterGain = null;
  let enabled = true;

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.7;
    masterGain.connect(ctx.destination);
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

  function playTone(freq, duration, type = 'sine', vol = 0.3, slide = 0) {
    if (!enabled || !ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.05);
  }

  function playNoise(duration, vol = 0.4, filterFreq = 400, filterQ = 1) {
    if (!enabled || !ctx) return;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + duration);
    filter.Q.value = filterQ;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start();
  }

  /** Main fart sound — tier 0=poot, 1=brap, 2=nuke */
  function fart(tier = 0, rainbow = false) {
    if (!enabled || !ctx) return;
    resume();

    const configs = [
      { dur: 0.18, vol: 0.35, freq: 180, slide: -120, noiseVol: 0.25, noiseFreq: 600 },
      { dur: 0.45, vol: 0.5, freq: 120, slide: -80, noiseVol: 0.4, noiseFreq: 350 },
      { dur: 0.9, vol: 0.65, freq: 90, slide: -50, noiseVol: 0.55, noiseFreq: 200 },
    ];
    const c = configs[Math.min(tier, 2)];

    // Rumble oscillator
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = rainbow ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(c.freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, c.freq + c.slide), ctx.currentTime + c.dur);

    // Vibrato for realism
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 18 + tier * 6;
    lfoGain.gain.value = 15 + tier * 10;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();

    oscGain.gain.setValueAtTime(c.vol, ctx.currentTime);
    oscGain.gain.setValueAtTime(c.vol * 0.8, ctx.currentTime + c.dur * 0.3);
    oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + c.dur);
    osc.connect(oscGain);
    oscGain.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + c.dur + 0.1);
    lfo.stop(ctx.currentTime + c.dur + 0.1);

    playNoise(c.dur * 0.9, c.noiseVol, c.noiseFreq, 0.8 + tier * 0.5);

    if (rainbow) {
      playTone(523, 0.15, 'sine', 0.15);
      setTimeout(() => playTone(659, 0.15, 'sine', 0.15), 80);
      setTimeout(() => playTone(784, 0.2, 'sine', 0.15), 160);
    }
  }

  function chargeTick(intensity) {
    if (!enabled || !ctx) return;
    playTone(200 + intensity * 300, 0.06, 'triangle', 0.08 + intensity * 0.1);
  }

  function silentPoot() {
    if (!enabled || !ctx) return;
    playNoise(0.08, 0.12, 900, 2);
    playTone(300, 0.05, 'sine', 0.05, -100);
  }

  function hit() {
    playTone(440, 0.1, 'square', 0.2);
    playTone(660, 0.08, 'square', 0.15);
  }

  function combo(level) {
    const freqs = [523, 659, 784, 988, 1175];
    const f = freqs[Math.min(level, freqs.length - 1)];
    playTone(f, 0.12, 'sine', 0.25);
    playTone(f * 1.5, 0.1, 'sine', 0.15);
  }

  function guestGasp() {
    playTone(800, 0.15, 'sine', 0.2, 200);
    playNoise(0.1, 0.1, 1200);
  }

  function guestFlee() {
    playTone(600, 0.2, 'triangle', 0.15, -300);
  }

  function dogBark() {
    playTone(350, 0.08, 'square', 0.3);
    setTimeout(() => playTone(280, 0.1, 'square', 0.25), 60);
  }

  function fanSpin() {
    playNoise(0.3, 0.15, 2000, 0.3);
  }

  function beanPickup() {
    playTone(880, 0.08, 'sine', 0.2);
    playTone(1100, 0.1, 'sine', 0.15);
  }

  function suspicionRise() {
    playTone(150, 0.3, 'sawtooth', 0.1);
  }

  function gameOver() {
    playTone(200, 0.4, 'sawtooth', 0.3, -150);
    setTimeout(() => playTone(120, 0.5, 'sawtooth', 0.25, -80), 200);
  }

  function waveStart() {
    playTone(330, 0.15, 'square', 0.2);
    setTimeout(() => playTone(440, 0.15, 'square', 0.2), 120);
    setTimeout(() => playTone(550, 0.2, 'square', 0.25), 240);
  }

  function uiClick() {
    playTone(600, 0.06, 'sine', 0.15);
  }

  return {
    init, resume, toggle, isEnabled,
    fart, chargeTick, silentPoot, hit, combo,
    guestGasp, guestFlee, dogBark, fanSpin,
    beanPickup, suspicionRise, gameOver, waveStart, uiClick,
  };
})();
