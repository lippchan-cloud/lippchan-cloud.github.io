import { phase, rods } from './waters.js';
import { art } from './illustration.js';
const pages = [new Image(), new Image()];
let specimen = 0;
export function prepareFish(f) {
  specimen = art(f);
  const page = pages[specimen >> 4];
  if (!page.src) page.src = 'art/f' + (specimen >> 4) + '.webp';
}
const canvas = document.querySelector('#world'),
  c = canvas.getContext('2d'),
  scene = document.querySelector('#scene'),
  tint = document.querySelector('#tint');
const { sin, cos, PI, abs, min, max, pow } = Math,
  tau = 2 * PI;
const rings = [],
  drops = [];
let w,
  h,
  u,
  X = 0.48,
  Y = 0.62,
  lift = 0,
  curve = 0,
  hook = 0,
  weather = '';
function resize() {
  const scale = min(devicePixelRatio, 2, Math.sqrt(3400000 / (innerWidth * innerHeight)));
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  u = max(0.67, min(1.4, h / 830, w / 910));
  canvas.width = w * scale;
  canvas.height = h * scale;
  c.setTransform(scale, 0, 0, scale, 0, 0);
}
resize();
addEventListener('resize', resize);
function line(x, y, X, Y, color, width) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function oval(x, y, a, b, color, width = 0, tilt = 0) {
  c.beginPath();
  c.ellipse(x, y, a, b, tilt, 0, tau);
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
const particles = Array.from({ length: 260 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
  Math.random(),
]);
export function splash(size = 1) {
  for (let i = 0; i < size * 24; i++)
    drops.push({
      x: X * w,
      y: Y * h,
      dx: (Math.random() - 0.5) * 270 * u * size,
      dy: -Math.random() * 220 * u * size,
      t: 0,
    });
  for (let i = 0; i < 3; i++) rings.push({ x: X, y: Y, t: -i * 0.16, size });
}
function atmosphere(s, t) {
  const p = phase(s.hour),
    sky = s.sky,
    key = sky + '-' + p;
  if (weather !== key) {
    weather = key;
    const filter = [
      'saturate(1.16) sepia(.19)',
      'none',
      'sepia(.42) saturate(1.6) hue-rotate(-16deg) brightness(.87)',
      'saturate(.55) brightness(.46) contrast(1.18)',
    ][p];
    scene.style.filter =
      (filter === 'none' ? '' : filter) +
      ' ' +
      [
        '',
        'saturate(.74) brightness(.88)',
        'saturate(.68) brightness(.81)',
        'saturate(.55) brightness(.64)',
        'saturate(.7)',
        'saturate(.35) brightness(1.04)',
      ][sky];
    tint.style.backgroundColor = ['#ffab4910', '#00000000', '#dc441437', '#132a646e'][p];
  }
  if ((p === 2 || p === 0) && sky < 2) {
    const alpha = p === 2 ? 1 : Math.max(0, (8 - s.hour) / 3);
    const glow = c.createLinearGradient(0, 0, 0, h * 0.66);
    glow.addColorStop(0, '#6e437c5c');
    glow.addColorStop(0.31, '#ff946182');
    glow.addColorStop(0.58, '#ffdd8182');
    glow.addColorStop(1, '#fd790000');
    c.globalAlpha = alpha;
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h * 0.66);
    c.globalAlpha = 1;
  }
  if (p === 3 && sky < 4) {
    for (let i = 0; i < 94; i++) {
      const [a, b, d] = particles[i];
      c.globalAlpha = 0.45 + 0.38 * sin(t * 2 + d * 600);
      oval(a * w, b * h * 0.15, 1, 0.9, '#fff9da');
    }
    c.globalAlpha = 1;
    const x = w * 0.62,
      y = h * 0.128,
      r = 17 * u;
    const moon = c.createRadialGradient(x, y, r, x, y, 5 * r);
    moon.addColorStop(0, '#dbeaff88');
    moon.addColorStop(1, '#dbeaff00');
    c.globalAlpha = sky ? 0.44 : 1;
    oval(x, y, 5 * r, 5 * r, moon);
    oval(x, y, r, r, '#eaffff');
    c.globalAlpha = 1;
  }
  if (sky >= 4) {
    const fog = c.createLinearGradient(0, h * 0.14, 0, h * 0.8);
    fog.addColorStop(0, '#e6f5ff00');
    fog.addColorStop(0.45, p === 3 ? '#8da4c85c' : sky === 4 ? '#f3ffffb8' : '#e3ffff5c');
    fog.addColorStop(1, '#e6f5ff00');
    c.fillStyle = fog;
    c.fillRect(0, 0, w, h);
  }
  const wind = [1, 1.5, 2, 4, 0.45, 0.8][sky];
  if (sky === 2 || sky === 3 || sky === 5) {
    const snow = sky === 5;
    for (let i = 0; i < (sky === 3 ? 255 : 124); i++) {
      const [a, b, d, e] = particles[i],
        y = ((b + t * (snow ? 0.08 : 1.15) * (0.65 + d)) % 1) * h,
        x = ((a + t * wind * 0.017 + 1) % 1) * w;
      if (snow) oval(x + sin(t + e * 9) * 12, y, d * 2.5 + 0.5, d * 2.5 + 0.5, '#f3ffffb8');
      else {
        line(x, y, x + wind, y + 11 * d + 4, '#e1f4ff6e', 0.75 + d * 0.6);
        const q = (d + t * 1.7) % 1;
        c.globalAlpha = (1 - q) * 0.64;
        oval(a * w, h * (0.47 + e * 0.53), q * 12, q * 3, '#fff', 0.8);
        c.globalAlpha = 1;
      }
    }
  }
  if (p !== 3 && sky < 2) {
    for (let i = 0; i < 4; i++) {
      const x = ((0.8 + i * 0.03 + t * 0.023) % 1) * w,
        y = (0.17 + 0.015 * i + sin(t * 0.82 + i) * 0.018) * h,
        k = 6 * u;
      const dy = (0.28 + sin(t * 4 + i) * 0.42) * k;
      c.beginPath();
      c.moveTo(x - k, y - dy);
      c.quadraticCurveTo(x - k * 0.4, y - dy - 2, x, y);
      c.quadraticCurveTo(x + k * 0.4, y - dy - 2, x + k, y - dy);
      c.strokeStyle = '#214554c9';
      c.lineWidth = 1.4 * u;
      c.stroke();
    }
  }
  // Waves follow perspective. Sparkle locations drift slowly with the breeze.
  const dark = p === 3 || sky > 1;
  for (const [a, b, d, e] of particles) {
    const x = a * w + sin(t * 0.45 + e * 8) * 15,
      y = (0.45 + 0.55 * b) * h + sin(t * wind + e * 365) * 2;
    const f = pow(0.5 + 0.5 * cos(t * 2.4 + d * 405), 9);
    c.globalAlpha = (dark ? 0.15 : 0.42) * f;
    oval(x, y, 1 + d * 12 * (0.4 + b), 0.45 + b, '#e8ffff');
    if (e < 0.13) {
      c.globalAlpha *= 2;
      oval(x, y, 1, 1 + b * 4, '#ffffe4');
      oval(x, y, 3, 1.8, 'white');
    }
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const a = (t * 0.067 + i * 0.37) % 1;
    const x = w * (i % 2 ? 1 - a : a),
      y = (0.68 + i * 0.09) * h + sin(a * 18) * 9;
    c.save();
    c.translate(x, y);
    c.scale(i % 2 ? -u : u, u);
    c.rotate(sin(t * 2 + i) * 0.075);
    c.fillStyle = '#00243530';
    c.beginPath();
    c.moveTo(46, 0);
    c.bezierCurveTo(33, -9, 11, -12, -24, -2);
    c.lineTo(-42, -8 + sin(t * 5) * 4);
    c.lineTo(-42, 9 + sin(t * 5) * 4);
    c.lineTo(-24, 2);
    c.bezierCurveTo(11, 12, 33, 9, 46, 0);
    c.fill();
    c.restore();
  }
}
function rod(ax, ay, bx, by, bend, mode, tone) {
  // Tapered graphite shaft. Each segment has a normal to the flexed centreline.
  const len = Math.hypot(bx - ax, by - ay),
    nx = (ay - by) / len,
    ny = (bx - ax) / len;
  const radius = (t) => u * (1.26 + 17 * pow(1 - t, 1.28));
  function point(t) {
    const flex = (0.56 + 0.44 * t) * 4 * t * (1 - t) * bend;
    return [ax + (bx - ax) * t + nx * flex, ay + (by - ay) * t + ny * flex];
  }
  function part(a, b, colors, fat = 0) {
    const [x, y] = point(a),
      [ex, ey] = point(b),
      r = radius(a) + fat * u,
      R = radius(b) + fat * u;
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(ey - y, ex - x));
    const l = Math.hypot(ex - x, ey - y) + 0.7;
    const g = c.createLinearGradient(0, -r, 0, r);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    c.beginPath();
    c.moveTo(0, -r);
    c.lineTo(l, -R);
    c.lineTo(l, R);
    c.lineTo(0, r);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.restore();
  }
  const gold = ['#734117', '#ffbc40', '#fff6b2', '#e5a637', '#994a13', '#573314', '#ffca57'];
  const shaft = ['#030e1b', '#1c3147', '#526777', '#172537', '#07101d', '#152c41', '#86a8b5'];
  const color = ['#e36524', '#05a6b8', '#b73043', '#58a36b', '#a777e8'][tone];
  const trim = ['#2c1510', color, '#ffc590', color, '#6b2e1c', '#1e1820'];
  for (let i = 0; i < 66; i++) part(i / 66, (i + 1) / 66, shaft);
  for (const v of [0.105, 0.29, 0.488, 0.659, 0.804, 0.91, 0.988]) {
    const d = (1.25 - v) * 0.022;
    part(v - d, v + d * 0.22, trim, 1);
    part(v - d * 1.45, v - d, gold, 1);
    part(v + d * 0.22, v + d * 0.58, gold, 1);
    if (v < 0.9) part(v - d * 2, v - d * 1.86, gold, 0.4);
    if (mode) {
      const [x, y] = point(v),
        r = radius(v) * 1.4;
      line(x, y, x - r * 0.95, y + r * 1.25, '#1b2332', r * 0.26);
      oval(x - r, y + r * 1.2, max(1, r * 0.45), max(1, r * 0.6), '#1a2533', 2.2 * u, -0.51);
      oval(x - r, y + r * 1.2, max(1, r * 0.45), max(1, r * 0.6), '#b4c1c4', 0.8 * u, -0.51);
    }
  }
  part(0, 0.086, ['#37261a', '#b8753d', '#f7c781', '#c1874d', '#835127', '#3d2b25'], 3);
  part(0.086, 0.098, gold, 3);
  if (mode) {
    const [x, y] = point(0.153);
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    c.rotate(-0.48);
    line(0, 0, -12, 43, '#111d2a', 13);
    line(0, 0, -12, 43, '#526371', 5);
    oval(-15, 54, 34, 21, '#152531');
    oval(-18, 48, 26, 18, '#556577');
    for (let k = 3; k < 27; k++)
      oval(-44 - k, 51, 8, 22, [4, 5, 23, 24].includes(k) ? '#efae39' : k % 2 ? '#839ea4' : '#43585b');
    oval(-72, 51, 7, 21, '#171c24', 4);
    line(-16, 51, 23, 81, '#20202a', 6);
    oval(26, 83, 14, 8, '#161e27');
    c.restore();
  }
}
function ripple(x, y, t, size = 1) {
  c.globalAlpha = (1 - t) * 0.75;
  const rx = (8 + t * 62) * size * u,
    ry = rx * 0.24;
  oval(x, y + 2, rx, ry, '#0a37468c', 2 * u);
  oval(x, y, rx, ry, '#fff', 1.6 * u);
  c.globalAlpha = 1;
}
function bobber(mode) {
  if (mode) {
    c.rotate(-0.32);
    oval(0, -1, 18, 6, '#432b14');
    oval(0, -2, 17, 5, '#f9881f');
    oval(0, 0, 14, 2, '#fffadd');
    oval(-11, -3, 2, 2, 'black');
    return;
  }
  line(0, 9, 0, -52, '#101a22', 4.8);
  for (let i = 0; i < 6; i++) line(0, -15 - i * 7, 0, -20 - i * 7, i < 3 ? '#fdff80' : '#ff5314', 3.5);
  oval(0, -54, 2.7, 5, '#ff4d1b');
  oval(0, -6, 6, 13, '#182532');
  oval(0, -7, 5, 11, '#fffade');
  oval(0, -11, 5, 7, '#ff4815');
  oval(-1, -14, 1.4, 2.4, 'white');
  line(-5, -8, 5, -8, '#11212a', 2);
}
export function draw(g, s, dt, t) {
  c.clearRect(0, 0, w, h);
  atmosphere(s, t);
  const landed = g.state === 'landed',
    fight = g.state === 'fight',
    charging = g.state === 'charge',
    fly = g.state === 'fly',
    bite = g.state === 'bite',
    wait = g.state === 'wait',
    lure = s.mode;
  const ease = 1 - Math.exp(-dt * 10),
    q = fly ? min(1, g.age / 0.58) : 1;
  const x = fight ? g.aim + sin(t * 2 + g.fish.seed) * 0.08 + sin(t * 4.5) * 0.025 : g.aim;
  const y = charging
    ? 0.695 - 0.2 * g.power
    : wait || fight || bite || fly
      ? 0.71 - 0.21 * g.range
      : 0.634;
  X += (max(0.16, min(0.81, x)) - X) * ease;
  Y += (y - Y) * ease;
  const pull = fight ? g.tension : 0,
    dip = wait && !lure ? g.nibble : bite ? 0.87 : 0;
  const px = X * w,
    py = Y * h + sin(t * 2.8) * 2 * u + dip * 32 * u;
  const aimLift = landed
    ? 0.21
    : charging
      ? 0.16 * g.power
      : fly
        ? -0.18 * sin(q * PI)
        : fight
          ? 0.16 + pull * 0.14
          : 0;
  lift += (aimLift - lift) * ease;
  curve += ((fight ? 68 + pull * 132 : charging ? 52 : 15) - curve) * ease;
  hook += ((fight ? 1 : 0) - hook) * ease;
  const ax = w * (w < h ? 0.968 - 0.34 * hook : 0.815),
    ay = h + min(50, h * 0.04);
  const bx =
    Math.min(w < h ? 0.765 : 0.94, 0.575 + (X - 0.48) * 0.64 + lift * (w < h ? 0.29 : 0.59)) * w +
    sin(t * 1.25) * 3 * u;
  const by =
    h * (0.29 - lift * 0.58 + hook * 0.07) + cos(t * 1.9) * 3 * u + (fight ? sin(t * 13) * 5 : 0);
  const fx = fly ? bx + (px - bx) * q : px,
    fy = fly ? by + (py - by) * q - sin(q * PI) * h * 0.24 : py;
  if (charging || g.state === 'idle') {
    const sx = g.shoal.x * w,
      sy = (0.71 - 0.21 * (0.28 + 0.72 * g.shoal.power)) * h;
    c.save();
    c.translate(sx, sy);
    c.scale(u, u);
    const match = abs(g.aim - g.shoal.x) < 0.084 && abs(g.power - g.shoal.power) < 0.17;
    if (charging) {
      c.setLineDash([6, 4]);
      oval(0, 0, 49, 17, match ? '#ffe16c' : '#85fff5', 2.6);
      c.setLineDash([]);
      oval(0, 0, 48, 16, match ? '#f9ce3f77' : '#44ffec55');
    }
    for (let i = 0; i < 3; i++) {
      const q = t * 1.45 + i * 2;
      c.save();
      c.translate(24 * cos(q), 7 * sin(q));
      c.scale(sin(q) > 0 ? -1 : 1, 1);
      oval(0, 0, 12, 3.5, '#06273977');
      c.beginPath();
      c.moveTo(-7, 0);
      c.lineTo(-16, 4);
      c.lineTo(-16, -4);
      c.fill();
      c.restore();
      c.globalAlpha = 0.5;
      oval(22 * cos(q), 7 * sin(q), 5 + 3 * cos(q), 1.8, '#ebffff', 0.9);
      c.globalAlpha = 1;
    }
    c.restore();
  }
  if (!charging && !fly) {
    for (let i = 0; i < 3; i++)
      ripple(px, py, (t * (fight ? 1.4 : 0.52) + i / 3) % 1, fight ? 1.28 : 0.88);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.t += dt * 1.1;
    if (r.t > 1) rings.splice(i, 1);
    else if (r.t > 0) ripple(r.x * w, r.y * h, r.t, r.size * 1.6);
  }
  if (fight) {
    c.save();
    c.translate(px, py);
    c.scale(u, u);
    c.rotate(sin(t * 3) * 0.45);
    const l = 1 + Math.log2(g.kg + 1) * 0.075;
    c.scale(l, l);
    const tail = sin(t * (g.run ? 22 : 10)) * 10;
    c.fillStyle = '#022732af';
    c.beginPath();
    c.moveTo(40, 0);
    c.bezierCurveTo(33, -14, 9, -14, -26, tail * 0.6 - 3);
    c.quadraticCurveTo(-39, tail - 8, -46, tail - 11);
    c.lineTo(-44, tail + 10);
    c.lineTo(-26, tail * 0.6 + 3);
    c.bezierCurveTo(11, 15, 25, 16, 40, 0);
    c.fill();
    oval(10, -4, 21, 3, '#afe6ec52', 0, -0.14);
    oval(30, -3, 1.6, 1.4, '#ffffff80');
    for (let k = 0; k < 12; k++)
      oval(sin(t * 13 + k * 9) * 37, cos(k * 3.6 + t * 9) * 10, 3 + sin(k) * 2, 1.6, '#fff9');
    c.restore();
  }
  if (!charging && !landed) {
    const sag = (fight ? 1 - pull : 1) * u * (lure ? 24 : 14);
    c.beginPath();
    c.moveTo(bx, by);
    c.quadraticCurveTo((bx + fx) / 2 + sag, (by + fy) / 2 + sag, fx, fy);
    c.lineWidth = 2.15 * u;
    c.strokeStyle = '#0a2f435c';
    c.stroke();
    c.lineWidth = 1.14 * u;
    c.strokeStyle = '#f6fff0ef';
    c.stroke();
    if (!fight) {
      c.save();
      c.translate(fx, fy);
      c.scale(u, u);
      c.rotate(sin(t * 2.2) * 0.063 + (fly ? 6 * q : 0));
      if (!fly) {
        c.save();
        c.scale(0.9, -0.65);
        c.globalAlpha = 0.32;
        bobber(lure);
        c.restore();
      }
      c.beginPath();
      c.rect(-40, -100, 80, 101 - dip * 32);
      c.clip();
      bobber(lure);
      c.restore();
    }
  } else if (landed) {
    const p = min(1, g.age / 0.64),
      sheet = pages[specimen >> 4];
    const x = px + (w * 0.5 - px) * p,
      y = py - h * 0.29 * 4 * p * (1 - p) + h * 0.12 * p;
    const size = min(w * 0.72, (145 + 125 * p) * u);
    c.save();
    c.translate(x, y);
    c.rotate(0.84 - 1.75 * p);
    c.globalAlpha = min(1, p * 10);
    if (sheet.naturalWidth) {
      const sw = sheet.naturalWidth / 4,
        sh = sheet.naturalHeight / 4;
      c.drawImage(
        sheet,
        (specimen % 4) * sw,
        Math.floor((specimen % 16) / 4) * sh,
        sw,
        sh,
        -size / 2,
        -size / 3,
        size,
        size / 1.5,
      );
    }
    c.restore();
  } else {
    c.save();
    c.translate(px, py);
    c.scale(u * 1.45, u * 0.58);
    c.rotate(t * 1.7);
    c.setLineDash([12, 6]);
    oval(0, 0, 34, 34, '#fff4');
    oval(0, 0, 34, 34, '#fff9cc', 3);
    oval(0, 0, 6, 6, '#ffcb4d');
    c.restore();
  }
  rod(ax, ay, bx, by, min(curve * u, w * 0.135), lure, rods[s.rods[lure]].tone);
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.t += dt;
    const y = d.t * (d.dy + 410 * u * d.t);
    if (y > 6) drops.splice(i, 1);
    else oval(d.x + d.dx * d.t, d.y + y, 2 * u, 3 * u, '#dcffffcc');
  }
  if (bite) {
    c.save();
    c.translate(px, py - 99 * u + 5 * sin(t * 14));
    c.fillStyle = '#ffad2e';
    c.strokeStyle = 'white';
    c.lineWidth = 3;
    c.font = '900 ' + 48 * u + 'px system-ui';
    c.textAlign = 'center';
    c.strokeText('!', 0, 0);
    c.fillText('!', 0, 0);
    c.restore();
  }
}
