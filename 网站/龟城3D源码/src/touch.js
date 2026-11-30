// 手机、平板的触屏操作（2026-11-29）
// ---------------------------------------------------------------
// 只在触屏设备上出现，电脑上什么都不变。步行（逛城 / 游戏）时：
//   · 左下半边：按下的地方出现一个摇杆，拖动就走，推得越远走得越快，推到边上就跑
//   · 右边划屏：转视角（player.js 里的拖动看）；轻点一下画面：点门开门、点东西看
//   · 右下角按钮：跳、✋ 互动（= 电脑上的 E）、推（只在游戏里）、视角（第一 / 第三人称）
// 按钮用模拟按键（e、f、v、空格）交给 player.js 原来的键盘处理，行为和电脑上一样。
// ---------------------------------------------------------------
export const IS_TOUCH = typeof window !== 'undefined' && (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1);

export function createTouch({ walk }) {
  if (!IS_TOUCH) return null;
  document.body.classList.add('touch');
  const tin = walk.touchIn;

  const css = document.createElement('style');
  css.textContent = `
  #tStick,#tBtns,#tRotate{display:none}
  body.touch.walk #tStick{display:block} body.touch.walk #tBtns{display:flex}
  #tStick{position:fixed;left:0;bottom:0;width:46vw;height:58vh;z-index:6;touch-action:none;-webkit-user-select:none;user-select:none}
  #tStick .base{position:absolute;width:128px;height:128px;margin:-64px 0 0 -64px;border-radius:50%;background:rgba(30,22,16,.28);border:2px solid rgba(255,244,214,.55);display:none}
  #tStick .knob{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(255,244,214,.85);box-shadow:0 2px 8px rgba(0,0,0,.35)}
  #tStick .hint{position:absolute;left:28px;bottom:34px;width:96px;height:96px;border-radius:50%;border:2px dashed rgba(255,244,214,.55);color:rgba(255,244,214,.85);font-size:12px;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.3;pointer-events:none;text-shadow:0 1px 2px #000}
  #tStick.on .hint{display:none} #tStick.on .base{display:block}
  #tBtns{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:7;flex-direction:column;align-items:flex-end;gap:10px}
  #tBtns .row{display:flex;gap:12px}
  #tBtns button{width:64px;height:64px;margin:0;padding:0;border-radius:50%;border:2px solid rgba(255,244,214,.7);background:rgba(30,22,16,.55);color:#fff4d6;font-size:15px;line-height:1.1;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
  #tBtns button small{display:block;font-size:10px;opacity:.85}
  #tBtns button:active,#tBtns button.down{background:rgba(155,42,28,.85)}
  #tBtns #tUse{width:78px;height:78px;font-size:22px}
  #tBtns #tUse.ready{background:rgba(155,42,28,.9);border-color:#ffd27a;box-shadow:0 0 14px #ffb54a}
  #tBtns #tAct{display:none} body.game #tBtns #tAct{display:block}
  #tRotate{position:fixed;left:50%;top:40%;transform:translateX(-50%);z-index:8;padding:10px 16px;border-radius:8px;background:rgba(30,22,16,.85);color:#fff4d6;font-size:14px;text-align:center;pointer-events:none}
  @media (orientation:portrait){ body.touch.walk #tRotate{display:block;animation:tFade 4s forwards} }
  @keyframes tFade{0%,75%{opacity:1}100%{opacity:0}}
  /* 小屏幕：菜单、卡片、面板别挤出屏幕，按钮好点 */
  body.touch #ctrl{width:min(230px,70vw)}
  body.touch #ctrl button,body.touch #gameBar button{min-height:38px}
  body.touch #card{max-height:46vh}
  body.touch.walk #card{bottom:auto;top:calc(var(--env-height) + 60px)}
  body.touch.walk #prompt{top:auto;bottom:calc(58vh + 8px)}
  body.touch .srow{padding:10px 8px} body.touch .srow button{min-height:36px}
  /* 电脑用的提示（鼠标、键盘、准星）在触屏上不显示；步行时顶上只留菜单 */
  body.touch #lockhint,body.touch #aim{display:none!important}
  body.touch.walk #title,body.touch.walk .hy-home{display:none!important}
  body.touch #toast{top:42%}
  body.touch #loading{bottom:auto;top:calc(var(--env-height) + 60px);right:12px}
  body.touch #walkhint{max-width:52vw}
  body.touch #gameBar{flex-wrap:nowrap;gap:3px;padding:4px;max-width:none}
  body.touch #gameBar button{width:46px;height:46px;min-height:0;padding:0;font-size:18px;line-height:1.1}
  body.touch #gameBar button small{display:block;font-size:10px}
  @media (max-width:560px){ body.touch #gameBar button{width:38px;height:42px;font-size:15px} }`;
  document.head.appendChild(css);

  const stick = document.createElement('div'); stick.id = 'tStick';
  stick.innerHTML = '<div class="hint">按住拖动<br>走路</div><div class="base"><div class="knob"></div></div>';
  const btns = document.createElement('div'); btns.id = 'tBtns';
  btns.innerHTML = `<div class="row"><button id="tView">👁<small>视角</small></button><button id="tAct">👊<small>推</small></button></div>
    <div class="row"><button id="tJump">⤒<small>跳</small></button><button id="tUse">✋</button></div>`;
  const rot = document.createElement('div'); rot.id = 'tRotate'; rot.textContent = '📱 把手机横过来玩更好';
  document.body.append(stick, btns, rot);

  // —— 摇杆：在左下半边按下的地方出现 ——
  const base = stick.querySelector('.base'), knob = stick.querySelector('.knob'), R = 56;
  let sid = null, ox = 0, oy = 0;
  const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px,${dy}px)`; };
  stick.addEventListener('pointerdown', e => {
    if (sid !== null) return; sid = e.pointerId; stick.setPointerCapture(sid);
    ox = e.clientX; oy = e.clientY; const rc = stick.getBoundingClientRect(); base.style.left = (ox - rc.left) + 'px'; base.style.top = (oy - rc.top) + 'px';
    stick.classList.add('on'); setKnob(0, 0); e.preventDefault();
  });
  stick.addEventListener('pointermove', e => {
    if (e.pointerId !== sid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    setKnob(dx, dy);
    const m = Math.min(1, d / R), dead = 0.12;
    if (m < dead) { tin.x = tin.y = 0; tin.run = false; return; }
    const k = (m - dead) / (1 - dead) / (m || 1);
    tin.x = dx / R * k; tin.y = dy / R * k; tin.run = d > R * 1.05;   // 手指推出圈外 = 跑
    e.preventDefault();
  });
  const end = e => { if (e.pointerId !== sid) return; sid = null; tin.x = tin.y = 0; tin.run = false; stick.classList.remove('on'); };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);

  // —— 按钮：模拟按键 ——
  const key = (k, type) => dispatchEvent(new KeyboardEvent(type, { key: k }));
  const tapKey = k => { key(k, 'keydown'); setTimeout(() => key(k, 'keyup'), 60); };
  const bind = (id, k) => {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); tapKey(k); });
    const up = () => b.classList.remove('down'); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  };
  bind('tUse', 'e'); bind('tJump', ' '); bind('tView', 'v'); bind('tAct', 'f');

  // —— 提示条：「按 E」换成「点 ✋」，附近有能互动的东西时 ✋ 按钮亮起来 ——
  const prompt = document.getElementById('prompt'), useBtn = document.getElementById('tUse');
  if (prompt) new MutationObserver(() => {
    if (/按 <b>E<\/b>/.test(prompt.innerHTML)) prompt.innerHTML = prompt.innerHTML.replace(/按 <b>E<\/b>/g, '点 <b>✋</b>');
    useBtn.classList.toggle('ready', !prompt.classList.contains('hide'));
  }).observe(prompt, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });

  // 键盘说明换成触屏说明；顶上的提示条去掉「Esc」
  const wh = document.getElementById('walkhint');
  if (wh) wh.textContent = '左下按住拖动走路（推出圈外就跑）· 右边划屏转视角 · 轻点门开门 · ✋ 互动 · ⤒ 跳 · 👁 视角';
  const wm = document.getElementById('walkmode');
  // 只改文字节点，不动链接（链接上绑着点击事件）
  if (wm) new MutationObserver(() => { const w = document.createTreeWalker(wm, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (n.nodeValue.includes('按 Esc 放开鼠标，')) n.nodeValue = n.nodeValue.replace('按 Esc 放开鼠标，', ''); }).observe(wm, { childList: true, subtree: true });

  // 游戏栏：触屏上改成一排小图标（字太长会挤成两行，挡住提示）
  const SHORT = { bQuest: ['📜', '任务'], bBoard: ['📋', '告示'], bBag: ['🎒', '行囊'], bHome: ['🏠', '回家'], bWork: ['🪚', '木工'], bCart: ['🛒', '车店'], bMule: ['🐴', '牲口'], bGameHelp: ['❔', '玩法'], bGameExit: ['✖', '退出'] };
  for (const [id, [ic, t]] of Object.entries(SHORT)) { const el = document.getElementById(id); if (el) { el.title = el.textContent.trim(); el.innerHTML = `${ic}<small>${t}</small>`; } }
  // 各种提示框里的「按 E」都换成「点 ✋」
  const swapE = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (/按 ?E/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/按 ?E/g, '点 ✋'); };
  const watch = el => el && new MutationObserver(() => swapE(el)).observe(el, { childList: true, subtree: true, characterData: true });
  const later = () => { watch(document.getElementById('toast')); watch(document.getElementById('questHud')); watch(document.getElementById('shopPanel')); watch(document.getElementById('cardD')); };
  setTimeout(later, 0);

  return { active: true };
}
