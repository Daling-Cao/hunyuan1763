import * as THREE from 'three';
import { bubbleTexture } from './npcs.js';

// 任务簿：乾隆《浑源州志》（1763）里的故事，改成能在城里跑腿、挣钱的任务
// ---------------------------------------------------------------
// 每个任务都写明出自州志哪一卷、原文大意；怎么跑腿、给多少钱是游戏设定（不是史料）。
// 故事的年代各不相同（元、明、清初），游戏里都放在这座清代的城里做。
// 步骤：
//   buy  去铺子买够东西（买够了自动算完成，光柱指向最近的那类铺子）
//   go   走到地方，按 E
//   act  走到地方按 E 干活（扑蝗、挖黄瓜根、贴告示……）；可以给一样东西（gain）
//   give 走到地方按 E，把东西交出去
// 目的地：{ b: 建筑 id } 建筑门前；{ lot: 院子种类, n: 第几座 } 院门外；{ west: 铺子种类 } 西关街那家铺子；{ shop: 货单 } 最近一家这类铺子
// ---------------------------------------------------------------

const Z = '乾隆《浑源州志》';
export const QUESTS = [
  {
    id: 'shuncheng', title: '顺成街开市', era: '清顺治十七年（1660）', reward: 300,
    story: '城墙孤零零立着，只有西关的居民筑堡自卫，城和关厢连不起来。知州张崇德下令在沙河两岸盖房住人、设立市场，起名「顺成街」。',
    src: Z + '卷二「城池」：「知州张崇德令于沙河左右葺庐以居，设立市廛，命名曰顺成街。」',
    steps: [
      { do: 'go', at: { b: 'zhouzhi' }, text: '到州署大门领开市告示', done: '书吏递给你一卷告示：「贴到西关去，叫商户都来开张。」', gain: 'gaoshi', n: 2 },
      { do: 'give', at: { west: 0 }, item: 'gaoshi', text: '把告示贴在西关街口', done: '告示贴上了，几个掌柜围过来看。' },
      { do: 'give', at: { west: 9 }, item: 'gaoshi', text: '再往里走，贴第二张', done: '「顺成街开市喽！」街上的人奔走相告。' },
      { do: 'go', at: { b: 'zhouzhi' }, text: '回州署复命', done: '张知州点点头：「好，西关从此热闹了。」' },
    ],
  },
  {
    id: 'cang', title: '立仓积谷，以备凶年', era: '明弘治年间、清顺治年间', reward: 400,
    story: '明弘治年间知州杨健「立仓积贮以备凶年」；清初知州张崇德也「立仓积谷」，荒年开仓救人。',
    src: Z + '卷五「职官」：杨健「立仓积贮以备凶年」；张崇德事迹见州学生王躬正等公颂。',
    steps: [
      { do: 'buy', item: 'xiaomi', n: 2, at: { shop: '米粮铺' }, text: '去米粮铺买两斗小米' },
      { do: 'give', at: { b: 'cangfang2' }, item: 'xiaomi', n: 2, text: '把小米送进仓房', done: '管仓的过了斗、记了账：「丰年存一斗，荒年救一命。」' },
    ],
  },
  {
    id: 'qiyu', title: '刘知州祈雨', era: '明隆庆年间（传说）', reward: 300,
    story: '知州刘复礼在任八年，廉明严肃、救济贫寒。传说他一祈雨天就下雨，苦水井也变甜了；升官离任时，老老少少拉着不让走。',
    src: Z + '卷五「名宦」刘复礼条（本项目「资料/05_历任长官」整理）。祈雨得雨是方志里的传说。',
    steps: [
      { do: 'buy', item: 'xiang', n: 1, at: { shop: '杂货铺' }, text: '去杂货铺买一份香烛' },
      { do: 'give', at: { b: 'chenghuangmiao' }, item: 'xiang', text: '到城隍庙上香祈雨', done: '香烟袅袅，祈雨仪式已完成。' },
    ],
  },
  {
    id: 'juren', title: '一科四举人', era: '明永乐十二年（1414）', reward: 300,
    story: '学正李敦教书严而有法。永乐甲午科，浑源一次考中四个举人，人们都说是他的功劳。',
    src: Z + '卷五「职官·学正」李敦条。',
    steps: [
      { do: 'buy', item: 'bimo', n: 1, at: { shop: '杂货铺' }, text: '去杂货铺买一套笔墨纸砚' },
      { do: 'give', at: { b: 'wenmiao' }, item: 'bimo', text: '送到文庙学宫，给赶考的秀才', done: '秀才们拱手道谢：「来年乡试，必不负先生！」' },
    ],
  },
  {
    id: 'sunwei', title: '孙威造甲', era: '元初', reward: 600,
    story: '孙威是元初浑源人，心灵手巧，造铠甲二百八十副献给朝廷；又做了一种叠盾，张开是盾，收起来好拿，元世祖说这是古来没有的东西。',
    src: Z + '卷七「艺术」孙威条。',
    steps: [
      { do: 'buy', item: 'qingbu', n: 2, at: { shop: '布铺' }, text: '去布铺买两匹青布（做甲衬）' },
      { do: 'give', at: { west: '甲胄铺' }, item: 'qingbu', n: 2, text: '把布送到西关甲胄铺', done: '掌柜笑道：「孙家的手艺传下来了，衬里就用这布。」' },
    ],
  },
  {
    id: 'huanggua', title: '黄瓜根治病', era: '明永乐年间', reward: 200,
    story: '永乐年间浑源有个农妇生了病，三年快不行了。一个化缘的和尚教她用黄瓜根敷，病就好了，她活到九十八岁。',
    src: Z + '卷七「艺术」所记民间医事。今天看来只是一则方志故事，不是药方。',
    steps: [
      { do: 'act', at: { lot: 'nongjia', n: 0 }, text: '到城根农家院的菜园里挖黄瓜根', done: '你挖了几根黄瓜根，用布包好。', gain: 'gua' },
      { do: 'give', at: { lot: 'sanhe', n: 0 }, item: 'gua', text: '送给巷子里生病的大嫂', done: '大嫂千恩万谢：「好人一生平安！」' },
    ],
  },
  {
    id: 'aiwen', title: '青天爱日', era: '清顺治九年（1652）起', reward: 250,
    story: '知州完自成「事亲孝，牧民慈」，百姓编了「青天爱日」的歌谣夸他。',
    src: Z + '卷五「职官」完自成条。',
    steps: [
      { do: 'buy', item: 'dianxin', n: 1, at: { shop: '茶食铺' }, text: '去茶食铺买一匣点心' },
      { do: 'give', at: { lot: 'yijin', n: 1 }, item: 'dianxin', text: '替知州给巷子里的孤老送去', done: '老人家拉着你的手说：「知州大人还惦记着我们……」' },
    ],
  },
  {
    id: 'dizhen', title: '地震以后', era: '清顺治十四年（1657）、十八年（1661）', reward: 600,
    story: '顺治十四年九月地震，广昌、广灵也震；十八年二月又地震。房子震裂了，得赶紧修。',
    src: Z + '卷七「祥异」。',
    steps: [
      { do: 'buy', item: 'chuanzi', n: 1, at: { shop: '木料场' }, text: '去木料场买一捆椽子' },
      { do: 'give', at: { lot: 'sanhe', n: 2 }, item: 'chuanzi', text: '送到房子震裂的人家', done: '主人家赶紧请了木匠，换下断椽子，房顶又结实了。' },
    ],
  },
  {
    id: 'huang', title: '扑蝗', era: '清顺治三年（1646）', reward: 350,
    story: '顺治三年闹蝗灾，蝗虫飞过，庄稼一扫而光。',
    src: Z + '卷七「祥异」：「顺治三年，蝗。」',
    steps: [
      { do: 'act', at: { lot: 'nongjia', n: 1 }, text: '到城根农家帮着扑蝗（一）', done: '你挥着扫帚扑了一阵，扑下一大片蝗虫。' },
      { do: 'act', at: { lot: 'nongjia', n: 2 }, text: '再去一家（二）', done: '挖沟、点火，蝗虫往沟里跳。' },
      { do: 'act', at: { lot: 'nongjia', n: 3 }, text: '最后一家（三）', done: '总算保住了几亩谷子。' },
    ],
  },
  {
    id: 'rongerqi', title: '荣知州入祀名宦祠', era: '清顺治六年（1649）', reward: 200,
    story: '姜瓖之变，浑源守备唐虎附和作乱，软禁知州荣尔奇，顺治六年把他杀了。后来知州张崇德奏请，荣尔奇入祀名宦祠。',
    src: Z + '卷五「名宦」荣尔奇条；本项目「资料/06_战争与烽火」。',
    steps: [
      { do: 'buy', item: 'xiang', n: 1, at: { shop: '杂货铺' }, text: '去杂货铺买一份香烛' },
      { do: 'give', at: { b: 'wenmiao' }, item: 'xiang', text: '到文庙名宦祠给荣知州上一炷香', done: '你在名宦祠里站了好一会儿。' },
    ],
  },
  {
    id: 'huoyao', title: '捐俸储火药', era: '清顺治十六年（1659）', reward: 400,
    story: '知州张崇德拿出自己的俸禄，储备火药八百斤，存在衙门库里守城用。',
    src: Z + '卷四「兵制」：「知州张崇德捐俸储备火药八百斤，贮于衙库。」',
    steps: [
      { do: 'go', at: { b: 'dusi' }, text: '到都司领火药', done: '兵丁搬出几桶火药：「小心火烛！」', gain: 'huoyao' },
      { do: 'give', at: { b: 'zhouzhi' }, item: 'huoyao', text: '押送到州署衙库', done: '火药入了库，库吏贴上封条。' },
    ],
  },
  {
    id: 'qiao', title: '恒山开樵禁', era: '明成化年间', reward: 450,
    story: '恒山原来禁止砍柴，知州陈梁上奏解禁，老百姓能上山打柴了；军民都画他的像来祭祀。',
    src: Z + '卷五「名宦」陈梁条（本项目「资料/05_历任长官」整理）。',
    steps: [
      { do: 'buy', item: 'chai', n: 3, at: { shop: '杂货铺' }, text: '去杂货铺买三捆柴' },
      { do: 'give', at: { lot: 'yijin', n: 2 }, item: 'chai', text: '给巷子里的穷人家送一捆柴（一）', done: '「今年冬天炕热了。」' },
      { do: 'give', at: { lot: 'sanhe', n: 3 }, item: 'chai', text: '再送一家（二）', done: '主人家连声道谢。' },
      { do: 'give', at: { lot: 'nongjia', n: 4 }, item: 'chai', text: '最后一家（三）', done: '柴送完了。' },
    ],
  },
];
const ITEMS = { gaoshi: '开市告示', gua: '黄瓜根', huoyao: '火药', baofu: '包袱' };

export function createQuests({ game, houses, westStreet, built, scene, frontOf, shopsOf, onCard, walkTo, board, isGame = () => true }) {
  const S = game.S.q; S.done ||= []; S.pick ||= {};
  const save = () => game.save();
  const center = new THREE.Vector3(); { let n = 0; for (const l of houses.lots) { center.x += l.x; center.z += l.z; n++; } center.divideScalar(n); }
  // 第 n 座某种院子：离城中心近的排前面（同一个任务每次都是同一家）
  const lotsBy = {};
  const lotPick = (key, n) => { const L = lotsBy[key] ||= houses.lots.filter(l => l.key === key).sort((a, b) => Math.hypot(a.x - center.x, a.z - center.z) - Math.hypot(b.x - center.x, b.z - center.z)); return L[Math.min(n, L.length - 1)]; };
  function where(at, from) {
    if (at.b) return frontOf(at.b);
    if (at.lot) { const l = lotPick(at.lot, at.n || 0); if (!l) return null; const g = houses.gate(l); return new THREE.Vector3(g.x + g.nx * 1.4, 0, g.z + g.nz * 1.4); }
    if (at.west != null) { const sh = typeof at.west === 'string' ? westStreet.shops.find(s => s.kind === at.west) : westStreet.shops[at.west]; return sh ? sh.front.clone() : null; }
    if (at.shop) { let best = null, bd = 1e9; for (const p of shopsOf(at.shop)) { const d = from ? p.distanceTo(from) : 0; if (d < bd) { bd = d; best = p; } } return best; }
    if (at.p) return new THREE.Vector3(at.p[0], 0, at.p[1]);
    return null;
  }
  const quest = () => S.active === 'job' ? S.job : QUESTS.find(q => q.id === S.active);
  const step = () => { const q = quest(); return q ? q.steps[S.step] : null; };

  // —— 光柱 + 头顶的字 ——
  const mk = new THREE.Group(); mk.name = '任务光柱'; scene.add(mk); mk.visible = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.y = 30; mk.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.5, 32), new THREE.MeshBasicMaterial({ color: '#ffb703', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.25; mk.add(ring);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); tag.renderOrder = 12; tag.position.y = 5.5; mk.add(tag);
  let tagText = '';
  const setTag = t => { if (t === tagText) return; tagText = t; const b = bubbleTexture(t); tag.material.map = b.t; tag.material.needsUpdate = true; tag.scale.set(0.9 * b.aspect, 0.9, 1); };

  // —— 州署门前的告示牌（3D）：一张告示一张纸，揭了就少一张 ——
  const boardG = new THREE.Group(); boardG.name = '州署告示牌'; boardG.position.copy(board.pos); boardG.rotation.y = board.yaw; (board.parent || scene).add(boardG);
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#5a3d26', roughness: 0.85 }), dark = new THREE.MeshStandardMaterial({ color: '#2f3238', roughness: 0.9 });
    const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; boardG.add(o); return o; };
    for (const x of [-1.75, 1.75]) bx(0.16, 3.1, 0.16, wood, x, 1.55, 0);
    bx(3.4, 1.7, 0.08, new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.9 }), 0, 1.85, 0);
    bx(4.0, 0.12, 0.9, dark, 0, 3.12, 0); bx(3.6, 0.1, 0.7, dark, 0, 3.24, 0);   // 小瓦檐
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#1d1a16'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#e8c56a'; x.font = 'bold 60px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('告  示', 128, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const head = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); head.position.set(0, 2.88, 0.05); boardG.add(head);
  }
  const sheets = new THREE.Group(); sheets.position.z = 0.05; boardG.add(sheets);
  const sheetTex = new Map();
  function paper(title, job) {
    const k = title + job; if (sheetTex.has(k)) return sheetTex.get(k);
    const c = document.createElement('canvas'); c.width = 96; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = job ? '#efe2c0' : '#f4ead2'; x.fillRect(0, 0, 96, 128); x.strokeStyle = '#a07a4a'; x.lineWidth = 3; x.strokeRect(3, 3, 90, 122);
    x.fillStyle = '#222'; x.font = 'bold 17px serif'; x.textAlign = 'center';
    const t = title.replace('零活：', ''); for (let i = 0; i < Math.min(t.length, 6); i++) x.fillText(t[i], 48, 24 + i * 17);
    x.fillStyle = '#b3261e'; x.beginPath(); x.arc(70, 108, 10, 0, 7); x.fill();
    const m = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.9 }); m.map.colorSpace = THREE.SRGBColorSpace; sheetTex.set(k, m); return m;
  }
  function refreshSheets() {
    sheets.clear(); const ns = notices();
    ns.slice(0, 18).forEach((q, i) => { const col = i % 9, r = Math.floor(i / 9); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.43), paper(q.title, q.id === 'job')); m.position.set(-1.45 + col * 0.36, 2.25 - r * 0.62, 0); m.rotation.z = ((i * 37) % 7 - 3) * 0.012; sheets.add(m); });
  }
  const boardFront = () => new THREE.Vector3(board.pos.x + Math.sin(board.yaw) * 2.2, 0, board.pos.z + Math.cos(board.yaw) * 2.2);

  // —— 界面：任务簿、顶上的任务条 ——
  const css = document.createElement('style');
  css.textContent = `
  #questHud{position:fixed;left:50%;top:64px;transform:translateX(-50%);max-width:min(620px,90vw);padding:6px 14px;background:rgba(246,238,220,.94);border:1px solid #8b6b3d;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.3);font-size:14px;color:#3a2a1a;z-index:6;display:none;cursor:pointer}
  #questHud b{color:#9b2a1c}
  #questPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,94vw);max-height:84vh;display:none;flex-direction:column;padding:14px 16px;z-index:20}
  #questPanel.open{display:flex}
  #questPanel h2{margin:0 0 4px;font-size:20px;color:#7a2216}
  #questPanel .sub{font-size:13px;color:#7a5a32;margin-bottom:8px}
  #questList{overflow:auto;flex:1}
  .qrow{border:1px solid #d9c7a3;border-radius:6px;padding:8px 10px;margin:0 0 8px;background:#fbf5e6}
  .qrow.on{border-color:#9b2a1c;background:#f6e6c8}.qrow.done{opacity:.6}
  .qrow h3{margin:0;font-size:16px;color:#5a2a12}.qrow h3 small{font-weight:normal;color:#8a6a45;font-size:12px;margin-left:6px}
  .qrow p{margin:4px 0;font-size:13.5px;line-height:1.6}.qrow .src{font-size:12px;color:#7a6a55}
  .qrow .st{font-size:13px;color:#3f5f2a}
  .qrow button{width:auto;margin:4px 6px 0 0;padding:4px 12px;font-size:13px}
  #questPanel .foot{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:#7a6a55}
  #questPanel .foot button{width:auto;margin:0}`;
  document.head.appendChild(css);
  const hudEl = document.createElement('div'); hudEl.id = 'questHud'; hudEl.title = '点开任务簿（J）'; document.body.appendChild(hudEl);
  const panel = document.createElement('div'); panel.id = 'questPanel'; panel.className = 'panel';
  panel.innerHTML = `<h2>📜 任务簿</h2><div class="sub" id="questSub"></div><div id="questList"></div>
    <div class="foot"><span>J 键开关 · 故事出自乾隆《浑源州志》，跑腿和赏钱是游戏设定</span><button id="questClose">关掉</button></div>`;
  document.body.appendChild(panel);
  hudEl.onclick = () => openPanel('book');
  let isOpen = false;
  function openPanel(m = 'book') { mode = m; isOpen = true; panel.classList.add('open'); render(); }
  function closePanel() { isOpen = false; panel.classList.remove('open'); }
  panel.querySelector('#questClose').onclick = closePanel;
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !isGame()) return; if (e.key === 'j' || e.key === 'J') { isOpen ? closePanel() : openPanel('book'); e.preventDefault(); } else if (isOpen && e.key === 'Escape') closePanel(); });

  function stepLabel(st) {
    if (!st) return '';
    if (st.do === 'buy') return `${st.text}（有 ${game.count(st.item)} / ${st.n}）`;
    return st.text;
  }
  // —— 告示牌上贴着的：没做过的州志故事 + 几张零活；揭下来就从牌子上消失 ——
  S.board ||= { jobs: [], refill: 0 };
  function makeJob() {
    const shops = houses.shops.filter(s => s.key.startsWith('s_')), homes = houses.lots.filter(l => ['yijin', 'liangjin', 'sanhe', 'nongjia', 'yaoyuan', 'pumian'].includes(l.key));
    const a = shops[Math.floor(Math.random() * shops.length)], b = homes[Math.floor(Math.random() * homes.length)];
    const ga = houses.gate(a), gb = houses.gate(b), d = Math.hypot(ga.x - gb.x, ga.z - gb.z);
    const name = houses.protos[a.key]?.name || '铺子';
    return { id: 'job', jid: Math.random().toString(36).slice(2, 8), title: `零活：${name}送货`, reward: Math.round(Math.min(220, 40 + d / 4)), steps: [
      { do: 'act', at: { p: [ga.x + ga.nx * 1.4, ga.z + ga.nz * 1.4] }, text: `到大街上的${name}取货`, done: '掌柜递过一个包袱：「送到地方，人家会给你钱。」', gain: 'baofu' },
      { do: 'give', at: { p: [gb.x + gb.nx * 1.4, gb.z + gb.nz * 1.4] }, item: 'baofu', text: '把包袱送到街坊家', done: '主人家接过包袱，数了钱给你。' },
    ] };
  }
  const JOBS = 3;
  while (S.board.jobs.length < JOBS) S.board.jobs.push(makeJob());
  const notices = () => [...QUESTS.filter(q => !S.done.includes(q.id) && S.active !== q.id), ...S.board.jobs];
  let mode = 'book';
  refreshSheets();
  function render() {
    const total = QUESTS.reduce((a, q) => a + q.reward, 0), got = QUESTS.filter(q => S.done.includes(q.id)).reduce((a, q) => a + q.reward, 0);
    const box = panel.querySelector('#questList'); box.innerHTML = '';
    const row = (q, html, btns) => { const r = document.createElement('div'); r.className = 'qrow'; r.innerHTML = html; for (const [t, f] of btns) { const b = document.createElement('button'); b.textContent = t; b.onclick = f; r.appendChild(b); } box.appendChild(r); return r; };
    if (mode === 'board') {
      panel.querySelector('h2').textContent = '📋 州署告示（揭榜）';
      panel.querySelector('#questSub').textContent = `身上 ${game.fmt(game.S.money)} 文 · 牌子上贴着 ${notices().length} 张告示 · 揭下一张就接了这个活（手上的活会贴回去）`;
      for (const q of notices()) {
        const job = q.id === 'job';
        row(q, `<h3>${job ? '🧺' : '📜'} ${q.title}<small>${job ? '零活' : q.era} · 赏钱 ${q.reward} 文</small></h3>` + (job ? `<p>${q.steps[0].text}，再${q.steps[1].text}。</p>` : `<p>${q.story}</p><p class="src">出处：${q.src}</p>`),
          [['揭下来', () => pick(q)]]);
      }
      if (!notices().length) box.innerHTML = '<p style="padding:10px">告示都揭完了。零活过一会儿还会再贴。</p>';
      return;
    }
    panel.querySelector('h2').textContent = '📜 任务簿';
    panel.querySelector('#questSub').textContent = `身上 ${game.fmt(game.S.money)} 文 · 完成 ${S.done.length} / ${QUESTS.length} 个州志故事（赏钱 ${game.fmt(got)} / ${game.fmt(total)} 文）`;
    const q = quest();
    if (q) row(q, `<h3>▶ ${q.title}<small>${q.era || '零活'} · 赏钱 ${q.reward} 文</small></h3>${q.story ? `<p>${q.story}</p>` : ''}<div class="st">第 ${S.step + 1} / ${q.steps.length} 步：${stepLabel(step())}</div>`,
      [['带我去', goThere], ['先放下（贴回告示牌）', () => { putBack(); save(); render(); }]]);
    row(null, `<h3>📋 新任务到州署门前的告示牌上揭</h3><p>没钱了、想挣钱，就去州署大门旁边的告示牌：州志里的故事和零活都贴在那儿，揭下一张就接了。</p>`, [['带我去告示牌', () => { closePanel(); walkTo(boardFront()); }]]);
    for (const d of QUESTS.filter(x => S.done.includes(x.id))) row(d, `<h3>✅ ${d.title}<small>${d.era} · 得了 ${d.reward} 文</small></h3><p class="src">出处：${d.src}</p>`, []).classList.add('done');
  }
  function putBack() {   // 手上的活放下：故事回到告示牌上；零活也贴回去
    if (S.active === 'job' && S.job) S.board.jobs.push(S.job);
    S.active = null; S.job = null; refreshSheets();
  }
  function pick(q) {
    if (S.active) { const old = quest(); putBack(); game.toast(`「${old.title}」贴回告示牌了`); }
    if (q.id === 'job') { S.board.jobs = S.board.jobs.filter(j => j !== q); S.job = q; S.active = 'job'; S.board.refill ||= 90; }
    else S.active = q.id;
    S.step = 0; save(); game.toast(`揭了告示：${q.title}`, 2.6); refresh(); refreshSheets(); render();
  }
  function start(id) { pick(QUESTS.find(q => q.id === id)); }
  function goThere() { const p = target(); if (p) { closePanel(); walkTo(p); } }

  let tgt = null, nearWhat = null;
  function target() { const st = step(); if (!st) return null; return where(st.at, tgt || null); }
  function refresh() { tgt = target(); }
  function advance() {
    const q = quest(); S.step++;
    if (S.step >= q.steps.length) {
      const id = S.active; S.active = null;
      if (id === 'job') { S.job = null; game.earn(q.reward, '送货的钱'); }
      else { S.done.push(id); game.earn(q.reward, `「${q.title}」完成`); onCard(q.title, `${q.story}\n\n任务完成，得赏钱 ${q.reward} 文。\n出处：${q.src}`); }
    }
    save(); refresh(); refreshSheets(); if (isOpen) render();
  }
  // 买够了自动算完成
  function checkBuy() { const st = step(); if (st && st.do === 'buy' && game.count(st.item) >= st.n) { game.toast(`${st.text.replace(/^去.*?买/, '买好了')} ✔`); advance(); } }
  game.on(() => checkBuy());
  refresh();

  const dirName = (dx, dz, yaw) => {
    const a = Math.atan2(dx, dz) - yaw, r = Math.atan2(Math.sin(a), Math.cos(a)), d = r * 180 / Math.PI;
    return Math.abs(d) < 25 ? '正前方' : Math.abs(d) > 155 ? '身后' : d > 0 ? (d < 70 ? '左前方' : d < 110 ? '左边' : '左后方') : (d > -70 ? '右前方' : d > -110 ? '右边' : '右后方');
  };
  return {
    QUESTS, open: openPanel, close: closePanel, get isOpen() { return isOpen; },
    get active() { return quest(); },
    // 步行时离目的地近：返回提示
    near(pos) {
      nearWhat = null; const st = step();
      if (st && st.do !== 'buy' && tgt && Math.hypot(pos.x - tgt.x, pos.z - tgt.z) <= 3.2) { nearWhat = 'step'; return st.text; }
      const bf = boardFront(); if (Math.hypot(pos.x - bf.x, pos.z - bf.z) < 3.0) { nearWhat = 'board'; return `看告示、揭榜（牌子上 ${notices().length} 张）`; }
      return null;
    },
    openBoard() { openPanel('board'); },
    goBoard() { closePanel(); walkTo(boardFront()); },
    // 手上有活：带到下一步的地点；没有目标就返回 false
    goActive() { const p = quest() && target(); if (!p) return false; closePanel(); walkTo(p); return true; },
    use() {
      if (nearWhat === 'board') { openPanel('board'); return; }
      const st = step(); if (!st) return;
      if (st.do === 'give') {
        const n = st.n || 1;
        if (!game.take(st.item, n)) { game.toast(`身上没有${ITEMS[st.item] || game.byId(st.item)?.name || st.item}${n > 1 ? ' ×' + n : ''}`); return; }
      }
      if (st.gain) game.give(st.gain, st.n || 1);
      game.toast(st.done || '好了', 3.2);
      advance();
    },
    update(dt, camPos, playerPos, camYaw) {
      if (S.board.refill > 0 && (S.board.refill -= dt) <= 0) { S.board.refill = 0; while (S.board.jobs.length < JOBS) S.board.jobs.push(makeJob()); refreshSheets(); save(); if (isOpen) render(); }
      else if (S.board.refill === 0 && S.board.jobs.length < JOBS) S.board.refill = 90;
      if (!isGame()) { mk.visible = false; hudEl.style.display = 'none'; return; }   // 逛城：不显示任务
      const st = step(); checkBuy();
      if (st && st.do === 'buy') tgt = where(st.at, playerPos || camPos);   // 买东西：一直指着最近的那类铺子
      mk.visible = !!(st && tgt);
      if (mk.visible) {
        mk.position.set(tgt.x, 0.15, tgt.z); ring.rotation.z += dt; tag.position.y = 5.5 + Math.sin(performance.now() / 400) * 0.25;
        setTag(stepLabel(st));
        const d = camPos.distanceTo(tgt); beam.material.opacity = d < 30 ? 0.12 : 0.32; tag.visible = d < 260;
      }
      hudEl.style.display = st ? 'block' : 'none';
      if (st) {
        const q = quest(), from = playerPos || camPos, dx = tgt ? tgt.x - from.x : 0, dz = tgt ? tgt.z - from.z : 0, dist = Math.hypot(dx, dz);
        const where2 = tgt ? (playerPos ? ` · ${dirName(dx, dz, camYaw)} ${Math.round(dist)} 米` : ` · 离镜头 ${Math.round(dist)} 米`) : '';
        hudEl.innerHTML = `📜 <b>${q.title}</b>：${stepLabel(st)}${where2}`;
      }
    },
  };
}
