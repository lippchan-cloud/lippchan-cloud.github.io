import { rods, fish, pools, odds, pick, lvl } from './waters.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const fresh = () => ({
  version: 1,
  xp: 0,
  money: 180,
  site: 0,
  mode: 0,
  book: {},
  log: [],
  focus: -1,
  rods: [0, 25],
  baits: [0, 64],
  gear: [0, 0, 0, 0, 0, 0],
  owned: [[0, 25], [0, 64], []],
  hour: 8.2,
  sky: 0,
  auto: true,
  sound: true,
  haptic: true,
  slow: false,
  stats: [0, 0, 0, 0, 0, 0],
  claimed: [0, 0, 0, 0, 0, 0],
});
export const quests = [
  '钓获鱼类',
  '用台钓上鱼',
  '用路亚上鱼',
  '发现新鱼种',
  '钓获珍稀及以上',
  '精准提竿',
];
export const stars = (s) => pools.filter((pool) => pool.filter((f) => s.book[f.id]).length >= 5).length;
export function quest(s, i) {
  const n = s.claimed[i],
    target = [1, 3, 3, 5, 2, 3][i] + n * [5, 5, 5, 5, 3, 4][i];
  const end = i === 3 ? Math.min(target, fish.length) : target,
    complete = i === 3 && n >= 52;
  return {
    label: quests[i],
    complete,
    end,
    done: !complete && s.stats[i] >= end,
    coins: 60 + i * 14 + Math.min(n, 12) * 4,
    xp: 30 + 5 * i,
  };
}
export class Fishing {
  constructor(save, event = () => {}) {
    this.s = save;
    this.event = event;
    this.aim = 0.48;
    this.shoal = { x: 0.37, power: 0.73 };
    this.reset();
  }
  reset() {
    this.held = false;
    this.power = this.range = this.nibble = this.tension = 0;
    this.set('idle');
  }
  set(state) {
    this.state = state;
    this.age = 0;
  }
  fail(reason) {
    this.reset();
    this.event('lost', reason);
  }
  down(x) {
    const s = this.s;
    this.held = true;
    if (this.state === 'idle') {
      this.aim = clamp(x ?? 0.48, 0.19, 0.78);
      this.set('charge');
      this.event('start');
    } else if (this.state === 'bite') {
      this.perfect = this.age <= 0.56;
      this.range = Math.max(this.range, 0.42);
      this.tension = this.perfect ? 0.31 : 0.43;
      this.slack = 0;
      this.run = false;
      this.set('fight');
      this.event('hook', this.perfect);
    } else if (this.state === 'wait') {
      if (s.mode === 0) this.fail('提早了，等浮漂明显下沉再提竿');
      else {
        this.attract += 0.26;
        this.event('twitch');
      }
    }
  }
  up() {
    this.held = false;
    if (this.state !== 'charge') return;
    if (this.age < 0.16) this.power = 0.64;
    this.range = 0.28 + this.power * 0.72;
    this.bonus =
      Math.abs(this.aim - this.shoal.x) < 0.084 && Math.abs(this.power - this.shoal.power) < 0.17;
    this.reach = rods[this.s.rods[this.s.mode]].reach;
    this.set('fly');
    this.event('throw');
  }
  land() {
    const s = this.s,
      pool = pools[s.site];
    this.fish = pick(
      pool,
      pool.map((f) => odds(f, { ...s, bait: s.baits[s.mode], power: this.power })),
    );
    this.kg = Math.max(
      0.005,
      Number((this.fish.weight * (0.45 + Math.random() * 0.93 + this.power * 0.27)).toFixed(3)),
    );
    this.wait =
      (2.2 + Math.random() * 2.8 + this.fish.rank * 0.34) /
      (1 + s.gear[4] * 0.07 + [0, 0.06, 0.19, 0.12, 0.04, -0.08][s.sky] + (this.power > 0.82 ? 0.14 : 0));
    if (this.bonus) {
      this.wait *= 0.68;
      this.event('bonus');
    }
    this.shoal = { x: 0.26 + Math.random() * 0.41, power: 0.45 + Math.random() * 0.49 };
    this.attract = 0;
    this.nibble = 0;
    this.set('wait');
    this.event('plop');
  }
  tick(dt) {
    const s = this.s;
    this.age += dt;
    if (this.state === 'charge')
      this.power = 0.5 - 0.5 * Math.cos(Math.min(1, this.age / 1.17) * Math.PI);
    if (this.state === 'fly' && this.age >= 0.58) this.land();
    if (this.state === 'wait') {
      if (s.mode) {
        if (this.held) {
          this.range -= dt * 0.069;
          this.attract += dt * (1.12 + this.power * 0.16);
        } else if (this.attract > 0) this.attract += dt * 0.12;
        if (this.range <= 0 || this.age > 25) return this.fail('拟饵已收回，试试远投后分段收线');
      } else {
        this.attract += dt;
        this.nibble =
          0.45 *
          Math.max(0, Math.cos((this.wait - this.attract) * 8 - 5)) ** 5 *
          (this.attract > this.wait * 0.39 ? 1 : 0);
      }
      if (this.attract >= this.wait) {
        this.window = (s.stats[0] < 3 ? 2.65 : 1.65 - this.fish.rank * 0.095) * (1 + s.gear[1] * 0.08);
        this.set('bite');
        this.event('bite');
      }
    } else if (this.state === 'bite' && this.age > this.window) this.fail('错过鱼口，出现叹号时再按一下');
    else if (this.state === 'fight') this.reel(dt);
  }
  reel(dt) {
    const s = this.s,
      f = this.fish,
      r = rods[s.rods[s.mode]],
      a = this.age;
    const force = clamp(Math.log2(1 + this.kg) * 0.084 + f.rank * 0.072, 0, 0.87);
    const running = a > 0.86 && Math.sin(a * (2.25 + f.style * 0.52) + f.seed) > 0.68 - force * 0.34;
    if (running && !this.run) this.event('run');
    this.run = running;
    const surge = running ? 0.25 + force * 0.12 : 0;
    const rise = ((0.37 + force * 0.26 + surge) * (1 - s.gear[0] * 0.05)) / Math.sqrt(r.power);
    this.tension = clamp(this.tension + dt * (this.held ? rise : surge * 0.57 - 0.58));
    if (this.tension >= 1) return this.fail('张力太高，断线了。接近橙区就松手');
    this.slack = this.tension < 0.035 ? this.slack + dt : 0;
    if (this.slack > 1.42) return this.fail('松线太久，鱼脱钩了');
    // Green zone exhausts a fish even as the angler yields to a run.
    const sweet = this.tension >= 0.24 && this.tension <= 0.72;
    const speed = (this.held ? 0.113 : 0) + (sweet ? 0.101 : 0);
    this.range -=
      dt *
      (((speed * (1 + s.gear[2] * 0.06) * Math.sqrt(r.power)) / (1 + force * 1.8)) *
        (this.perfect ? 1.13 : 1) -
        (running && !this.held ? 0.045 : 0) -
        (this.tension < 0.15 ? 0.032 : 0));
    this.range = clamp(this.range, 0, 1.25);
    if (this.range <= 0.015) this.catch();
  }
  catch() {
    const s = this.s,
      f = this.fish,
      prev = s.book[f.id],
      level = lvl(s.xp);
    const initialStars = stars(s);
    const xp = Math.round(
      (28 + (this.bonus ? 12 : 0) + f.rank * 17 + (prev ? 0 : 20) + (this.perfect ? 12 : 0)) *
        (1 + 0.05 * s.gear[3] + 0.01 * initialStars),
    );
    const coins = Math.round((24 + f.rank * 19 + Math.sqrt(this.kg) * 5) * (1 + 0.06 * s.gear[5]));
    const record = !prev || prev.best < this.kg;
    s.book[f.id] = { count: 1 + (prev?.count || 0), best: record ? this.kg : prev.best };
    s.money += coins;
    s.xp += xp;
    s.stats[0]++;
    s.stats[s.mode + 1]++;
    if (!prev) s.stats[3]++;
    if (f.rank >= 2) s.stats[4]++;
    if (this.perfect) s.stats[5]++;
    s.log.unshift({ id: f.id, kg: this.kg, site: s.site, mode: s.mode });
    s.log = s.log.slice(0, 12);
    const result = {
      f,
      star: stars(s) > initialStars,
      bonus: this.bonus,
      kg: this.kg,
      xp,
      coins,
      record,
      first: !prev,
      perfect: this.perfect,
      level: lvl(s.xp) > level,
    };
    this.reset();
    this.event('catch', result);
  }
}
