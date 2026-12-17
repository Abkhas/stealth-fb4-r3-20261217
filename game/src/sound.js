// Sound: short tones made with the Web Audio API at run time (no sound files to load). Every
// cue is quiet, optional and behind a first-gesture unlock, so the page opens silently in a
// browser that has not been touched yet. A cue is also text: the HUD prints what was heard.

const CUES = {
  step: { freq: 180, seconds: 0.03, gain: 0.015, type: 'triangle' },
  coin: { freq: 880, seconds: 0.16, gain: 0.05, type: 'square' },
  take: { freq: 620, seconds: 0.3, gain: 0.06, type: 'triangle' },
  escape: { freq: 440, seconds: 0.5, gain: 0.06, type: 'sine' },
  alarm: { freq: 140, seconds: 0.4, gain: 0.07, type: 'sawtooth' },
  nearMiss: { freq: 330, seconds: 0.2, gain: 0.04, type: 'sine' },
  brake: { freq: 220, seconds: 0.25, gain: 0.05, type: 'square' },
  wary: { freq: 500, seconds: 0.1, gain: 0.03, type: 'triangle' },
};

export function createSound() {
  let context = null;

  function ensure() {
    if (context === null) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  return {
    /** Browsers need a gesture first: call from the first click or key. */
    unlock() {
      ensure();
    },
    play(name) {
      const cue = CUES[name];
      if (!cue) return;
      const ctx = ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = cue.type;
      osc.frequency.value = cue.freq;
      amp.gain.setValueAtTime(cue.gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + cue.seconds);
      osc.connect(amp).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + cue.seconds);
    },
  };
}
