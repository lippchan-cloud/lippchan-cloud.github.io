import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, Fishing, quest, stars } from '../fishing/engine.js';
import {
  fish,
  sites,
  pools,
  baits,
  rods,
  gear,
  odds,
  lvl,
  floorXP,
  pick,
  skies,
  phase,
} from '../fishing/waters.js';
import { validated } from '../fishing/save.js';

test('图鉴数量、鱼种分布及每款饵的匹配对象', () => {
  for (const [list, n] of [
    [sites, 18],
    [fish, 256],
    [rods, 50],
    [baits, 128],
    [gear, 30],
  ]) {
    assert.equal(list.length, n);
    assert.equal(new Set(list.map((i) => i.name)).size, n);
  }
  for (const m of [0, 1]) {
    assert.equal(rods.filter((i) => i.mode === m).length, 25);
    assert.equal(baits.filter((i) => i.mode === m).length, 64);
  }
  assert.equal(new Set(fish.map((f) => f.bait)).size, 128);
  assert.equal(new Set(pools.flat()).size, 256);
  for (const f of fish) {
    const s = {
      ...fresh(),
      site: f.home,
      mode: f.mode,
      sky: f.sky,
      hour: [6, 11, 18, 23][f.phase],
      power: 1,
      bait: f.bait,
    };
    const w = odds(f, s);
    assert.ok(w > 0);
    assert.ok(odds(f, { ...s, focus: f.id }) > w);
    assert.ok(odds(f, { ...s, bait: (f.bait + 1) % 128 }) < w);
    assert.ok(odds(f, { ...s, sky: (f.sky + 1) % skies.length }) < w);
    assert.ok(odds(f, { ...s, hour: (s.hour + 8) % 24 }) < w);
    const pool = pools[f.home],
      weights = pool.map((i) => odds(i, s));
    const target = weights.slice(0, pool.indexOf(f)).reduce((a, b) => a + b, 0) + w / 2;
    assert.equal(
      pick(pool, weights, () => target / weights.reduce((a, b) => a + b, 0)),
      f,
    );
  }
});
test('各鱼种在两种玩法下均能用初始装备遛上岸', () => {
  for (const mode of [0, 1])
    for (const f of fish) {
      const s = fresh();
      s.mode = mode;
      s.site = f.home;
      const g = new Fishing(s);
      g.down();
      g.tick(1.2);
      g.up();
      g.tick(0.6);
      g.fish = f;
      g.kg = f.weight * 1.65;
      g.wait = 6.4;
      if (mode) g.down();
      for (let i = 0; i < 500 && g.state === 'wait'; i++) g.tick(1 / 60);
      assert.equal(g.state, 'bite');
      g.up();
      g.tick(0.74);
      g.down();
      for (let n = 0; n < 1800 && g.state === 'fight'; n++) {
        if (g.tension > 0.61) g.up();
        if (g.tension < 0.34) g.down();
        g.tick(1 / 60);
      }
      assert.equal(s.book[f.id]?.count, 1, f.name);
      assert.equal(s.stats[0], 1);
      assert.ok(quest(s, 0).done);
      assert.deepEqual(validated(JSON.parse(JSON.stringify(s))), s);
    }
});
test('抢竿、错过、超张力、过度卸力均不入账', () => {
  for (const kind of ['early', 'miss', 'high', 'low']) {
    const s = fresh(),
      g = new Fishing(s);
    g.down();
    g.up();
    g.tick(0.6);
    if (kind === 'early') g.down();
    else {
      while (g.state === 'wait') g.tick(0.05);
      if (kind === 'miss') g.tick(3);
      else {
        g.down();
        if (kind === 'low') g.up();
        for (let i = 0; i < 230; i++) g.tick(1 / 60);
      }
    }
    assert.equal(g.state, 'idle');
    assert.deepEqual(s, fresh());
  }
});
test('升级阈值、时段边界、图鉴完成与导入校验', () => {
  for (let i = 1; i <= 50; i++) {
    assert.equal(lvl(floorXP(i)), i);
    assert.equal(lvl(floorXP(i + 1) - 1), i);
  }
  assert.deepEqual([0, 5, 9, 17, 20, 23.99].map(phase), [3, 0, 1, 2, 3, 3]);
  const s = fresh();
  for (const f of fish) s.book[f.id] = { best: 1, count: 1 };
  assert.equal(stars(s), 18);
  s.stats[3] = 256;
  s.claimed[3] = 51;
  assert.ok(quest(s, 3).done);
  s.claimed[3]++;
  assert.ok(quest(s, 3).complete && !quest(s, 3).done);
  for (const bad of [
    { site: 18 },
    { xp: -1 },
    { log: [{}] },
    { book: { x: 1 } },
    { rods: [25, 0] },
    { baits: [1, 64] },
    { gear: [1, 2] },
    { hour: NaN },
  ])
    assert.throws(() => validated({ ...fresh(), ...bad }));
});
