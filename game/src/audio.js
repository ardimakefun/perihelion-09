// Procedural Web Audio API soundscape for PERIHELION 09 (zero external audio files).

export function playSynthTone(ctx, freq, duration, type = 'sine', gainVal = 0.08, endFreq = freq) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
  g.gain.setValueAtTime(gainVal, now);
  g.gain.exponentialRampToValueAtTime(0.0005, now + duration);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let thrustGain = null;
  let thrustOsc = null;

  const ensureContext = () => {
    if (muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTone = (freq, duration, type = 'sine', gainVal = 0.08, endFreq = freq) => {
    playSynthTone(ensureContext(), freq, duration, type, gainVal, endFreq);
  };

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      if (muted && thrustGain && ctx) thrustGain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      return muted;
    },
    setThrust: (level) => {
      const c = ensureContext();
      if (!c) return;
      if (!thrustOsc) {
        thrustOsc = c.createOscillator();
        const filter = c.createBiquadFilter();
        thrustGain = c.createGain();
        thrustOsc.type = 'sawtooth';
        thrustOsc.frequency.value = 68;
        filter.type = 'lowpass';
        filter.frequency.value = 210;
        thrustGain.gain.value = 0;
        thrustOsc.connect(filter);
        filter.connect(thrustGain);
        thrustGain.connect(c.destination);
        thrustOsc.start();
      }
      const target = muted ? 0 : Math.min(0.06, Math.max(0, level * 0.05));
      thrustGain.gain.setTargetAtTime(target, c.currentTime, 0.05);
      thrustOsc.frequency.setTargetAtTime(64 + level * 42, c.currentTime, 0.06);
    },
    playScanPing: () => {
      playTone(420, 0.32, 'triangle', 0.09, 780);
      setTimeout(() => playTone(630, 0.28, 'sine', 0.06, 980), 65);
    },
    playLockBeep: () => playTone(740, 0.09, 'sine', 0.045, 860),
    playDiscoveryChime: (rarity = 'COMMON') => {
      const notes = rarity === 'MYTHIC' ? [523, 659, 784, 1046] : rarity === 'RARE' ? [440, 554, 659] : [392, 523];
      notes.forEach((n, idx) => setTimeout(() => playTone(n, 0.28, 'triangle', 0.08, n * 1.02), idx * 75));
    },
    playSlingshotWhoosh: () => playTone(180, 0.42, 'sine', 0.09, 640),
    playProbeLaunch: () => playTone(620, 0.18, 'square', 0.04, 290),
    playDrillTick: () => playTone(145, 0.06, 'sawtooth', 0.03, 195),
    playFuelScoop: () => playTone(310, 0.12, 'sine', 0.05, 440),
    playJumpWarp: () => {
      playTone(160, 0.65, 'sawtooth', 0.07, 880);
      setTimeout(() => playTone(520, 0.5, 'triangle', 0.08, 1040), 120);
    },
    playUiClick: () => playTone(540, 0.06, 'triangle', 0.045, 680),
  };
}
