// SUNSPROUT sound: every effect is synthesised with WebAudio, no files.
// A tiny synth: short oscillator blips plus filtered noise for water.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, cutoff) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

// One named sound per garden event.
export function playSound(name) {
  switch (name) {
    case 'plant':
      tone(220, 0.12, 'triangle', 0.25, 0, 330);
      tone(440, 0.08, 'sine', 0.12, 0.05);
      break;
    case 'water':
      noise(0.35, 0.22, 1800);
      tone(520, 0.18, 'sine', 0.06, 0.05, 380);
      break;
    case 'harvest':
      tone(660, 0.1, 'sine', 0.22);
      tone(880, 0.12, 'sine', 0.22, 0.07);
      tone(1320, 0.16, 'sine', 0.18, 0.14);
      break;
    case 'coin':
      tone(988, 0.09, 'square', 0.1);
      tone(1319, 0.14, 'square', 0.1, 0.08);
      break;
    case 'buy':
      tone(784, 0.08, 'triangle', 0.18);
      tone(1047, 0.12, 'triangle', 0.18, 0.06);
      break;
    case 'squash':
      noise(0.08, 0.3, 900);
      tone(180, 0.1, 'square', 0.15, 0, 90);
      break;
    case 'day':
      tone(523, 0.25, 'sine', 0.16);
      tone(659, 0.25, 'sine', 0.16, 0.12);
      break;
    case 'rain':
      noise(0.6, 0.12, 1200);
      tone(392, 0.3, 'sine', 0.12, 0.1);
      break;
    case 'error':
      tone(140, 0.16, 'sawtooth', 0.12, 0, 110);
      break;
    case 'click':
      tone(600, 0.05, 'triangle', 0.12);
      break;
    case 'over':
      tone(523, 0.3, 'sine', 0.18);
      tone(659, 0.3, 'sine', 0.18, 0.2);
      tone(784, 0.4, 'sine', 0.18, 0.4);
      tone(1047, 0.6, 'sine', 0.2, 0.6);
      break;
    default:
      break;
  }
}

// A soft ambient bed: two detuned sines that swell with the season.
// Started once on first user gesture; kept quiet so it never annoys.
let padNodes = null;
export function startPad() {
  if (muted || padNodes) return;
  const ac = audio();
  if (!ac) return;
  const gain = ac.createGain();
  gain.gain.value = 0.035;
  gain.connect(ac.destination);
  const o1 = ac.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = 196;
  const o2 = ac.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = 294.5;
  o1.connect(gain);
  o2.connect(gain);
  o1.start();
  o2.start();
  padNodes = { o1, o2, gain };
}
