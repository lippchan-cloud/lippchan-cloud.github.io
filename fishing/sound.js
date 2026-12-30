let ctx,
  noise,
  weather,
  started = false,
  enabled = true;
const lake = new Audio('audio/lake.mp3');
lake.loop = true;
lake.volume = 0.4;
export function environment(s) {
  enabled = s.sound;
  if (!enabled || document.hidden) {
    lake.pause();
    ctx?.suspend();
    return;
  }
  if (!started) return;
  if (lake.paused) lake.play().catch(() => {});
  if (!ctx) return;
  ctx.resume().catch(() => {});
  const level = [0.005, 0.009, 0.026, 0.063, 0.003, 0.012][s.sky] + (s.site >= 11 ? 0.014 : 0);
  weather.gain.setTargetAtTime(level, ctx.currentTime, 0.5);
}
export function activate(s) {
  if (!s.sound || started) return;
  started = true;
  try {
    ctx = new AudioContext();
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = 2 * Math.random() - 1;
    const n = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    n.loop = true;
    n.buffer = noise;
    f.type = 'lowpass';
    f.frequency.value = 2300;
    weather = ctx.createGain();
    weather.gain.value = 0;
    n.connect(f).connect(weather).connect(ctx.destination);
    n.start();
  } catch {
    ctx = null;
  }
  environment(s);
}
function pulse(freq, end, length, vol, delay = 0, hiss = false) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + delay,
    gain = ctx.createGain(),
    n = hiss ? ctx.createBufferSource() : ctx.createOscillator();
  let oscillator = n;
  if (hiss) {
    n.buffer = noise;
    oscillator = ctx.createBiquadFilter();
    oscillator.type = 'bandpass';
    n.connect(oscillator);
  }
  oscillator.frequency.setValueAtTime(freq, t);
  oscillator.frequency.exponentialRampToValueAtTime(end, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.018, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  oscillator.connect(gain).connect(ctx.destination);
  n.start(t);
  n.stop(t + length);
}
export function fx(k) {
  if (k === 'start') pulse(510, 300, 0.07, 0.05);
  if (k === 'throw') pulse(470, 4200, 0.48, 0.21, 0, true);
  if (k === 'click') pulse(1150, 460, 0.075, 0.06);
  if (k === 'reel') pulse(2400, 1150, 0.043, 0.09, 0, true);
  if (k === 'run' || k === 'hook') pulse(1300, 280, 0.33, 0.1, 0, true);
  if (k === 'lost') pulse(480, 95, 0.38, 0.064);
  if (k === 'bite') {
    pulse(1230, 1100, 0.36, 0.13);
    pulse(1450, 1270, 0.48, 0.095, 0.11);
  }
  if (['plop', 'twitch', 'catch', 'bite', 'run'].includes(k)) {
    const a = k === 'twitch' ? 0.35 : k === 'catch' ? 1.7 : 1;
    pulse(510, 1600, 0.52, 0.21 * a, 0, true);
    pulse(520, 80, 0.14, 0.15 * a);
    for (let i = 0; i < 7; i++) {
      const f = 330 + Math.random() * 650;
      pulse(f, f * 1.7, 0.075, 0.023 * a, 0.034 * i);
    }
  }
  if (k === 'catch') for (const f of [880, 1320, 1760]) pulse(f, f, 0.75, 0.047, 0.14);
}
