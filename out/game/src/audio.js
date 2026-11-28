// Small synthesized sounds, no files and no library: a WebAudio oscillator per event. The context
// is made on the first key or click, since browsers refuse audio before a gesture. Every call is
// wrapped so a browser with no audio still plays the game silently.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (!ctx || !master || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noise(duration, volume) {
    if (!ctx || !master || muted) return;
    const frames = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.buffer = buffer;
    src.connect(gain).connect(master);
    src.start();
  }

  const sounds = {
    dig() {
      noise(0.07, 0.5);
      tone(150, 0.06, 'square', 0.1, 90);
    },
    place() {
      tone(220, 0.08, 'triangle', 0.22, 160);
      noise(0.04, 0.2);
    },
    gem() {
      tone(660, 0.12, 'sine', 0.3);
      setTimeout(() => tone(990, 0.2, 'sine', 0.24), 70);
      setTimeout(() => tone(1320, 0.25, 'sine', 0.18), 150);
    },
    flip() {
      tone(180, 0.42, 'sawtooth', 0.22, 720);
      noise(0.2, 0.18);
    },
    empty() {
      tone(120, 0.12, 'square', 0.2, 80);
    },
    hurt() {
      tone(160, 0.35, 'sawtooth', 0.26, 50);
      noise(0.2, 0.3);
    },
    respawn() {
      tone(330, 0.14, 'sine', 0.2, 440);
    },
    land() {
      noise(0.05, 0.22);
    },
    charge() {
      tone(520, 0.08, 'sine', 0.16, 700);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.22), i * 110));
      setTimeout(() => tone(1568, 0.6, 'sine', 0.2), 460);
    },
    lost() {
      [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.16), i * 130));
    },
  };

  return {
    unlock,
    play(name) {
      try {
        sounds[name]?.();
      } catch {
        // Audio is a garnish: a failure here must never stop the game.
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
