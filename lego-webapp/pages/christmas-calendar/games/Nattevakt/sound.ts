/*
 * All lyd lages i nettleseren med WebAudio, så vi trenger ingen lydfiler.
 * Lydene er korte bølger og støy som formes med volum-kurver.
 */
let audio: AudioContext | null = null;
let muted = false;

const ctx = () => {
  if (typeof window === 'undefined') return null;
  if (!audio) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
  }
  if (audio.state === 'suspended') void audio.resume();
  return audio;
};

export const setMuted = (value: boolean) => {
  muted = value;
};

// Et kort pip eller en tone med et volum som faller av
const tone = (
  freq: number,
  start: number,
  length: number,
  volume: number,
  type: OscillatorType = 'sine',
  slideTo?: number,
) => {
  const a = ctx();
  if (!a || muted) return;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, a.currentTime + start);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(
      slideTo,
      a.currentTime + start + length,
    );
  }
  gain.gain.setValueAtTime(volume, a.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + start + length);
  osc.connect(gain).connect(a.destination);
  osc.start(a.currentTime + start);
  osc.stop(a.currentTime + start + length + 0.05);
};

// Hvit støy gjennom et filter: brukes til smell, dunk og skrik
const noise = (
  start: number,
  length: number,
  volume: number,
  filter: number,
) => {
  const a = ctx();
  if (!a || muted) return;
  const buffer = a.createBuffer(
    1,
    Math.ceil(a.sampleRate * length),
    a.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = a.createBufferSource();
  source.buffer = buffer;
  const lowpass = a.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = filter;
  const gain = a.createGain();
  gain.gain.setValueAtTime(volume, a.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + start + length);
  source.connect(lowpass).connect(gain).connect(a.destination);
  source.start(a.currentTime + start);
};

// Åpningen av «Stille natt» (Gruber, 1818) som en speiledåse: [tone, takt-lengde]
const SILENT_NIGHT: [number, number][] = [
  [392, 1.5],
  [440, 0.5],
  [392, 1],
  [330, 3],
  [392, 1.5],
  [440, 0.5],
  [392, 1],
  [330, 3],
  [587, 2],
  [587, 1],
  [494, 3],
  [523, 2],
  [523, 1],
  [392, 3],
];

export const play = (name: string) => {
  switch (name) {
    case 'door':
      noise(0, 0.25, 0.5, 600);
      tone(90, 0, 0.3, 0.3, 'square', 50);
      break;
    case 'bang':
      for (let i = 0; i < 3; i++) noise(i * 0.22, 0.18, 0.7, 400);
      break;
    case 'steps':
      for (let i = 0; i < 4; i++) noise(i * 0.35, 0.08, 0.25, 300);
      break;
    case 'light':
      tone(120, 0, 0.15, 0.04, 'sawtooth');
      break;
    case 'monitor':
      tone(1400, 0, 0.06, 0.05, 'square');
      noise(0, 0.15, 0.1, 3000);
      break;
    case 'blip':
      tone(900, 0, 0.05, 0.05, 'square');
      noise(0, 0.12, 0.08, 4000);
      break;
    case 'powerdown':
      tone(400, 0, 1.6, 0.2, 'sawtooth', 40);
      break;
    case 'musicbox': {
      let t = 0;
      for (const [freq, beats] of SILENT_NIGHT) {
        tone(freq * 2, t, 0.9, 0.12, 'triangle');
        t += beats * 0.36;
      }
      break;
    }
    case 'chime':
      [0, 1.2, 2.4, 3.6, 4.8, 6].forEach((t) => tone(660, t, 1.1, 0.2, 'sine'));
      break;
    case 'scream':
      noise(0, 1.3, 0.9, 5000);
      tone(220, 0, 1.2, 0.35, 'sawtooth', 1200);
      tone(330, 0, 1.2, 0.25, 'square', 1600);
      break;
    default:
  }
};
