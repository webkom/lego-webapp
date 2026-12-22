const KEY = 'melkekrigen-lyd';

let audio: AudioContext | null = null;
let master: GainNode | null = null;
let muted: boolean | null = null;

export const isMuted = () => {
  if (muted === null) {
    try {
      muted = window.localStorage.getItem(KEY) === 'av';
    } catch {
      muted = false;
    }
  }
  return muted;
};

export const setMuted = (value: boolean) => {
  muted = value;
  if (master) master.gain.value = value ? 0 : 0.5;
  try {
    window.localStorage.setItem(KEY, value ? 'av' : 'på');
  } catch {
    return;
  }
};

const output = () => {
  if (isMuted() || !window.AudioContext) return null;
  if (!audio || !master) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = 0.5;
    master.connect(audio.destination);
  }
  if (audio.state === 'suspended') void audio.resume();
  return { audio, master };
};

type Shape = {
  at?: number;
  length: number;
  volume: number;
  type?: OscillatorType;
  to?: number;
  filter?: number;
};

const fade = (a: AudioContext, at: number, length: number, volume: number) => {
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + Math.min(0.01, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  return gain;
};

const tone = (freq: number, shape: Shape) => {
  const out = output();
  if (!out) return;
  const { at = 0, length, volume, type = 'triangle', to } = shape;
  const start = out.audio.currentTime + at;
  const osc = out.audio.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + length);
  osc.connect(fade(out.audio, start, length, volume)).connect(out.master);
  osc.start(start);
  osc.stop(start + length);
};

const noise = ({ at = 0, length, volume, filter = 800 }: Shape) => {
  const out = output();
  if (!out) return;
  const a = out.audio;
  const start = a.currentTime + at;
  const buffer = a.createBuffer(1, a.sampleRate * length, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = a.createBufferSource();
  source.buffer = buffer;
  const low = a.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = filter;
  source
    .connect(low)
    .connect(fade(a, start, length, volume))
    .connect(out.master);
  source.start(start);
};

const tune = (notes: number[], step: number, volume = 0.22) =>
  notes.forEach((freq, i) =>
    tone(freq, {
      at: i * step,
      length: i === notes.length - 1 ? 0.6 : step * 1.6,
      volume,
    }),
  );

/** Small cows have light voices */
export const moo = (size: number, volume = 0.3) => {
  const out = output();
  if (!out) return;
  const a = out.audio;
  const start = a.currentTime;
  const pitch = (3600 / size) * (0.92 + Math.random() * 0.16);
  const length = 0.7 + Math.random() * 0.4;
  const osc = a.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(pitch * 0.8, start);
  osc.frequency.linearRampToValueAtTime(pitch, start + length * 0.3);
  osc.frequency.linearRampToValueAtTime(pitch * 0.72, start + length);
  const mouth = a.createBiquadFilter();
  mouth.type = 'lowpass';
  mouth.Q.value = 5;
  mouth.frequency.setValueAtTime(220, start);
  mouth.frequency.linearRampToValueAtTime(850, start + length * 0.35);
  mouth.frequency.linearRampToValueAtTime(350, start + length);
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.12);
  gain.gain.setValueAtTime(volume, start + length * 0.6);
  gain.gain.linearRampToValueAtTime(0.0001, start + length);
  osc.connect(mouth).connect(gain).connect(out.master);
  osc.start(start);
  osc.stop(start + length);
};

const SOUNDS = {
  tap: () => tone(420, { length: 0.06, volume: 0.15, to: 260 }),
  build: () => {
    [0, 0.13, 0.26].forEach((at) => {
      noise({ at, length: 0.07, volume: 0.5, filter: 1500 });
      tone(210, { at, length: 0.08, volume: 0.3, to: 120 });
    });
    [523, 659, 784].forEach((freq, i) =>
      tone(freq, { at: 0.42 + i * 0.08, length: 0.35, volume: 0.2 }),
    );
  },
  decor: () => tune([784, 988, 1175], 0.07, 0.15),
  train: () => {
    tone(1250, { length: 0.35, volume: 0.12, type: 'square', to: 1200 });
    tone(1870, { length: 0.2, volume: 0.08 });
  },
  send: () =>
    [0, 0.11, 0.3, 0.41, 0.6, 0.71].forEach((at, i) =>
      noise({ at, length: 0.06, volume: 0.5 - i * 0.06, filter: 500 }),
    ),
  milk: () =>
    [0, 0.09, 0.17, 0.28, 0.36].forEach((at, i) =>
      tone(330 + i * 70, {
        at,
        length: 0.1,
        volume: 0.22,
        type: 'sine',
        to: 560 + i * 90,
      }),
    ),
  note: () => tune([587, 880], 0.1, 0.16),
  chat: () => tone(700, { length: 0.09, volume: 0.16, type: 'sine', to: 1050 }),
  alarm: () =>
    [0, 0.45].forEach((at) => {
      tone(196, { at, length: 0.4, volume: 0.2, type: 'sawtooth', to: 233 });
      tone(294, { at, length: 0.4, volume: 0.14, type: 'sawtooth', to: 349 });
    }),
  hit: () => {
    noise({ length: 0.12, volume: 0.6, filter: 900 });
    tone(150, { length: 0.14, volume: 0.4, to: 55 });
  },
  win: () => tune([392, 523, 659, 784], 0.12),
  lose: () => tune([392, 349, 311, 247], 0.18, 0.18),
  pail: () => tune([523, 659, 784, 1047, 784, 1047, 1319], 0.11),
};

export type Sound = keyof typeof SOUNDS;

export const play = (sound: Sound) => SOUNDS[sound]();
