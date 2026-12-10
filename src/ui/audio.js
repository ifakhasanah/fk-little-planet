// Efek suara sintetis kecil (WebAudio). Default mati.
let ctx = null;
let on = localStorage.getItem('fk-sound') === '1';
let ambient = null;

function ac() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.06, slide = 0) {
  if (!on) return;
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur + 0.02);
}

function startAmbient() {
  if (ambient || !on) return;
  const c = ac();
  // angin: noise yang difilter
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 420;
  const g = c.createGain();
  g.gain.value = 0.018;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
  // kicau burung sesekali
  const bird = setInterval(() => {
    if (Math.random() < 0.5) return;
    const base = 1800 + Math.random() * 1400;
    for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) setTimeout(() => tone(base, 0.09, 'sine', 0.025, 1.4), k * 120);
  }, 2600);
  ambient = { stop() { src.stop(); clearInterval(bird); } };
}

export const sfx = {
  get on() { return on; },
  toggle() {
    on = !on;
    localStorage.setItem('fk-sound', on ? '1' : '0');
    if (on) { startAmbient(); this.pop(); } else { ambient?.stop(); ambient = null; }
    return on;
  },
  unlock() { if (on) startAmbient(); },
  blip() { tone(520 + Math.random() * 120, 0.05, 'triangle', 0.025); },
  pop() { tone(660, 0.12, 'sine', 0.07, 1.6); },
  chime() { [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.05), i * 90)); },
  whoosh() {
    if (!on) return;
    const c = ac();
    const buf = c.createBuffer(1, c.sampleRate * 0.8, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI);
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(400, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(1600, c.currentTime + 0.7);
    const g = c.createGain();
    g.gain.value = 0.12;
    s.connect(f).connect(g).connect(c.destination);
    s.start();
  },
  step() { tone(140 + Math.random() * 30, 0.06, 'triangle', 0.03, 0.7); },
};
