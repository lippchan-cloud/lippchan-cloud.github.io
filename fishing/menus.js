import {
  fish,
  baits,
  gear,
  rods,
  sites,
  pools,
  modes,
  lvl,
  floorXP,
  slots,
  colors,
  rarity,
  phase,
  phases,
  skies,
} from './waters.js';
import { quest, quests, stars } from './engine.js';
import { validated } from './save.js';
import { fx } from './sound.js';
const $ = (q) => document.querySelector(q),
  panel = $('#panel'),
  body = $('#body');
const fmt = (k) => (k >= 1 ? k.toFixed(2) + ' kg' : Math.round(k * 1000) + ' g');
import { art } from './illustration.js';
function portrait(f, cls = 'mini') {
  const i = art(f);
  return (
    '<div role="img" aria-label="' +
    f.name +
    '" class="' +
    cls +
    '"><i style="background-image:url(art/f' +
    Math.floor(i / 16) +
    '.webp);background-position:' +
    ((i % 4) * 100) / 3 +
    '% ' +
    ((Math.floor(i / 4) % 4) * 100) / 3 +
    '%;filter:hue-rotate(' +
    ((f.seed % 31) - 15) +
    'deg) saturate(' +
    (85 + (f.seed % 41)) +
    '%)"></i></div>'
  );
}
const tag = (k, label, cls = '') =>
  '<button class="' + cls + '" data-go="' + k + '">' + label + '</button>';
const tabs = (a, v, pre) =>
  '<div class="tabs">' + a.map((n, i) => tag(pre + i, n, i === v ? 'selected' : '')).join('') + '</div>';
const balance = (s) =>
  '<div class="line"><b>Lv. ' + lvl(s.xp) + '</b><b class="accent">钓币 ' + s.money + '</b></div>';
export function menus({ s, change, toast, game }) {
  let filter = 0,
    tab = 0,
    mode = s.mode,
    word = '',
    lastBook = 0,
    staged;
  function show(title, html, small = false, result = false) {
    panel.className = (small ? 'compact ' : '') + (result ? 'result' : '');
    $('header h2').textContent = title;
    body.innerHTML = html;
    body.scrollTop = 0;
    if (!panel.open) panel.showModal();
  }
  function close() {
    panel.close();
  }
  panel.querySelector('.close').onclick = close;
  let backdrop = false;
  panel.addEventListener('pointerdown', (e) => {
    backdrop = e.target === panel;
  });
  panel.addEventListener('click', (e) => {
    if (backdrop && e.target === panel) {
      const r = panel.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    }
  });
  function map() {
    show(
      '选择钓场 · 18 处水域',
      '<p>每处钓场发现 5 种鱼可获得一枚金星，永久增加 1% 经验。已获得 ' +
        stars(s) +
        ' / 18 枚。</p><div class="group">' +
        sites
          .map((a) => {
            const list = pools[a.id],
              known = list.filter((f) => s.book[f.id]).length;
            return tag(
              'site:' + a.id,
              '<img src="art/s' +
                a.id +
                '.webp" alt=""><span>' +
                (known >= 5 ? '★ ' : '') +
                a.name +
                (s.site === a.id ? ' · 当前' : '') +
                '</span><small>' +
                a.biome +
                ' · ' +
                known +
                '/' +
                list.length +
                ' 种</small>',
              'tile ' + (a.id === s.site ? 'active' : ''),
            );
          })
          .join('') +
        '</div>',
    );
  }
  function weather() {
    show(
      '天气与时段',
      '<h3>' +
        sites[s.site].name +
        ' · ' +
        skies[s.sky] +
        '</h3><p>天气影响诱鱼速度和出没的鱼种。微雨时鱼口更快。</p>' +
        tabs(skies, s.sky, 'sky:') +
        tag('auto', '随天气变化 · ' + (s.auto ? '开' : '关')) +
        '<p>选择天气后保持当前天气，也可以开启自动变化。</p>' +
        tabs(phases, phase(s.hour), 'hour:') +
        tag('slow', '时间流动 · ' + (s.slow ? '暂停' : '开启')) +
        '<p>游戏中一分钟相当于一个小时。切换时段会跳到对应的垂钓时间。</p>' +
        tag('close', '回到水边', 'primary wide'),
      true,
    );
  }
  function listBook() {
    const list = (filter === 0 ? pools[s.site] : fish).filter(
      (f) =>
        (filter !== 2 || s.book[f.id]) && (filter !== 3 || !s.book[f.id]) && f.name.includes(word.trim()),
    );
    $('#bookList').innerHTML =
      list
        .map((f) =>
          tag(
            'fish:' + f.id,
            portrait(f) +
              '<span style="color:' +
              colors[f.rank] +
              '">' +
              f.name +
              (s.focus === f.id ? ' · 追踪' : '') +
              '</span><small>' +
              (s.book[f.id] ? '最大 ' + fmt(s.book[f.id].best) : sites[f.home].name + ' · 未钓获') +
              '</small>',
            'tile ' + (s.book[f.id] ? 'active' : ''),
          ),
        )
        .join('') || '<p>这里没有匹配的鱼种。</p>';
  }
  function book() {
    show(
      '鱼类图鉴 · ' + Object.keys(s.book).length + ' / 256',
      tabs(['本钓场', '全部', '已钓获', '未钓获'], filter, 'filter:') +
        '<input type="search" id="search" aria-label="搜索鱼名" placeholder="搜索鱼名，点选鱼种查看偏好和追踪"><p>追踪会提高目标鱼咬钩的机会，搭配偏好饵和时段更有效。</p><div class="group" id="bookList"></div>',
    );
    $('#search').value = word;
    $('#search').oninput = (e) => {
      word = e.target.value;
      listBook();
    };
    listBook();
    body.scrollTop = lastBook;
  }
  function detail(f) {
    const record = s.book[f.id];
    show(
      f.name,
      portrait(f, 'plate') +
        '<div class="center"><b style="color:' +
        colors[f.rank] +
        '">' +
        rarity[f.rank] +
        ' · ' +
        ['短冲', '连冲', '急转'][f.style] +
        '</b>' +
        '<p>' +
        (record ? '已钓获 ' + record.count + ' 尾 · 最大 ' + fmt(record.best) : '未钓获') +
        '</p></div>' +
        '<div class="block">常驻水域　' +
        sites[f.home].name +
        '<br>活跃条件　' +
        phases[f.phase] +
        ' · ' +
        skies[f.sky] +
        '<br>偏好钓法　' +
        modes[f.mode] +
        ' · ' +
        baits[f.bait].name +
        '<br>典型体重　' +
        fmt(f.weight) +
        '</div><p>追踪会前往常驻水域，切换到偏好钓法，有对应钓饵时会自动装上。</p><div class="tabs">' +
        tag('back', '返回图鉴') +
        tag('focus:' + f.id, s.focus === f.id ? '取消追踪' : '前往并追踪', 'primary') +
        '</div>',
      true,
    );
  }
  function bag(scroll = 0) {
    const data = [rods, baits, gear][tab],
      list = data.filter((i) => tab === 2 || i.mode === mode),
      names = ['钓竿', '钓饵', '装备'];
    show(
      '渔具背包与商店',
      tabs(['钓竿 50', '钓饵 128', '装备 30'], tab, 'tab:') +
        (tab === 2 ? '' : tabs(modes, mode, 'mode:')) +
        balance(s) +
        '<p>' +
        [
          '竿力越大，遛鱼越省力。装备后自动切换钓法。',
          '购买后可反复使用。饵型和配色或味型会改变各鱼种的咬钩机会。',
          '每种装备同时生效一件，可直接购买高阶装备。',
        ][tab] +
        '</p>' +
        list
          .map((i) => {
            const on =
              tab === 2 ? s.gear[i.slot] === i.tier : (tab === 0 ? s.rods : s.baits)[mode] === i.id;
            const owned = s.owned[tab].includes(i.id),
              locked = lvl(s.xp) < i.level;
            const label = on
              ? '使用中'
              : owned
                ? '装备'
                : locked
                  ? 'Lv.' + i.level + ' 解锁'
                  : i.price + ' 钓币';
            const note =
              tab === 0
                ? i.length + ' m · 竿力 ' + Math.round(i.power * 100)
                : tab === 1
                  ? i.type +
                    ' · ' +
                    (i.mode ? '拟饵' : '天然饵') +
                    ' · ' +
                    fish.filter((f) => f.mode === i.mode && f.family === i.family).length +
                    ' 种偏好此饵型'
                  : slots[i.slot] + ' · ' + i.desc;
            return (
              '<div class="row ' +
              (on ? 'active' : '') +
              '">' +
              (tab === 2 ? '' : '<img src="art/i' + (tab === 0 ? 6 : 7 + mode) + '.webp" alt="">') +
              '<div><b>' +
              i.name +
              '</b><small>' +
              note +
              '</small></div><button ' +
              (on || locked || (!owned && s.money < i.price) ? 'disabled' : '') +
              ' data-go="equip:' +
              i.id +
              '" class="' +
              (on || owned ? '' : 'primary') +
              '">' +
              label +
              '</button></div>'
            );
          })
          .join('') +
        '<small>钓获和任务都可获得钓币。当前显示 ' +
        list.length +
        ' 件' +
        names[tab] +
        '。</small>',
    );
    body.scrollTop = scroll;
  }
  function tasks() {
    show(
      '垂钓任务',
      balance(s) +
        '<p>领取奖励后自动开始下一轮，累计进度保留。</p>' +
        quests
          .map((_, i) => {
            const q = quest(s, i);
            return (
              '<div class="row"><div><b>' +
              q.label +
              '　' +
              s.stats[i] +
              ' / ' +
              q.end +
              '</b><small>+' +
              q.xp +
              ' 经验　+' +
              q.coins +
              ' 钓币</small></div>' +
              (q.complete
                ? '<small>已完成</small>'
                : q.done
                  ? tag('claim:' + i, '领取', 'primary')
                  : '<small>进行中</small>') +
              '</div>'
            );
          })
          .join(''),
      true,
    );
  }
  function profile() {
    const l = lvl(s.xp);
    show(
      '垂钓足迹',
      balance(s) +
        '<p>总成长值 ' +
        s.xp +
        ' XP，距下一级还差 ' +
        (floorXP(l + 1) - s.xp) +
        ' XP</p>' +
        '<p>钓场金星 ' +
        stars(s) +
        ' / 18 · 永久经验加成 ' +
        stars(s) +
        '%</p><div class="group">' +
        ['总尾数', '图鉴', '最重']
          .map(
            (k, i) =>
              '<div class="block center"><small>' +
              k +
              '</small><b>' +
              [
                s.stats[0],
                s.stats[3] + '/256',
                fmt(Math.max(0, ...Object.values(s.book).map((v) => v.best))),
              ][i] +
              '</b></div>',
          )
          .join('') +
        '</div><p>最近的鱼获</p>' +
        (s.log
          .map(
            (l) =>
              '<div class="row">' +
              fish[l.id].name +
              '<small>' +
              sites[l.site].name +
              ' · ' +
              modes[l.mode] +
              '</small><b>' +
              fmt(l.kg) +
              '</b></div>',
          )
          .join('') || '<p>第一尾鱼正等着你。</p>') +
        tag('tasks', '查看任务', 'primary wide'),
      true,
    );
  }
  function guide() {
    show(
      '一竿山水 · 玩法',
      '<h3>抛竿</h3><p>按住水面拖动瞄准，松开抛出。也可以按右下角按钮或空格键。轻点能快速出竿，蓄满力更容易遇到珍稀鱼。瞄准青色鱼群圈，命中可加快咬钩并额外获得 12 点经验。</p>' +
        '<h3>台钓看漂</h3><p>浮漂轻动时先等一等。看到浮漂下沉、叹号出现，立刻按下提竿。</p>' +
        '<h3>路亚控饵</h3><p>抛出后按住收饵，松开停顿，短按抽动。咬钩时松开再按下刺鱼。</p>' +
        '<h3>收线遛鱼</h3><p>按住收线，松手卸力。让张力留在绿色区域，冲刺时及时松手。满格会断线，完全松线太久会脱钩。</p>' +
        '<h3>山海寻鱼</h3><p>点顶部天气切换时段，图鉴可以追踪目标。钓鱼和完成任务都能升级，在背包里购置新渔具。</p>' +
        tag('close', '去钓鱼', 'primary wide'),
      true,
    );
  }
  function zen(on) {
    $('#hud').classList.toggle('zen', on);
    $('#showHud').hidden = !on;
  }
  $('#showHud').onclick = () => zen(false);
  function settings() {
    show(
      '游戏设置',
      '<div class="tabs">' +
        tag('sound', '声音 · ' + (s.sound ? '开' : '关')) +
        tag('haptic', '振动 · ' + (s.haptic ? '开' : '关')) +
        '</div>' +
        ('vibrate' in navigator ? '' : '<p>当前浏览器不支持振动。</p>') +
        (document.fullscreenEnabled
          ? tag('screen', document.fullscreenElement ? '退出全屏' : '进入全屏', 'wide')
          : '') +
        '<div style="margin-top:10px">' +
        tag('zen', '沉浸垂钓', 'wide') +
        '</div><p>沉浸模式下直接按住水面操作，点右上角箭头恢复界面。</p><p>按空格键操作鱼竿，Esc 收回或关闭菜单。打开菜单时垂钓暂停。</p>' +
        '<h3>本机存档</h3><p>进度自动保存到当前浏览器。切换设备或试玩入口前，先导出存档。</p><div class="tabs">' +
        tag('export', '导出进度', 'primary') +
        tag('import', '导入存档') +
        '</div>' +
        tag('profile', '我的垂钓足迹', 'wide'),
      true,
    );
  }
  function caught({ f, kg, xp, coins, record, first, perfect, level, bonus, star }) {
    show(
      first ? '图鉴新发现' : record ? '刷新单尾纪录' : '成功上鱼',
      portrait(f, 'plate') +
        '<div class="center"><small style="color:' +
        colors[f.rank] +
        '">' +
        rarity[f.rank] +
        ' · ' +
        sites[s.site].name +
        (perfect ? ' · 精准提竿' : '') +
        (bonus ? ' · 命中鱼群' : '') +
        '</small><h2 class="big">' +
        f.name +
        '　' +
        fmt(kg) +
        '</h2>' +
        '<div class="record"><b>+' +
        xp +
        ' XP</b><b>+' +
        coins +
        ' 钓币</b></div><p>' +
        (star ? '★ 新钓场金星　' : '') +
        (level ? '升级至 Lv. ' + lvl(s.xp) + '　' : '') +
        '图鉴 ' +
        s.stats[3] +
        ' / 256 · 共钓获 ' +
        s.stats[0] +
        ' 尾</p></div>' +
        tag('close', '继续垂钓', 'wide primary') +
        '<div class="tabs" style="margin:12px 0 0">' +
        tag('fish:' + f.id, '查看图鉴') +
        tag('tasks', '任务奖励') +
        '</div>',
      true,
      true,
    );
  }
  function open(name) {
    if (['rod', 'bag', 'bait'].includes(name)) {
      tab = name === 'bait' ? 1 : 0;
      mode = s.mode;
      bag();
      return;
    }
    if (name === 'book') {
      filter = 0;
      word = '';
      lastBook = 0;
    }
    ({ map, book, weather, guide, settings, tasks, profile })[name]?.();
  }
  $('#restore').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      if (file.size > 150000) throw Error();
      staged = validated(JSON.parse(await file.text()));
      show(
        '确认导入',
        '<p>存档等级 Lv. ' +
          lvl(staged.xp) +
          '，共钓获 ' +
          staged.stats[0] +
          ' 尾。导入将替换当前进度。</p><div class="tabs">' +
          tag('settings', '取消') +
          tag('restore', '确认替换', 'primary') +
          '</div>',
        true,
      );
    } catch {
      show(
        '存档不可用',
        '<p>请选择由游戏设置导出的完整 JSON 文件。</p>' + tag('settings', '返回设置'),
        true,
      );
    }
  };
  body.onclick = async (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const [cmd, v] = b.dataset.go.split(':'),
      i = +v;
    fx('click');
    switch (cmd) {
      case 'close':
        return close();
      case 'site':
        s.site = i;
        if (s.focus >= 0 && !pools[i].includes(fish[s.focus])) s.focus = -1;
        change();
        close();
        return toast('抵达' + sites[i].name);
      case 'sky':
        s.sky = i;
        s.auto = false;
        change();
        return weather();
      case 'hour':
        s.hour = [6, 12, 18, 22][i];
        change();
        return weather();
      case 'auto':
      case 'slow':
        s[cmd] = !s[cmd];
        change();
        return weather();
      case 'sound':
      case 'haptic':
        s[cmd] = !s[cmd];
        change();
        return settings();
      case 'zen':
        zen(true);
        return close();
      case 'screen':
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen();
        } catch {}
        return settings();
      case 'export': {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
        a.download = '一竿山水-Lv' + lvl(s.xp) + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        return;
      }
      case 'import':
        return $('#restore').click();
      case 'restore':
        Object.assign(s, staged);
        game.reset();
        change();
        close();
        return toast('已载入存档');
      case 'filter':
        filter = i;
        lastBook = 0;
        return book();
      case 'fish':
        lastBook = body.scrollTop;
        return detail(fish[i]);
      case 'back':
        return book();
      case 'focus': {
        if (s.focus === i) s.focus = -1;
        else {
          const f = fish[i];
          s.site = f.home;
          s.focus = i;
          s.mode = f.mode;
          if (s.owned[1].includes(f.bait)) s.baits[s.mode] = f.bait;
        }
        change();
        return close();
      }
      case 'tab':
        tab = i;
        return bag();
      case 'mode':
        mode = i;
        return bag();
      case 'equip': {
        const item = [rods, baits, gear][tab][i];
        if (!s.owned[tab].includes(i)) {
          if (item.price > s.money || item.level > lvl(s.xp)) return;
          s.money -= item.price;
          s.owned[tab].push(i);
        }
        if (tab === 2) s.gear[item.slot] = item.tier;
        else {
          s.mode = item.mode;
          (tab === 0 ? s.rods : s.baits)[s.mode] = i;
        }
        change();
        return bag(body.scrollTop);
      }
      case 'claim': {
        const q = quest(s, i);
        if (!q.done) return;
        s.claimed[i]++;
        s.xp += q.xp;
        s.money += q.coins;
        change();
        return tasks();
      }
      default:
        open(cmd);
    }
  };
  return { open, caught };
}
