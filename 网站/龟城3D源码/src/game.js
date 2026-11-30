import * as THREE from 'three';
import { loadPeople, spawn, spawnItem, PLAYER_VARIANT } from './people.js';

// 玩法：铜钱、买东西、换衣服、拿兵器、推人 / 砍人
// ---------------------------------------------------------------
// · 西关街东口的兵器铺、成衣铺、甲胄铺（westStreet.js 的 SPECIAL）：店里摆兵器架、盾牌、穿着衣服的木头人；
//   走进店按 E（手柄 □/X）和掌柜买东西。兵器、盾牌是 KayKit「Adventurers」的免费模型（CC0），
//   衣服、盔甲是人物素材换颜色（people.js），铁甲的头盔是工匠安全帽涂成铁色。
// · 钱包从 2000 文开始；买过的东西随时在「行囊」（I 键 / 手柄 Options）里换着穿、换着拿。存在浏览器里，下次还在。
// · F 键 / 手柄 ○/B / 锁着鼠标时左键：空手 = 推人（推倒，过一会儿爬起来骂你两句）；
//   拿着兵器 = 挥砍（砍倒，不流血，爬起来就跑；周围的人都吓跑）。
// 价格、店里的摆设都是游戏设定，不是史料。
// ---------------------------------------------------------------

const C = { blk: '#262420' };
export const CATALOG = {
  兵器铺: [
    { id: 'sword_1handed', name: '单手剑', price: 300, slot: 'weapon', icon: '🗡️' },
    { id: 'sword_2handed', name: '双手大剑', price: 800, slot: 'weapon', icon: '⚔️' },
    { id: 'axe_1handed', name: '手斧', price: 250, slot: 'weapon', icon: '🪓' },
    { id: 'axe_2handed', name: '开山大斧', price: 700, slot: 'weapon', icon: '🪓' },
    { id: 'dagger', name: '匕首', price: 120, slot: 'weapon', icon: '🔪' },
    { id: 'staff', name: '长棍', price: 150, slot: 'weapon', icon: '🦯' },
    { id: 'crossbow_1handed', name: '手弩', price: 600, slot: 'weapon', icon: '🏹' },
  ],
  甲胄铺: [
    { id: 'shield_round', name: '圆盾', price: 200, slot: 'shield', icon: '🛡️' },
    { id: 'shield_square', name: '方盾', price: 260, slot: 'shield', icon: '🛡️' },
    { id: 'shield_badge', name: '纹章盾', price: 350, slot: 'shield', icon: '🛡️' },
    { id: 'shield_spikes', name: '狼牙盾', price: 420, slot: 'shield', icon: '🛡️' },
    { id: 'armor_leather', name: '皮甲', price: 400, slot: 'outfit', icon: '🦺', v: ['Worker_Male', 'M', { Shirt: '#3a3530', Vest: '#6b4a2b', Pants: '#2a2622' }, ['Hat']], cap: true },
    { id: 'armor_iron', name: '铁甲（带头盔）', price: 900, slot: 'outfit', icon: '⛑️', v: ['Worker_Male', 'M', { Shirt: '#4a4d52', Vest: '#7d8288', Pants: '#2a2a2a', Hat: '#8a8f96' }], cap: false },
  ],
  成衣铺: [
    { id: 'robe_blue', name: '蓝布长袍（身上这件）', price: 0, slot: 'outfit', icon: '👘', v: PLAYER_VARIANT, cap: true },
    { id: 'short', name: '青布短褂', price: 80, slot: 'outfit', icon: '👕', v: ['Casual_Male', 'M', { Shirt: '#2f4664', Pants: C.blk, Belt: C.blk }], cap: true },
    { id: 'red_jacket', name: '红布短袄', price: 120, slot: 'outfit', icon: '🧥', v: ['Casual2_Male', 'M', { Shirt: '#9b2e2a', Pants: C.blk, Belt: C.blk }], cap: true },
    { id: 'gray_robe', name: '灰布长衫', price: 150, slot: 'outfit', icon: '👘', v: ['Kimono_Male', 'M', { Clothes: '#5d6166', Band: C.blk }], cap: true },
    { id: 'scholar', name: '书生白衫', price: 180, slot: 'outfit', icon: '📜', v: ['Kimono_Male', 'M', { Clothes: '#e8e2d2', Band: '#3f5f86' }], cap: true },
    { id: 'magua', name: '黑马褂', price: 350, slot: 'outfit', icon: '🧥', v: ['OldClassy_Male', 'M', { Shirt: C.blk, Detail: C.blk, Pants: '#3f3a33', Belt: '#a08a68', Hair: '#1b1714' }, ['Hat']], cap: true },
    { id: 'green_silk', name: '绿绸长袍', price: 450, slot: 'outfit', icon: '🥻', v: ['Doctor_Male_Young', 'M', { Main: '#3f6b4a', Black: '#d8c9a2', Brown: C.blk }], cap: true },
    { id: 'merchant', name: '富商绸袍', price: 600, slot: 'outfit', icon: '💰', v: ['Doctor_Male_Young', 'M', { Main: '#7a2a2a', Black: '#b8902f', Brown: C.blk }], cap: true },
    { id: 'lady_blue', name: '蓝花袄（女装）', price: 260, slot: 'outfit', icon: '👚', v: ['Kimono_Female', 'F', { Clothes: '#5b7fa8', Band: '#2f4664' }], cap: false },
    { id: 'lady_red', name: '大红袄（女装）', price: 300, slot: 'outfit', icon: '👚', v: ['Kimono_Female', 'F', { Clothes: '#a8322a', Band: C.blk }], cap: false },
  ],
};
// —— 吃的、喝的、布匹、鞋、杂货、木料、家具（slot：item 计件 / shoes 鞋 / furn 家具）——
// food：吃了加多少「饱」；now：在店里当场吃掉；speed：鞋走路快几成。价钱都是游戏设定。
const I = (id, name, price, icon, x = {}) => ({ id, name, price, icon, slot: 'item', ...x });
Object.assign(CATALOG, {
  米粮铺: [I('xiaomi', '小米一斗', 60, '🌾'), I('youmian', '莜面一斗', 50, '🌾'), I('huangmi', '黄米一斗', 70, '🌾')],
  杂货铺: [I('xiang', '香烛一份', 20, '🕯️'), I('bimo', '笔墨纸砚一套', 120, '🖌️'), I('chai', '柴火一捆', 15, '🪵'), I('dengyou', '灯油一瓶', 30, '🪔')],
  茶食铺: [I('dianxin', '点心一匣', 60, '🎁', { food: 25 }), I('yuebing', '月饼', 8, '🥮', { food: 12 }), I('mahua', '麻花', 4, '🥨', { food: 6 })],
  食肆: [I('wowo', '莜面窝窝（当场吃）', 6, '🍜', { food: 35, now: true }), I('zasui', '羊杂碎汤（当场吃）', 10, '🍲', { food: 45, now: true }), I('baozi', '包子一笼（带走）', 8, '🥟', { food: 30 })],
  茶馆: [I('cha', '一壶茶（当场喝）', 5, '🍵', { food: 8, drink: true, now: true }), I('chaye', '一包茶叶（带走）', 40, '🍃')],
  酒铺: [I('shaojiu', '一壶烧酒', 20, '🍶', { food: 5, drink: true, jiu: true }), I('huangjiu', '一坛黄酒', 60, '🏺', { food: 8, drink: true, jiu: true })],
  布铺: [I('qingbu', '青布一匹', 180, '🧵'), I('lanbu', '蓝布一匹', 200, '🧵'), I('baibu', '白布一匹', 150, '🧵'), I('hongchou', '红绸一匹', 500, '🎀')],
  鞋铺: [
    { id: 'caoxie', name: '草鞋', price: 10, slot: 'shoes', icon: '🩴', speed: 1.0 },
    { id: 'buxie', name: '千层底布鞋（走得快一成）', price: 60, slot: 'shoes', icon: '👞', speed: 1.1 },
    { id: 'xiuhua', name: '绣花鞋（走得快一成）', price: 90, slot: 'shoes', icon: '🥿', speed: 1.1 },
    { id: 'pixue', name: '牛皮靴（走得快两成）', price: 260, slot: 'shoes', icon: '👢', speed: 1.2 },
  ],
  药铺: [I('huangqi', '黄芪一包', 40, '🌿'), I('dieda', '跌打药', 60, '💊')],
  染坊: [I('lanbu2', '靛蓝染布一匹', 220, '🧵'), I('heibu', '青黑染布一匹', 230, '🧵')],
  醋坊: [I('cu', '老陈醋一瓶', 15, '🫙')], 油坊: [I('huma', '胡麻油一斤', 30, '🫗')], 豆腐坊: [I('doufu', '豆腐一块', 3, '⬜', { food: 10 })], 磨坊: [I('mian', '白面一斗', 80, '🌾')],
  木料场: [I('chuanzi', '椽子一捆', 150, '🪵'), I('lintiao', '檩条一根', 200, '🪵')],   // 后面接着「定做家具」（见下）
  客店: [I('zhusu', '吃住一宿（当场）', 40, '🛏️', { food: 100, now: true, sleep: true })],
  车马大店: [I('zhusu2', '大通铺一宿（当场）', 15, '🛏️', { food: 100, now: true, sleep: true })],
  定做家具: [
    { id: 'f_table', name: '八仙桌、太师椅', price: 600, slot: 'furn', icon: '🪑', furn: 'table' },
    { id: 'f_tiaoan', name: '条案', price: 400, slot: 'furn', icon: '🪵', furn: 'tiaoan' },
    { id: 'f_bed', name: '架子床', price: 1200, slot: 'furn', icon: '🛏️', furn: 'bed' },
    { id: 'f_chest', name: '衣箱', price: 300, slot: 'furn', icon: '🧳', furn: 'chest' },
    { id: 'f_bench', name: '方桌、长凳', price: 350, slot: 'furn', icon: '🪑', furn: 'bench' },
  ],
});
// 车、牲口（城外关厢：大车店里买车租车，牲口集买马租驴）。gear：cart 车 / animal 牲口；rent：租一趟，拉完就还
const G = (id, name, price, icon, x) => ({ id, name, price, icon, slot: 'gear', ...x });
CATALOG.牲口集 = [
  G('donkey', '买一头毛驴', 1500, '🫏', { gear: 'animal', a: 'Donkey', h: 1.45 }),
  G('mule', '买一头骡子', 3000, '🐴', { gear: 'animal', a: 'Horse', h: 1.65 }),
  G('horse', '买一匹马', 5000, '🐎', { gear: 'animal', a: 'Horse', h: 1.85 }),
  G('r_donkey', '租毛驴（拉一趟）', 60, '🫏', { gear: 'animal', a: 'Donkey', h: 1.45, rent: true }),
  G('r_mule', '租骡子（拉一趟）', 100, '🐴', { gear: 'animal', a: 'Horse', h: 1.65, rent: true }),
];
CATALOG.车马行 = [
  G('cart', '买一辆大车', 2000, '🛒', { gear: 'cart' }),
  G('r_cart', '租大车（拉一趟）', 80, '🛒', { gear: 'cart', rent: true }),
  I('zhusu3', '大通铺一宿（当场）', 15, '🛏️', { food: 100, now: true, sleep: true }),
];
// 木料场里的木工坊：定做家具（付了钱，木匠做一阵，做好了送到你家）
CATALOG.木料场.push(...CATALOG.定做家具.map(x => ({ ...x, name: '定做 ' + x.name })));
const MAKE_SECONDS = 40;
export const FNAME = { table: '八仙桌、太师椅', tiaoan: '条案', bed: '架子床', chest: '衣箱', bench: '方桌、长凳' };   // 做一件家具要多久（游戏里的秒）
// 别名：同一类铺子的不同叫法
const ALIAS = { 铁器铺: '兵器铺', 车马店: '车马大店', 饭馆: '食肆', 布庄: '布铺' };
// 院子的价钱（游戏设定）
export const HOUSE_PRICE = { nongjia: 3000, yaoyuan: 3500, sanhe: 5000, yijin: 8000, pumian: 9000, liangjin: 15000, muchang: 6000, chedian: 20000, dazhai: 40000, yangji: 12000 };
const ALL = Object.values(CATALOG).flat(), byId = id => ALL.find(x => x.id === id);

export function createGame({ player, walk, npcs, westStreet, isGame = () => true }) {
  // ===== 存档 =====
  const S = { money: 2000, owned: ['robe_blue'], outfit: 'robe_blue', weapon: null, shield: null, shoes: null, items: {}, food: 80, home: null, furn: [], q: {} };
  try { Object.assign(S, JSON.parse(localStorage.getItem('hunyuan-game') || '{}')); } catch (e) {}
  S.items ||= {}; S.furn ||= []; S.q ||= {}; S.orders ||= []; S.ready ||= []; S.cargo ||= []; if (S.food == null) S.food = 80;
  const listeners = [];
  const save = () => { try { localStorage.setItem('hunyuan-game', JSON.stringify(S)); } catch (e) {} };
  const wear = () => {
    const o = byId(S.outfit) || byId('robe_blue'); player.setOutfit(o.v, o.cap);
    player.equip('weapon', S.weapon); player.equip('shield', S.shield);
  };
  wear();

  // ===== 界面 =====
  const css = document.createElement('style');
  css.textContent = `
  #wallet{display:none;align-self:center;padding:6px 12px;font-size:14px;color:#3a2a1a;background:rgba(246,238,220,.94);border:1px solid #8b6b3d;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.3);white-space:nowrap}
  body.game #wallet{display:block}
  #shopPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,92vw);max-height:80vh;display:none;flex-direction:column;padding:14px 16px;z-index:20}
  #shopPanel.open{display:flex}
  #shopPanel h2{margin:0 0 4px;font-size:20px;color:#7a2216}
  #shopPanel .sub{font-size:13px;color:#7a5a32;margin-bottom:8px}
  #shopList{overflow:auto;flex:1}
  .srow{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:5px;border:2px solid transparent;cursor:pointer}
  .srow.sel{border-color:#9b2a1c;background:#f3e3c3}
  .srow .ic{font-size:22px;width:30px;text-align:center}
  .srow .nm{flex:1;font-size:15px}
  .srow .pr{font-size:13px;color:#7a5a32;width:70px;text-align:right}
  .srow button{width:auto;margin:0;padding:4px 12px;font-size:13px}
  .srow button:disabled{opacity:.45;cursor:default}
  #shopPanel .padtip{margin-top:8px;padding:7px 10px;border-radius:5px;background:#3a2a1a;color:#fff4d6;font-size:14px;text-align:center}
  #shopPanel .padtip b{display:inline-block;min-width:18px;padding:0 4px;border-radius:9px;background:#fff4d6;color:#3a2a1a}
  body:not(.pad) #shopPanel .padtip{display:none}
  #shopPanel .foot{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:#7a6a55}
  #shopPanel .foot button{width:auto;margin:0}
  #toast{position:fixed;left:50%;top:22%;transform:translateX(-50%);background:rgba(30,22,16,.85);color:#fff4d6;padding:8px 18px;border-radius:6px;font-size:15px;border:1px solid #d4a85a;display:none;z-index:21;pointer-events:none}`;
  document.head.appendChild(css);
  const wallet = document.createElement('div'); wallet.id = 'wallet'; (document.getElementById('topL') || document.body).appendChild(wallet);
  const panel = document.createElement('div'); panel.id = 'shopPanel'; panel.className = 'panel';
  panel.innerHTML = `<h2 id="shopTitle"></h2><div class="sub" id="shopSub"></div><div id="shopList"></div>
    <div class="padtip">🎮 十字键 / 左摇杆 ↑↓ 选　·　<b>×</b> / <b>A</b> 买、穿上、拿上　·　<b>○</b> / <b>B</b> 关掉</div>
    <div class="foot"><span>鼠标直接点 · 键盘 ↑↓ 选、回车确定、Esc 关</span><button id="shopClose">关掉</button></div>`;
  document.body.appendChild(panel);
  const toastEl = document.createElement('div'); toastEl.id = 'toast'; document.body.appendChild(toastEl);
  let toastT = 0;
  const toast = (t, s = 1.8) => { toastEl.textContent = t; toastEl.style.display = 'block'; toastT = s; };
  const fmt = n => n.toLocaleString('zh-CN');
  const hud = () => { const w = byId(S.weapon), sh = byId(S.shield); wallet.textContent = `💰 ${fmt(S.money)} 文 · 🍚 饱 ${Math.round(S.food)}${w ? ' · 手里：' + w.name : ''}${sh ? ' · ' + sh.name : ''}${S.ready.length ? ` · 📦 木工坊有 ${S.ready.length} 件家具待拉` : ''}${S.cargo.length ? ' · 🛒 车上拉着家具' : ''}`; };
  hud();

  let open = null, sel = 0, rows = [];
  // 当铺收：身上没在用的东西，半价
  const sellables = () => [
    ...Object.entries(S.items).filter(([, n]) => n > 0).map(([id]) => byId(id)).filter(Boolean),
    ...ALL.filter(x => S.owned.includes(x.id) && x.price > 0 && S[x.slot] !== x.id && x.slot !== 'furn'),
  ];
  function render() {
    const K = open.kind, bag = K === '行囊', pawn = K === '当铺';
    const loadRow = K === '木料场' && S.ready.length ? [{ id: '_load', name: `装车拉回家：${S.ready.map(f => FNAME[f]).join('、')}`, icon: '📦', slot: 'action', price: 0 }] : [];
    const list = loadRow.length ? [...loadRow, ...(CATALOG[K] || [])] : bag ? [...ALL.filter(x => S.owned.includes(x.id) && x.slot !== 'furn'), ...Object.keys(S.items).filter(id => S.items[id] > 0).map(byId).filter(Boolean)] : pawn ? sellables() : CATALOG[K] || [];
    document.getElementById('shopTitle').textContent = K === '木料场' ? '木料场 · 木工坊（买木料、定做家具）' : K;
    document.getElementById('shopSub').textContent = `身上有 ${fmt(S.money)} 文 · 饱 ${Math.round(S.food)}` + (bag ? ' · 买过的东西在这里换、吃' : pawn ? ' · 当铺按半价收' : ' · 衣裳鞋子兵器买了就穿上 / 拿上');
    const box = document.getElementById('shopList'); box.innerHTML = ''; rows = [];
    list.forEach((it, i) => {
      const item = it.slot === 'item', n = S.items[it.id] || 0, owned = item ? n > 0 : it.slot === 'furn' ? S.furn.includes(it.furn) : S.owned.includes(it.id), on = S[it.slot] === it.id;
      const r = document.createElement('div'); r.className = 'srow' + (i === sel ? ' sel' : '');
      let label, dis = false, pr;
      if (it.slot === 'action') { label = '装车'; pr = S.cart && S.animal ? '有车有牲口' : '缺车或牲口'; }
      else if (it.slot === 'gear') { const has = it.gear === 'cart' ? S.cart : S.animal; const mine = has && has.id === it.id; label = mine ? (it.rent ? '租着呢' : '有了') : has ? '—' : it.rent ? '租' : '买'; dis = !!has || S.money < it.price; pr = has && !mine ? `已有${has.name.replace(/^(买|租)一?(头|匹|辆)?/, '')}` : fmt(it.price) + ' 文'; }
      else if (pawn) { label = '当'; pr = fmt(Math.floor(it.price / 2)) + ' 文'; }
      else if (bag && item) { label = it.food ? (it.drink ? '喝' : '吃') : '—'; dis = !it.food; pr = `有 ${n}`; }
      else if (item) { label = '买'; dis = S.money < it.price; pr = fmt(it.price) + ' 文' + (n ? ` · 有 ${n}` : ''); }
      else if (it.slot === 'furn') { const ord = S.orders.find(o => o.furn === it.furn), wait = S.ready.includes(it.furn) || S.cargo.includes(it.furn); label = owned ? '家里有了' : ord ? `在做（${Math.ceil(ord.t)} 秒）` : wait ? '做好了待拉' : '定做'; dis = owned || !!ord || wait || S.money < it.price || !S.home; pr = owned || ord || wait ? '—' : fmt(it.price) + ' 文'; }
      else if (!owned) { label = '买'; dis = S.money < it.price; pr = it.price ? fmt(it.price) + ' 文' : '—'; }
      else { label = on ? (it.slot === 'outfit' ? '穿着呢' : it.slot === 'shoes' ? '脱下' : '放下') : it.slot === 'outfit' || it.slot === 'shoes' ? '穿上' : '拿上'; pr = '已有'; if (on && it.slot === 'outfit') dis = true; }
      r.innerHTML = `<span class="ic">${it.icon}</span><span class="nm">${it.name}</span><span class="pr">${pr}</span><button ${dis ? 'disabled' : ''}>${label}</button>`;
      r.onclick = () => { sel = i; act(it); }; r.onmouseenter = () => { sel = i; mark(); };
      box.appendChild(r); rows.push({ it, r, dis });
    });
    if (!list.length) box.innerHTML = `<div style="padding:10px;color:#7a6a55">${pawn ? '身上没有能当的东西。' : bag ? '行囊是空的。' : '这家今天没货。'}</div>`;
    if (sel >= rows.length) sel = Math.max(0, rows.length - 1); mark();
  }
  function eat(it) {
    S.food = Math.min(100, S.food + (it.food || 0));
    if (it.sleep) toast('美美睡了一觉，吃饱喝足！');
    else if (it.jiu) { toast(`${it.name}下肚，有点上头……`); tipsy = 6; }
    else toast(`${it.drink ? '喝' : '吃'}了${it.name.replace(/（.*）/, '')}，饱 ${Math.round(S.food)}`);
  }
  const mark = () => rows.forEach((x, i) => { x.r.classList.toggle('sel', i === sel); if (i === sel) x.r.scrollIntoView({ block: 'nearest' }); });
  function act(it) {
    const K = open && open.kind;
    if (it.slot === 'action') {   // 木工坊：把做好的家具装上车
      if (!S.cart || !S.animal) { toast(!S.cart && !S.animal ? '得有车、有牲口才能拉：去城外关厢的大车店买车租车，牲口集买马租驴' : !S.cart ? '还缺一辆车：去城外关厢的大车店买或租' : '还缺牲口拉车：去城外的牲口集买或租', 4); return; }
      if (S.cargo.length) { toast('车上还有没卸的货，先拉回家卸了'); return; }
      S.cargo = S.ready; S.ready = []; save(); hud(); close(); toast('家具装上车了！赶着车回家，到家门口按 E 卸车', 4); listeners.forEach(f => f('cargo')); return;
    }
    if (it.slot === 'gear') {
      const k = it.gear; if (S[k]) return;
      if (S.money < it.price) { toast('钱不够啦'); return; }
      S.money -= it.price; S[k] = { id: it.id, name: it.name, rent: !!it.rent, a: it.a, h: it.h };
      toast(it.rent ? `租了${it.name.replace(/（.*）/, '').replace('租', '')}，拉完一趟就还` : `${it.name.replace('买', '买了')}！`, 3);
      save(); hud(); render(); listeners.forEach(f => f('gear')); return;
    }
    if (K === '当铺') {   // 当掉：东西没了，拿半价
      const p = Math.floor(it.price / 2);
      if (it.slot === 'item') { S.items[it.id]--; } else { S.owned = S.owned.filter(x => x !== it.id); }
      S.money += p; toast(`当了${it.name}，得 ${fmt(p)} 文`);
    } else if (it.slot === 'item') {
      if (K === '行囊') { if (!it.food || !S.items[it.id]) return; S.items[it.id]--; eat(it); }
      else {
        if (S.money < it.price) { toast('钱不够啦'); return; }
        S.money -= it.price;
        if (it.now) eat(it); else { S.items[it.id] = (S.items[it.id] || 0) + 1; toast(`买了${it.name}（有 ${S.items[it.id]}）`); }
        if (open && open.vendor) npcs.greet(open.vendor);
      }
    } else if (it.slot === 'furn') {
      if (!S.home) { toast('先买个院子，做好的家具才有地方送'); return; }
      if (S.furn.includes(it.furn) || S.orders.some(o => o.furn === it.furn) || S.ready.includes(it.furn) || S.cargo.includes(it.furn)) return;
      if (S.money < it.price) { toast('钱不够啦'); return; }
      S.money -= it.price; S.orders.push({ furn: it.furn, name: it.name.replace('定做 ', ''), t: MAKE_SECONDS });
      toast(`木匠接了活：${it.name.replace('定做 ', '')}，做好了给你送家去（约 ${MAKE_SECONDS} 秒）`, 3);
    } else {
      const owned = S.owned.includes(it.id);
      if (!owned) {
        if (S.money < it.price) { toast('钱不够啦'); return; }
        S.money -= it.price; S.owned.push(it.id); toast(`买下了${it.name}！`);
        if (open && open.vendor) npcs.greet(open.vendor);
        S[it.slot] = it.id;
      } else if (S[it.slot] === it.id) { if (it.slot === 'outfit') return; S[it.slot] = null; }
      else S[it.slot] = it.id;
    }
    save(); wear(); hud(); render(); listeners.forEach(f => f('money'));
  }
  let tipsy = 0, hungerWarn = 0;
  function openPanel(kind, vendor = null) { open = { kind, vendor, at: performance.now() }; sel = 0; panel.classList.add('open'); walk.setPaused(true); render(); }
  function close() { if (!open) return; open = null; panel.classList.remove('open'); walk.setPaused(false); }
  document.getElementById('shopClose').onclick = close;
  addEventListener('keydown', e => {
    if (!open || performance.now() - open.at < 250) return; const k = e.key;   // 刚用 E 打开的那一下不算关
    if (k === 'Escape' || k === 'e' || k === 'E' || k === 'i' || k === 'I') { close(); e.preventDefault(); }
    else if (k === 'ArrowDown') { sel = Math.min(rows.length - 1, sel + 1); mark(); e.preventDefault(); }
    else if (k === 'ArrowUp') { sel = Math.max(0, sel - 1); mark(); e.preventDefault(); }
    else if (k === 'Enter' || k === ' ') { if (rows[sel]) act(rows[sel].it); e.preventDefault(); }
  });

  // ===== 店里的摆设 =====
  const specials = westStreet ? westStreet.shops.filter(s => s.special) : [];
  const shopAt = pos => specials.find(s => pos.x > s.rect[0] + 0.6 && pos.x < s.rect[2] - 0.6 && pos.z > s.rect[1] + 1 && pos.z < s.rect[3] - 1) || null;
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const wood = mat('#5e4733'), dark = mat('#3b2f25');
  const B = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  loadPeople().then(L => {
    for (const s of specials) {
      const g = new THREE.Group(); g.name = s.kind + '摆设'; s.group.add(g);
      const { hx, hz } = s, y0 = s.base, back = -hz + 0.3;
      g.add(B(3.2, 1.0, 0.7, dark, 0, y0 + 0.5, -hz + 2.0)); g.add(B(3.4, 0.06, 0.8, wood, 0, y0 + 1.03, -hz + 2.0));   // 柜台
      const put = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { if (!o) return; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
      const dummy = (v, x, z, ry = 0, shield) => {   // 木头人：穿着衣服的人物，静止不动
        const p = spawn(L, v, Math.floor(Math.abs(x * 7))); p.play('Idle', 0); p.mixer.update(0.4);
        g.add(B(0.7, 0.12, 0.7, wood, x, y0 + 0.06, z)); p.object.position.set(x, y0 + 0.12, z); p.object.rotation.y = ry; g.add(p.object);
        if (shield) { let b = null; p.object.traverse(o => { if (o.isBone && o.name === 'FistL') b = o; }); p.object.updateMatrixWorld(true); const ws = new THREE.Vector3(); b.getWorldScale(ws); const it = spawnItem(L, shield, 0.5 / ws.x); b.add(it); }
      };
      if (s.kind === '兵器铺') {
        // 后墙兵器架：两根立柱、两道横木，兵器刃朝上一字排开
        for (const x of [-hx + 0.6, hx - 0.6]) g.add(B(0.12, 2.4, 0.12, wood, x, y0 + 1.2, back + 0.1));
        for (const yy of [0.6, 2.1]) g.add(B(hx * 2 - 1.1, 0.1, 0.14, wood, 0, y0 + yy, back + 0.1));
        const W = ['sword_2handed', 'sword_1handed', 'axe_2handed', 'staff', 'axe_1handed', 'sword_1handed', 'dagger', 'sword_2handed', 'axe_1handed'];
        W.forEach((n, i) => put(spawnItem(L, n, 0.55), -hx + 1.2 + i * (hx * 2 - 2.4) / (W.length - 1), y0 + 0.75, back + 0.22));
        for (const sx of [-1, 1]) {   // 两边插兵器的木桶
          const x = sx * (hx - 0.9); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.32, 0.8, 12), wood).translateX(x).translateY(y0 + 0.4).translateZ(-0.6));
          ['sword_1handed', 'axe_1handed', 'staff'].forEach((n, k) => put(spawnItem(L, n, 0.5), x + (k - 1) * 0.12, y0 + 0.35, -0.6 + (k % 2) * 0.1, k * 0.8, 0, (k - 1) * 0.15));
        }
        put(spawnItem(L, 'crossbow_1handed', 0.5), -0.9, y0 + 1.08, -hz + 2.0, 0.3, 0, 0);
        put(spawnItem(L, 'dagger', 0.5), 0.8, y0 + 1.08, -hz + 2.0, 0.6, -Math.PI / 2, 0);
      } else if (s.kind === '甲胄铺') {
        const SH = ['shield_round', 'shield_square', 'shield_badge', 'shield_spikes'];
        SH.forEach((n, i) => { put(spawnItem(L, n, 0.55), -hx + 1.3 + i * (hx * 2 - 2.6) / 3, y0 + 1.9, back + 0.15); put(spawnItem(L, SH[(i + 2) % 4], 0.5), -hx + 1.3 + i * (hx * 2 - 2.6) / 3, y0 + 0.95, back + 0.15); });
        dummy(byId('armor_iron').v, -(hx - 1.3), -0.4, 0.4, 'shield_square');
        dummy(byId('armor_leather').v, hx - 1.3, -0.4, -0.4, 'shield_round');
      } else if (s.kind === '成衣铺') {
        const O = ['merchant', 'green_silk', 'scholar', 'magua', 'lady_red', 'lady_blue'];
        O.slice(0, 4).forEach((id, i) => dummy(byId(id).v, -hx + 1.4 + i * (hx * 2 - 2.8) / 3, back + 0.6, 0));
        dummy(byId('lady_red').v, -(hx - 0.9), 0.6, 1.2); dummy(byId('lady_blue').v, hx - 0.9, 0.6, -1.2);
        // 柜台上一摞布
        ['#3f5f86', '#9b3b2e', '#c9b27e', '#5d7a55'].forEach((c, k) => g.add(B(0.7, 0.12, 0.5, mat(c), -0.6 + (k % 2) * 0.9, y0 + 1.12 + Math.floor(k / 2) * 0.13, -hz + 2.0)));
      }
      g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    }
  });

  // ===== 推人、砍人 =====
  let pending = null, cd = 0;
  function action() {
    if (!walk.active || walk.paused || cd > 0 || player.busy()) return;
    if (!player.air && !player.moving) player.yaw = player.camYaw + Math.PI;   // 站着时朝镜头前方出手
    if (S.weapon) { const d = player.act('SwordSlash', 1.4); pending = { t: d * 0.35, hard: true }; cd = d * 0.9; }
    else { const d = player.act('Punch', 1.6); pending = { t: d * 0.4, hard: false }; cd = d * 0.9; }
  }
  return {
    shopAt, close, action,
    get isOpen() { return !!open; },
    openShop(s) { const v = npcs.actors.find(a => a.inside && a.group.position.distanceTo(s.group.position) < 8); openPanel(s.kind, v || null); },
    // 这一类铺子能不能买东西（返回货单名，没有就 null）
    catalogFor(kind) { if (!kind) return null; const k = ALIAS[kind] || kind; if (CATALOG[k] || k === '当铺') return k; for (const c of Object.keys(CATALOG)) if (k.includes(c.replace(/铺|店|坊|场/, ''))) return c; return null; },
    openKind(kind, pos = null) { const v = pos ? npcs.actors.find(a => a.group.position.distanceTo(pos) < 6) : null; openPanel(kind, v || null); },
    S, save, toast, hud, byId, fmt,
    has: (id, n = 1) => (S.items[id] || 0) >= n,
    count: id => S.items[id] || 0,
    take(id, n = 1) { if ((S.items[id] || 0) < n) return false; S.items[id] -= n; save(); return true; },
    give(id, n = 1) { S.items[id] = (S.items[id] || 0) + n; save(); },
    earn(n, why = '') { S.money += n; save(); hud(); toast(`${why ? why + '，' : ''}得了 ${fmt(n)} 文！`, 2.6); listeners.forEach(f => f('money')); },
    pay(n) { if (S.money < n) return false; S.money -= n; save(); hud(); listeners.forEach(f => f('money')); return true; },
    on(f) { listeners.push(f); },
    // 到家卸车：家具进院；租的车马还回去
    unload() {
      if (!S.cargo.length) return;
      for (const f of S.cargo) if (!S.furn.includes(f)) S.furn.push(f);
      const names = S.cargo.map(f => FNAME[f]).join('、'); S.cargo = [];
      const back = [S.cart, S.animal].filter(x => x && x.rent); if (S.cart?.rent) S.cart = null; if (S.animal?.rent) S.animal = null;
      save(); hud(); toast(`卸了车：${names}摆进院里了${back.length ? '；租的车马还回去了' : ''}`, 4); listeners.forEach(f => f('furn')); listeners.forEach(f => f('gear'));
    },
    buyHouse(l, name) {
      const price = HOUSE_PRICE[l.key]; if (!price) { toast('这座不卖'); return false; }
      if (S.home && S.home.i === l.i) return true;
      if (S.money < price) { toast(`钱不够：要 ${fmt(price)} 文，身上 ${fmt(S.money)} 文`, 2.6); return false; }
      S.money -= price; S.home = { i: l.i, key: l.key, name, x: l.x, z: l.z }; save(); hud(); toast(`买下了这座${name}！以后这就是你的家`, 3);
      listeners.forEach(f => f('home')); return true;
    },
    openBag() { if (open) close(); else openPanel('行囊'); },
    // 逛城时穿回蓝布长袍、空着手；进游戏换回自己的行头
    look(on) { if (on) wear(); else { player.setOutfit(PLAYER_VARIANT, true); player.equip('weapon', null); player.equip('shield', null); } },
    padMenu(i) { if (!open) return; if (i === 12) { sel = Math.max(0, sel - 1); mark(); } else if (i === 13) { sel = Math.min(rows.length - 1, sel + 1); mark(); } else if (i === 0) { if (rows[sel] && !rows[sel].dis) act(rows[sel].it); } else close(); },
    update(dt) {
      if (toastT > 0 && (toastT -= dt) <= 0) toastEl.style.display = 'none';
      // 饱：走路慢慢饿（跑得快饿得快），饿了走不动；鞋子走得快
      if (walk.active && !walk.paused && isGame()) {
        const was = Math.round(S.food); S.food = Math.max(0, S.food - dt * (player.moving ? 1 / 14 : 1 / 45));
        if (Math.round(S.food) !== was) { hud(); if (Math.round(S.food) % 10 === 0) save(); }
        if (S.food < 15 && (hungerWarn -= dt) < 0) { toast('肚子饿了，走不动了……去食肆、茶食铺吃点东西，或者在行囊里吃带的干粮'); hungerWarn = 40; }
      }
      // 定做的家具：做好了送到家
      for (const o of S.orders) o.t -= dt;
      const ready = S.orders.filter(o => o.t <= 0);
      if (ready.length) {
        S.orders = S.orders.filter(o => o.t > 0);
        for (const o of ready) { if (!S.ready.includes(o.furn) && !S.furn.includes(o.furn)) S.ready.push(o.furn); toast(`木工坊：${o.name}做好了！赶着车来拉回家（得有车、有牲口）`, 4); }
        save(); listeners.forEach(f => f('furn'));
        if (open && open.kind === '木料场') render();
      }
      if (open && open.kind === '木料场' && S.orders.length && Math.floor(performance.now() / 1000) !== render.last) { render.last = Math.floor(performance.now() / 1000); render(); }
      const sh = byId(S.shoes); player.speedMul = isGame() ? (sh ? sh.speed : 1) * (S.food < 15 ? 0.7 : 1) : 1;
      if (tipsy > 0) { tipsy -= dt; player.camYaw += Math.sin(tipsy * 3) * dt * 0.25; }
      if (cd > 0) cd -= dt;
      if (pending && (pending.t -= dt) <= 0) {
        const hard = pending.hard; pending = null;
        const hits = npcs.inFront(player.pos, player.yaw, hard ? 2.3 : 1.4, hard ? 1.0 : 0.8);
        if (hard) { npcs.scare(player.pos, 10); hits.slice(0, 3).forEach(a => npcs.knock(a, player.pos, true)); }
        else if (hits[0]) npcs.knock(hits[0], player.pos, false);
      }
    },
  };
}
