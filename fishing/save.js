import { fresh } from './engine.js';
import { rods, baits, gear } from './waters.js';
const key = 'yigan.save.v1';
export function validated(data) {
  const base = fresh(),
    ok = (v) => {
      if (!v) throw new Error('无法读取此存档');
    };
  const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max;
  const kg = (k) => typeof k === 'number' && k > 0 && k < 500;
  ok(data?.version === 1);
  for (const k in base) {
    ok(typeof data[k] === typeof base[k]);
    base[k] = data[k];
  }
  const s = base;
  ok(
    int(s.xp) &&
      int(s.money) &&
      int(s.site, 17) &&
      int(s.sky, 5) &&
      int(s.mode, 1) &&
      int(s.focus + 1, 256) &&
      s.hour >= 0 &&
      s.hour < 24,
  );
  for (const key of ['stats', 'claimed', 'gear'])
    ok(
      Array.isArray(s[key]) &&
        s[key].length === 6 &&
        s[key].every((i) => int(i, key === 'gear' ? 5 : 1e9)),
    );
  ok(Array.isArray(s.owned) && s.owned.length === 3);
  for (const [k, list] of [rods, baits, gear].entries()) {
    const a = s.owned[k],
      eq = k === 0 ? s.rods : s.baits;
    ok(Array.isArray(a) && a.length <= list.length && a.every((i) => int(i, list.length - 1)));
    if (k < 2)
      ok(Array.isArray(eq) && eq.length === 2 && eq.every((i, m) => a.includes(i) && list[i].mode === m));
    else ok(s.gear.every((v, i) => v === 0 || a.includes(i * 5 + v - 1)));
  }
  ok(
    s.book &&
      Object.keys(s.book).every(
        (id) => int(+id, 255) && String(+id) === id && int(s.book[id]?.count) && kg(s.book[id]?.best),
      ),
  );
  ok(
    Array.isArray(s.log) &&
      s.log.length <= 12 &&
      s.log.every((l) => int(l?.id, 255) && int(l.site, 17) && int(l.mode, 1) && kg(l.kg)),
  );
  return s;
}
export function load() {
  try {
    const raw = localStorage.getItem(key);
    return raw ? validated(JSON.parse(raw)) : fresh();
  } catch {
    return fresh();
  }
}
export function save(s) {
  try {
    localStorage.setItem(key, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
