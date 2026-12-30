import { modes, sites, rods, baits, gear, fish, skies, phase, lvl, floorXP } from './waters.js';
import { Fishing, clamp, quest, quests } from './engine.js';
import { load, save } from './save.js';
import { draw, splash, prepareFish } from './render.js';
import { environment, activate, fx } from './sound.js';
import { menus } from './menus.js';
const $ = (q) => document.querySelector(q),
  button = $('#action'),
  panel = $('#panel'),
  scene = $('#scene'),
  s = load();
const svg = (id) => '<svg><use href="#' + id + '"/></svg>';
let toastTimer,
  second = '',
  active = null,
  lastState = '',
  timer = 0,
  lastReel = 0;
const toast = (msg) => {
  clearTimeout(toastTimer);
  $('#toast').textContent = msg;
  $('#toast').classList.add('on');
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 2300);
};
function persist() {
  if (!save(s)) toast('浏览器未能存档，请到设置导出进度');
}
function clock() {
  const m = Math.floor(s.hour * 60);
  const tag = m + '-' + s.sky + '-' + s.site;
  if (second === tag) return;
  second = tag;
  const night = phase(s.hour) === 3;
  $('#time').textContent = [Math.floor(m / 60), m % 60].map((x) => String(x).padStart(2, '0')).join(':');
  $('#temp').textContent =
    (s.sky === 5 ? -2 : sites[s.site].temp + [0, 4, 1, -4][phase(s.hour)] - [0, 2, 3, 5, 1, 0][s.sky]) +
    '°C';
  $('#windSpeed').innerHTML = svg('wind') + [1.6, 2.4, 3.2, 5.8, 0.8, 2.1][s.sky] + ' m/s';
  $('#sky').innerHTML =
    svg(s.sky ? 'cloud' : night ? 'moon' : 'sun') + '<span>' + skies[s.sky] + '</span>';
}
function update() {
  const l = lvl(s.xp),
    mode = s.mode,
    rod = rods[s.rods[mode]],
    bait = baits[s.baits[mode]];
  $('#who').innerHTML =
    '<b>Lv. ' +
    l +
    '</b>' +
    ['初钓者', '垂钓好手', '巡湖钓师', '寻鱼达人', '山海大师'][Math.min(4, Math.floor(l / 6))];
  $('#xp').style.width = ((s.xp - floorXP(l)) / (floorXP(l + 1) - floorXP(l))) * 100 + '%';
  $('#money').textContent = s.money.toLocaleString();
  $('#task').classList.toggle(
    'badge',
    quests.some((_, i) => quest(s, i).done),
  );
  $('#place').textContent = sites[s.site].name;
  if (scene.getAttribute('src') !== 'art/' + s.site + '.webp') scene.src = 'art/' + s.site + '.webp';
  $('#rodName').textContent = rod.name;
  $('#rodSpec').textContent = (mode ? '路亚竿' : '手竿') + ' · ' + rod.length + 'm';
  $('#baitIcon').src = 'art/i' + (mode ? 8 : 7) + '.webp';
  $('#baitName').textContent = bait.name;
  $('#baitSpec').textContent = mode ? '拟饵' : '钓饵';
  $('#sound').innerHTML = svg(s.sound ? 'volume' : 'mute');
  $('#sound').ariaLabel = s.sound ? '关闭声音' : '开启声音';
  document
    .querySelectorAll('[data-mode]')
    .forEach((b) => b.classList.toggle('active', +b.dataset.mode === mode));
  $('#tracking').hidden = s.focus < 0;
  $('#tracking').textContent = s.focus >= 0 ? '追踪 · ' + fish[s.focus].name : '';
  lastState = '';
  environment(s);
  clock();
}
function change() {
  update();
  persist();
}
function vibrate(n) {
  if (s.haptic) navigator.vibrate?.(n);
}
const g = new Fishing(s, (k, arg) => {
  fx(k);
  if (k === 'catch') {
    vibrate([35, 40, 55]);
    splash(1.6);
    change();
    g.result = arg;
    g.set('landed');
  }
  if (k === 'bonus') toast('命中鱼群 · 诱鱼加速');
  if (k === 'bite') {
    splash(0.65);
    vibrate([27, 30, 40]);
  }
  if (k === 'plop') prepareFish(g.fish);
  if (k === 'plop' || k === 'hook' || k === 'run') {
    splash(k === 'plop' ? 0.84 : 1.2);
    vibrate(k === 'run' ? 20 : 13);
  }
  if (k === 'lost') {
    toast(arg);
    vibrate(80);
  }
  if (k === 'twitch') splash(0.35);
});
const ui = menus({ s, change, toast, game: g });
function feedback() {
  const key = g.state;
  let [action, hint] = {
    landed: ['上鱼', '成功上鱼！'],
    idle: ['抛竿', '按住蓄力，松开抛竿'],
    charge: ['蓄力', '松开抛竿'],
    fly: ['抛投', '抛竿中…'],
    wait: s.mode
      ? ['收饵', g.held ? '适当停顿，等鱼追饵' : '按住收饵，点按抽动']
      : ['提竿', g.nibble > 0.12 ? '鱼在试探，先别提竿' : '留意浮漂，等它下沉'],
    bite: ['提竿', g.held ? '松开，再按一下提竿！' : '咬钩了，立即提竿！'],
    fight: [
      '收线',
      g.tension > 0.73
        ? '松手卸力！'
        : g.tension < 0.22
          ? '按住收紧鱼线'
          : g.run
            ? '鱼在冲刺，适当松手'
            : '按住收线，保持在绿区',
    ],
  }[key];
  const marker = key + hint;
  if (lastState !== marker) {
    lastState = marker;
    $('#hud').classList.toggle('busy', key !== 'idle');
    $('#action strong').textContent = action;
    button.ariaLabel = action;
    button.classList.toggle('urgent', key === 'bite');
    $('#cancel').hidden = key !== 'wait';
    $('#meter').hidden = !['fight', 'charge'].includes(key);
    $('#hint').innerHTML = (key === 'idle' ? svg('mouse') : '') + hint;
    $('#hint').style.color =
      key === 'bite' || (key === 'fight' && g.tension > 0.73) ? '#ffda78' : 'white';
    $('#zone').style.left = key === 'charge' ? '82%' : '24%';
    $('#zone').style.width = key === 'charge' ? '18%' : '48%';
  }
  const value =
    key === 'fight' ? g.tension : key === 'charge' ? g.power : key === 'bite' ? 1 - g.age / g.window : 0;
  if (value || button.style.getPropertyValue('--progress') !== '0%')
    button.style.setProperty('--progress', clamp(value) * 100 + '%');
  if (!$('#meter').hidden) {
    const fight = key === 'fight';
    $('#title').textContent = (fight ? '张力 ' : '力度 ') + Math.round(value * 100) + '%';
    $('#distance').textContent =
      (fight ? '剩余 ' : '约 ') +
      (fight ? g.range * g.reach : (0.28 + 0.72 * g.power) * rods[s.rods[s.mode]].reach).toFixed(1) +
      ' m';
    $('#pointer').style.left = 'calc(' + clamp(value) * 100 + '% - 3px)';
  }
}
function down(id, x) {
  if (active !== null || panel.open || g.state === 'landed') return;
  active = id;
  activate(s);
  g.down(x);
  feedback();
}
function up(id, cancel = false) {
  if (active === null || active !== id) return;
  active = null;
  if (cancel && g.state === 'charge') g.reset();
  else g.up();
  feedback();
}
for (const el of [button, $('#world')]) {
  el.onpointerdown = (e) => {
    if (active !== null || e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    down(e.pointerId, el === button ? null : e.clientX / innerWidth);
  };
  el.onpointermove = (e) => {
    if (g.state === 'charge' && el !== button && e.pointerId === active)
      g.aim = clamp(e.clientX / innerWidth, 0.19, 0.78);
  };
  el.onpointerup = (e) => up(e.pointerId);
  el.onpointercancel = el.onlostpointercapture = (e) => up(e.pointerId, true);
  el.oncontextmenu = (e) => e.preventDefault();
}
document.addEventListener('keydown', (e) => {
  if (panel.open) {
    if (panel.classList.contains('result') && e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      panel.close();
    }
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) down('key');
  }
  if (e.key === 'Escape' && g.state === 'idle' && !$('#showHud').hidden) $('#showHud').click();
  if (e.key === 'Escape' && ['wait', 'charge'].includes(g.state)) {
    g.reset();
    active = null;
  }
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space') up('key');
});
addEventListener('blur', () => up(active, true));
$('#cancel').onclick = () => {
  g.reset();
  active = null;
};
document.addEventListener('pointerdown', () => activate(s), { passive: true });
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || panel.open || b === button) return;
  if (b.id === 'sound') {
    s.sound = !s.sound;
    activate(s);
    change();
    return;
  }
  if (g.state !== 'idle' && (b.dataset.open || b.dataset.mode)) return toast('本竿结束后可以切换');
  if (b.dataset.mode) {
    s.mode = +b.dataset.mode;
    change();
    fx('click');
  }
  if (b.dataset.open) {
    fx('click');
    ui.open(b.dataset.open);
  }
});
let before = performance.now(),
  time = 0,
  weatherTime = 0;
function frame(now) {
  const dt = Math.min(0.055, (now - before) / 1000);
  before = now;
  if (!panel.open && !document.hidden) {
    time += dt;
    timer += dt;
    weatherTime += dt;
    if (!s.slow) s.hour = (s.hour + dt / 60) % 24;
    if (s.auto && weatherTime > 155 && g.state === 'idle') {
      s.sky = [0, 0, 0, 1, 1, 2, 3, 4, 5][Math.floor(Math.random() * 9)];
      weatherTime = 0;
      environment(s);
      toast('天气转为' + skies[s.sky]);
    }
    if (timer > 0.4) {
      clock();
      timer = 0;
    }
    g.tick(dt);
    if (g.state === 'landed' && g.age > 0.64) {
      g.reset();
      ui.caught(g.result);
    }
    if ((g.state === 'fight' || (g.state === 'wait' && s.mode)) && g.held && time - lastReel > 0.085) {
      fx('reel');
      lastReel = time;
    }
    feedback();
    draw(g, s, dt, time);
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
  before = performance.now();
  environment(s);
  if (document.hidden) {
    up(active, true);
    persist();
  }
});
addEventListener('pagehide', persist);
update();
feedback();
requestAnimationFrame(frame);
