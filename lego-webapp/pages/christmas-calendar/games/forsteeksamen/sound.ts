/** Every sound is made with WebAudio, so there are no sound files */
import type { Floor, PlaceId } from './scenes';

let audio: AudioContext | null = null;
let master: GainNode | null = null;
let effects: GainNode | null = null;
let ambience: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
const KEY = 'forsteeksamen:muted';
let muted =
  typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1';

const ctx = () => {
  if (typeof window === 'undefined' || muted) return null;
  if (!audio) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
    master = audio.createGain();
    master.gain.value = 0.6;
    master.connect(audio.destination);
    effects = audio.createGain();
    effects.gain.value = 0.9;
    effects.connect(master);
    ambience = audio.createGain();
    ambience.gain.value = 0.5;
    ambience.connect(master);
    noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state === 'suspended') void audio.resume();
  return audio;
};

export const isMuted = () => muted;

export const setMuted = (value: boolean) => {
  muted = value;
  localStorage.setItem(KEY, value ? '1' : '0');
  if (value) {
    stopAmbience();
    stopMusic();
    void audio?.suspend();
  } else {
    void audio?.resume();
    if (place) setAmbience(place, true);
  }
};

const tone = (
  freq: number,
  start: number,
  length: number,
  volume: number,
  type: OscillatorType = 'sine',
  slideTo?: number,
  bus: GainNode | null = effects,
) => {
  const a = ctx();
  if (!a || !bus) return;
  const at = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(bus);
  osc.start(at);
  osc.stop(at + length + 0.05);
};

const noise = (
  start: number,
  length: number,
  volume: number,
  freq: number,
  type: BiquadFilterType = 'lowpass',
  bus: GainNode | null = effects,
  q = 1,
) => {
  const a = ctx();
  if (!a || !bus || !noiseBuffer) return;
  const at = a.currentTime + start;
  const source = a.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = a.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = a.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(bus);
  source.start(at, Math.random());
  source.stop(at + length + 0.05);
};

const notes = (
  list: number[],
  gap: number,
  length: number,
  volume: number,
  type: OscillatorType,
) => list.forEach((f, i) => tone(f, i * gap, length, volume, type));

// Background ---------------------------------------------------------------------

let place: PlaceId | null = null;
let loops: AudioScheduledSourceNode[] = [];
let timers: number[] = [];
let chiptuneBus: GainNode | null = null;
let musicTimer: number | null = null;
let musicLoops: AudioScheduledSourceNode[] = [];
let level = 1;

const stopAmbience = () => {
  loops.forEach((n) => {
    try {
      n.stop();
    } catch {
      return;
    }
  });
  loops = [];
  timers.forEach((t) => window.clearTimeout(t));
  timers = [];
};

/** A steady bed of filtered noise, like a room full of people */
const bed = (freq: number, volume: number, q = 0.7) => {
  const a = ctx();
  if (!a || !ambience || !noiseBuffer) return;
  const source = a.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = a.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(volume, a.currentTime + 1.2);
  source.connect(filter).connect(gain).connect(ambience);
  source.start();
  loops.push(source);
};

const hum = (freq: number, volume: number) => {
  const a = ctx();
  if (!a || !ambience) return;
  const osc = a.createOscillator();
  osc.frequency.value = freq;
  const gain = a.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(volume, a.currentTime + 1.5);
  osc.connect(gain).connect(ambience);
  osc.start();
  loops.push(osc);
};

/** Calls fn again and again with a random pause, as long as we are in the same place */
const every = (min: number, max: number, fn: () => void) => {
  const at = place;
  const next = () => {
    if (place !== at || muted) return;
    fn();
    timers.push(
      window.setTimeout(next, (min + Math.random() * (max - min)) * 1000),
    );
  };
  timers.push(window.setTimeout(next, Math.random() * max * 1000));
};

const amb = () => ambience;

const stopMusic = () => {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
  musicLoops.forEach((n) => {
    try {
      n.stop();
    } catch {
      return;
    }
  });
  musicLoops = [];
  if (chiptuneBus && audio) {
    const bus = chiptuneBus;
    chiptuneBus = null;
    bus.gain.setTargetAtTime(0, audio.currentTime, 0.05);
    window.setTimeout(() => bus.disconnect(), 300);
  }
};

/** A slow, muffled lo-fi loop that keeps playing across places */
const startMusic = () => {
  if (musicTimer !== null || chiptuneBus) return;
  const a = ctx();
  if (!a || !ambience || muted) return;
  const bus = a.createGain();
  const lofi = a.createBiquadFilter();
  lofi.type = 'lowpass';
  lofi.frequency.value = 850;
  lofi.Q.value = 0.7;
  bus.connect(lofi).connect(ambience);
  chiptuneBus = bus;
  if (noiseBuffer) {
    const hiss = a.createBufferSource();
    hiss.buffer = noiseBuffer;
    hiss.loop = true;
    const filter = a.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.4;
    const gain = a.createGain();
    gain.gain.value = 0.01;
    hiss.connect(filter).connect(gain).connect(bus);
    hiss.start();
    musicLoops.push(hiss);
  }
  const step = 60 / 90 / 2;
  const melody: [number, number][] = [
    [659, 0],
    [784, 2],
    [523, 6],
    [440, 8],
    [523, 10],
    [659, 14],
    [698, 16],
    [880, 18],
    [523, 22],
    [587, 24],
    [784, 26],
    [494, 30],
  ];
  const bass: [number, number][] = [
    [131, 0],
    [110, 8],
    [87, 16],
    [98, 24],
  ];
  const loop = step * 32;
  const play = () => {
    if (muted || !place) return;
    melody.forEach(([f, i]) => {
      tone(f, i * step, step * 3, 0.025, 'triangle', undefined, bus);
      // A slightly sharp copy makes the tape-warble chorus
      tone(
        f * 1.004,
        i * step + 0.008,
        step * 2.8,
        0.012,
        'triangle',
        undefined,
        bus,
      );
    });
    bass.forEach(([f, i]) =>
      tone(f, i * step, step * 6, 0.035, 'triangle', undefined, bus),
    );
    for (let i = 0; i < 7; i++)
      noise(
        Math.random() * (loop - 0.2),
        0.015,
        0.012,
        2500 + Math.random() * 3500,
        'highpass',
        amb(),
      );
  };
  play();
  musicTimer = window.setInterval(play, loop * 1000);
};

export const setAmbience = (to: PlaceId | null, force = false) => {
  if (to === place && !force) return;
  stopAmbience();
  place = to;
  if (!to) {
    stopMusic();
    return;
  }
  if (!ctx()) return;
  startMusic();
  if (to === 'hybel') {
    hum(58, 0.03);
    hum(116, 0.01);
    every(4, 8, () => noise(0, 0.03, 0.05, 2500, 'bandpass', amb(), 4));
  }
  if (to === 'a3') {
    bed(420, 0.05);
    every(0.06, 0.35, () => noise(0, 0.018, 0.05, 3500, 'highpass', amb()));
    every(7, 14, () => noise(0, 0.25, 0.12, 900, 'bandpass', amb(), 2));
    every(10, 18, () => noise(0, 0.4, 0.05, 5000, 'highpass', amb()));
  }
  if (to === 'kantina') {
    bed(600, 0.09);
    every(0.4, 1.6, () =>
      tone(
        2400 + Math.random() * 1800,
        0,
        0.06,
        0.03,
        'triangle',
        undefined,
        amb(),
      ),
    );
    every(9, 16, () => tone(1320, 0, 0.3, 0.04, 'sine', undefined, amb()));
  }
  if (to === 'byen') {
    bed(500, 0.06);
    const beat = 60 / 124;
    every(beat, beat, () => {
      tone(130, 0, 0.16, 0.45 * level, 'sine', 42, amb());
      noise(beat / 2, 0.04, 0.05 * level, 7000, 'highpass', amb());
    });
    every(beat * 4, beat * 4, () =>
      notes([196, 247, 294], 0.08, 0.3, 0.03 * level, 'square'),
    );
  }
  if (to === 'ute' || to === 'sluppenUte' || to === 'skogen') {
    bed(300, 0.05, 0.3);
    every(3, 7, () => noise(0, 1.5, 0.04, 900, 'bandpass', amb(), 0.5));
    if (to === 'sluppenUte')
      every(8, 15, () => tone(80, 0, 2, 0.04, 'sawtooth', 60, amb()));
  }
  if (to === 'realfag') {
    bed(450, 0.04);
    every(2, 5, () =>
      tone(
        170 + Math.random() * 60,
        0,
        0.05,
        0.03,
        'triangle',
        undefined,
        amb(),
      ),
    );
  }
  if (to === 'abakus') {
    bed(550, 0.05);
    every(3, 6, () => tone(900, 0, 0.04, 0.04, 'square', 700, amb()));
    every(6, 12, () => notes([330, 415, 494], 0.06, 0.08, 0.015, 'square'));
  }
  if (to === 'lobby') {
    bed(380, 0.035);
    every(5, 9, () => noise(0, 0.3, 0.05, 1200, 'bandpass', amb(), 2));
  }
  if (to === 'sluppen') {
    bed(250, 0.015);
    let tick = false;
    every(1, 1, () => {
      tick = !tick;
      tone(tick ? 1800 : 1500, 0, 0.025, 0.035, 'square', undefined, amb());
    });
  }
};

/** Louder music on the dance floor, quieter by the bar */
export const setLevel = (value: number) => {
  level = value;
};

/** The background gets quieter while you read, talk or play a minigame */
export const duck = (on: boolean) => {
  const a = ctx();
  if (!a || !ambience) return;
  ambience.gain.setTargetAtTime(on ? 0.15 : 0.5, a.currentTime, 0.25);
};

// Effects ---------------------------------------------------------------------

const STEP: Record<Floor, () => void> = {
  wood: () => tone(180 + Math.random() * 40, 0, 0.05, 0.06, 'triangle'),
  lino: () => noise(0, 0.04, 0.06, 1800, 'bandpass', effects, 2),
  carpet: () => noise(0, 0.05, 0.04, 500),
  tile: () => tone(320 + Math.random() * 60, 0, 0.03, 0.05, 'square'),
  dance: () => tone(120, 0, 0.05, 0.05, 'sine'),
  snow: () => noise(0, 0.09, 0.09, 2600, 'highpass'),
};

export const sfx = {
  click: () => tone(760, 0, 0.04, 0.07, 'square'),
  step: (floor: Floor) => STEP[floor](),
  talk: (pitch: number) =>
    tone(pitch * (0.9 + Math.random() * 0.2), 0, 0.05, 0.06, 'square'),
  page: () => {
    noise(0, 0.25, 0.18, 3000, 'highpass');
    noise(0.08, 0.15, 0.1, 1500, 'bandpass');
  },
  pen: () => {
    for (let i = 0; i < 4; i++) noise(i * 0.07, 0.05, 0.06, 6000, 'highpass');
  },
  right: () => notes([784, 1175], 0.08, 0.2, 0.12, 'triangle'),
  wrong: () => tone(160, 0, 0.3, 0.14, 'sawtooth', 110),
  till: () => {
    noise(0, 0.08, 0.1, 2500, 'bandpass', effects, 3);
    notes([1568, 2093], 0.1, 0.35, 0.1, 'sine');
  },
  can: () => {
    noise(0, 0.08, 0.3, 4000, 'highpass');
    noise(0.05, 0.6, 0.12, 6000, 'highpass');
    tone(140, 0.55, 0.12, 0.15, 'sine', 90);
    tone(140, 0.75, 0.12, 0.15, 'sine', 90);
  },
  eat: () => {
    for (let i = 0; i < 3; i++)
      noise(i * 0.18, 0.08, 0.15, 900, 'bandpass', effects, 2);
  },
  printer: () => {
    for (let i = 0; i < 8; i++)
      tone(220 + (i % 2) * 40, i * 0.08, 0.07, 0.06, 'square');
    noise(0.7, 0.3, 0.1, 3000, 'highpass');
  },
  huff: () => noise(0, 0.5, 0.15, 700, 'bandpass', effects, 1),
  door: () => {
    tone(90, 0, 0.18, 0.2, 'sine', 60);
    noise(0, 0.15, 0.08, 1200);
  },
  doorEnter: () => notes([392, 523, 659], 0.06, 0.12, 0.07, 'square'),
  bus: () => {
    noise(0, 1.4, 0.15, 220);
    tone(70, 0, 1.4, 0.08, 'sawtooth', 55);
    noise(1.3, 0.5, 0.15, 4000, 'highpass');
  },
  night: () => notes([523, 440, 349], 0.35, 0.8, 0.06, 'sine'),
  alarm: () => {
    for (let i = 0; i < 4; i++) tone(2093, i * 0.12, 0.08, 0.12, 'square');
  },
  snooze: () => {
    tone(600, 0, 0.06, 0.1, 'square');
    tone(220, 0.15, 0.4, 0.05, 'sine', 160);
  },
  phoneDown: () => {
    tone(300, 0, 0.05, 0.12, 'triangle');
    tone(250, 0.06, 0.05, 0.08, 'triangle');
  },
  seb: () => notes([392, 523, 659, 784], 0.1, 0.4, 0.1, 'sine'),
  chatter: () => {
    for (let i = 0; i < 14; i++)
      tone(
        i % 2 ? 210 : 330,
        i * 0.13,
        0.08,
        0.05,
        'square',
        i % 2 ? 190 : 360,
      );
  },
  hush: () => noise(0, 0.6, 0.2, 5000, 'highpass'),
  peek: () => noise(0, 0.25, 0.06, 1200, 'bandpass', effects, 0.6),
  heartbeat: () => {
    tone(60, 0, 0.12, 0.35, 'sine', 40);
    tone(55, 0.18, 0.12, 0.25, 'sine', 38);
  },
  warn: () => notes([880, 660, 880], 0.12, 0.12, 0.12, 'square'),
  caught: () => {
    tone(440, 0, 0.6, 0.18, 'sawtooth', 110);
    noise(0, 0.5, 0.2, 900);
    notes([233, 220, 208], 0.25, 0.45, 0.12, 'square');
  },
  flush: () => noise(0, 1.2, 0.2, 800, 'bandpass', effects, 0.5),
  ring: () => {
    for (let r = 0; r < 3; r++)
      [1319, 1568, 1319, 1568].forEach((f, i) =>
        tone(f, r * 0.6 + i * 0.08, 0.08, 0.14, 'square'),
      );
  },
  drumroll: () => {
    for (let i = 0; i < 18; i++)
      noise(i * 0.06, 0.05, 0.1 + i * 0.006, 1500, 'bandpass', effects, 0.8);
  },
  passed: () => {
    notes([523, 659, 784, 1046], 0.14, 0.4, 0.14, 'triangle');
    notes([659, 784, 988, 1319], 0.14, 0.4, 0.08, 'square');
  },
  failed: () => notes([392, 370, 349, 262], 0.3, 0.45, 0.14, 'sawtooth'),
  beat: (hit: boolean) =>
    hit
      ? tone(880, 0, 0.08, 0.12, 'square')
      : tone(150, 0, 0.12, 0.1, 'sawtooth'),
  tick: () => tone(2000, 0, 0.02, 0.05, 'square'),
  calc: () => {
    for (let i = 0; i < 5; i++)
      tone(2400 + (i % 2) * 300, i * 0.07, 0.05, 0.09, 'square');
  },
  swipe: () => noise(0, 0.12, 0.08, 2500, 'highpass'),
  like: () => notes([988, 1319], 0.05, 0.08, 0.08, 'square'),
  clip: (n: number) => {
    const scale = [262, 294, 330, 392, 440, 523, 587, 659];
    for (let i = 0; i < 4; i++)
      tone(
        scale[(n * 3 + i * ((n % 3) + 1)) % scale.length],
        0.08 + i * 0.12,
        0.1,
        0.05,
        n % 2 ? 'square' : 'triangle',
      );
  },
  honk: () => {
    tone(330, 0, 0.35, 0.12, 'sawtooth');
    tone(415, 0, 0.35, 0.1, 'sawtooth');
  },
  reactor: () => {
    tone(55, 0, 1.4, 0.1, 'sawtooth', 38);
    notes([880, 660], 0.18, 0.08, 0.05, 'square');
  },
  zap: () => {
    const f = [1400, 900, 600, 1800][Math.floor(Math.random() * 4)];
    tone(f, 0, 0.12, 0.03, 'square', f / 4);
  },
  pickup: () => notes([660, 990], 0.07, 0.12, 0.1, 'square'),
  coffee: () => {
    noise(0, 0.9, 0.08, 1100, 'bandpass', effects, 1.5);
    tone(140, 0.9, 0.12, 0.12, 'sine', 90);
  },
  pong: () => {
    for (let i = 0; i < 6; i++)
      tone(i % 2 ? 1100 : 900, i * 0.28, 0.03, 0.12, 'square');
  },
  arcade: () =>
    notes([523, 659, 784, 1046, 784, 1046], 0.07, 0.08, 0.07, 'square'),
  morning: () => notes([392, 494, 587, 784], 0.18, 0.5, 0.07, 'triangle'),
};
