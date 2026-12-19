// Tiny WebAudio synth: engine hum, rain/wind noise, warnings and chimes. Starts only after a user gesture.
export function createSound() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let noiseGain = null;
  let noiseFilter = null;
  let started = false;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);

      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 78;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 240;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start();

      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 700;
      noiseFilter.Q.value = 0.6;
      noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.0;
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function start() {
    if (started) return;
    if (!ensure()) return;
    started = true;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function setMuted(v) {
    muted = Boolean(v);
    if (master) master.gain.value = muted ? 0 : 0.16;
  }

  function update(state) {
    if (!started || !ctx || !state) return;
    const now = ctx.currentTime;
    const speed = state.speed || 80;
    const throttle = state.throttle || 50;
    const gust = state.gust || 0;
    engineOsc.frequency.setTargetAtTime(52 + speed * 0.75 + throttle * 0.25, now, 0.08);
    engineGain.gain.setTargetAtTime(state.paused || state.landed || state.crashed ? 0.0 : 0.11 + throttle * 0.0012, now, 0.1);
    noiseFilter.frequency.setTargetAtTime(420 + gust * 16 + speed * 2.2, now, 0.15);
    noiseGain.gain.setTargetAtTime(state.paused ? 0.0 : 0.035 + gust * 0.0022, now, 0.2);
  }

  function chime(kind = 'ok') {
    if (!started || !ctx || muted) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = kind === 'warn' ? 'square' : 'sine';
      const freq = kind === 'good' ? 880 : kind === 'warn' ? 240 : kind === 'bad' ? 150 : 620;
      osc.frequency.setValueAtTime(freq, now);
      if (kind === 'good') osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.12);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {
      // ignore
    }
  }

  return { start, update, chime, setMuted, isStarted: () => started };
}
