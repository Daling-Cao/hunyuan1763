// 街上的声音（只在步行时响）
// ---------------------------------------------------------------
// 不用任何音频文件，全部用浏览器的 Web Audio 现场合成，所以不占下载、没有版权问题：
// · 人声嘈杂：一段噪声过几个「元音」滤波器，音量和音色随机起伏，听起来像远处一群人在说话；身边人越多越响。
// · 大车：车轮每转一小段「咕隆」一声（低频闷响），牲口的蹄子「嗒、嗒」；独轮车「咕隆」加偶尔「吱扭」；
//   扁担随步子「吱呀」；小孩跑的碎步声；开关店门「吱——」；主角自己的脚步声。
// · 说话：头顶冒气泡的那句话，离你 12 米以内就用浏览器自带的中文语音念出来（男女老少音高不同）。
//   电脑里没有中文语音的话就只显示气泡，不念。
// 所有声音按位置放在 3D 空间里（左边的车声从左耳出来，越远越小）。
// ---------------------------------------------------------------

import * as THREE from 'three';

export function makeSound() {
  let ctx = null, master = null, on = true, active = false, noise = null, brown = null;
  let murmur = null, lastSpeak = 0, voice = null;
  try { on = localStorage.getItem('hunyuan-sound') !== 'off'; } catch (e) {}

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    noise = ctx.createBuffer(1, len, ctx.sampleRate); brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const a = noise.getChannelData(0), b = brown.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { a[i] = Math.random() * 2 - 1; last = (last + 0.02 * a[i]) / 1.02; b[i] = last * 3.5; }
    // 人声嘈杂：噪声 → 三个随机游走的共振峰 → 音量起伏
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(master);
    const forms = [500, 1100, 2400].map(f => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6; const g = ctx.createGain(); g.gain.value = 0.5; src.connect(bp); bp.connect(g); g.connect(out); return { bp, g, base: f }; });
    // 底下一层很轻的风声/远处的嘈杂
    const bed = ctx.createBufferSource(); bed.buffer = brown; bed.loop = true; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    const bedG = ctx.createGain(); bedG.gain.value = 0.05; bed.connect(lp); lp.connect(bedG); bedG.connect(master);
    src.start(); bed.start();
    murmur = { out, forms, t: 0, level: 0 };
    pickVoice(); if (window.speechSynthesis) speechSynthesis.onvoiceschanged = pickVoice;
  }
  function pickVoice() { try { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null; } catch (e) {} }

  // 放在 (x,y,z) 的一个声源出口
  function at(p, vol = 1) {
    const g = ctx.createGain(); g.gain.value = vol;
    const pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 2.5; pan.rolloffFactor = 1.4; pan.maxDistance = 60;
    if (pan.positionX) { pan.positionX.value = p.x; pan.positionY.value = p.y; pan.positionZ.value = p.z; } else pan.setPosition(p.x, p.y, p.z);
    g.connect(pan); pan.connect(master); return g;
  }
  // 一小段滤过波的噪声（敲击、摩擦）
  function burst(dest, { buf = noise, type = 'bandpass', f = 1000, q = 1, dur = 0.08, vol = 0.5, attack = 0.004, t = 0, glide = 0 }) {
    const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); const t0 = ctx.currentTime + t;
    if (glide) fl.frequency.linearRampToValueAtTime(f + glide, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05);
  }
  function tone(dest, { type = 'sine', f = 200, f2 = f, dur = 0.1, vol = 0.3, t = 0, filter = 0, q = 4 }) {
    const o = ctx.createOscillator(); o.type = type; const t0 = ctx.currentTime + t;
    o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f2, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    if (filter) { const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = filter; fl.Q.value = q; o.connect(fl); fl.connect(g); } else o.connect(g);
    g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  }

  const S = {
    thud: (p, v = 1) => { const d = at(p, v); burst(d, { buf: brown, type: 'lowpass', f: 160, dur: 0.16, vol: 0.9 }); tone(d, { f: 70, f2: 45, dur: 0.12, vol: 0.35 }); },          // 车轮咕隆
    clop: (p, v = 1, hi = 1) => { const d = at(p, v); burst(d, { f: 1700 * hi, q: 5, dur: 0.035, vol: 0.5 }); burst(d, { f: 650 * hi, q: 3, dur: 0.06, vol: 0.4, t: 0.008 }); },  // 马蹄
    squeak: (p, v = 1) => { const d = at(p, v * 0.5); tone(d, { type: 'triangle', f: 950 + Math.random() * 200, f2: 1350, dur: 0.14, vol: 0.12, filter: 1200, q: 2 }); },              // 独轮车吱扭
    creak: (p, v = 1, hi = 1) => { const d = at(p, v * 0.6); tone(d, { type: 'sawtooth', f: 170 * hi, f2: 230 * hi, dur: 0.22, vol: 0.18, filter: 900, q: 9 }); },          // 扁担吱呀
    patter: (p, v = 1) => { const d = at(p, v * 0.5); burst(d, { f: 900, q: 1.2, dur: 0.035, vol: 0.25 }); },                                                            // 碎步
    door: p => { const d = at(p, 1); tone(d, { type: 'sawtooth', f: 260, f2: 160, dur: 0.75, vol: 0.12, filter: 700, q: 12 }); burst(d, { buf: brown, type: 'lowpass', f: 300, dur: 0.15, vol: 0.4, t: 0.7 }); },
    step: (v = 1) => { const d = ctx.createGain(); d.gain.value = v; d.connect(master); burst(d, { f: 320, q: 1, dur: 0.07, vol: 0.35 }); burst(d, { f: 2600, q: 2, dur: 0.02, vol: 0.08 }); },
  };

  return {
    get on() { return on; },
    unlock() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggle() { on = !on; try { localStorage.setItem('hunyuan-sound', on ? 'on' : 'off'); } catch (e) {} if (!on && window.speechSynthesis) speechSynthesis.cancel(); return on; },
    door(p) { if (ctx && on && active) S.door(p); },
    step(run) { if (ctx && on && active) S.step(run ? 0.7 : 0.5); },
    // 有人说话（npcs.js 的气泡）：近处的念出来
    say(a, text, listener) {
      if (!on || !active || !window.speechSynthesis || !voice || !listener) return;
      const d = a.group.position.distanceTo(listener); if (d > 12) return;
      const now = performance.now(); if (now - lastSpeak < 1800 || speechSynthesis.speaking) return; lastSpeak = now;
      const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang;
      const kid = a.kind === 'kid', fem = a.body && a.body.sex === 'F';
      u.pitch = kid ? 1.8 : fem ? 1.3 + Math.random() * 0.2 : 0.75 + Math.random() * 0.25; u.rate = kid ? 1.25 : 1.05;
      u.volume = Math.max(0.15, Math.min(1, 1.15 - d / 12)); speechSynthesis.speak(u);
    },
    // 每帧：耳朵跟着镜头；附近的车、人按走过的路程发声
    update(dt, camera, actors, walking, ear) {
      active = walking; if (!ctx) return;
      master.gain.setTargetAtTime(on && walking ? 0.9 : 0, ctx.currentTime, 0.3);
      if (!on || !walking) return;
      const L = ctx.listener, p = camera.position, f = camera.getWorldDirection(_v);
      if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
      else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
      let crowd = 0;
      for (const a of actors) {
        const q = a.group.position, d2 = (q.x - ear.x) ** 2 + (q.z - ear.z) ** 2;
        if (d2 > 30 * 30) { a._snd = null; continue; }
        if (d2 < 18 * 18 && a.kind !== 'cart') crowd++;
        const s = a._snd || (a._snd = { roll: a.roll, k: 0 });
        const moved = a.roll - s.roll; if (moved <= 0) continue;
        const pos = _p.set(q.x, q.y + 0.5, q.z);
        if (a.kind === 'cart') {
          s.w = (s.w || 0) + moved; s.h = (s.h || 0) + moved;
          if (s.w > 0.85) { s.w = Math.random() * 0.2; S.thud(pos, 1); }
          if (s.h > 0.42) { s.h = 0; s.k++; const big = a.idx % 2 === 0; S.clop(_p2.set(q.x + Math.sin(a.yaw) * 1.5, q.y + 0.3, q.z + Math.cos(a.yaw) * 1.5), big ? 0.9 : 0.7, (big ? 0.9 : 1.15) * (s.k % 2 ? 1 : 0.85)); }
        } else if (a.kind === 'barrow') {
          s.w = (s.w || 0) + moved; if (s.w > 0.55) { s.w = 0; S.thud(pos, 0.45); if (Math.random() < 0.35) S.squeak(pos); }
        } else if (a.kind === 'pole') {
          s.w = (s.w || 0) + moved; if (s.w > 0.7) { s.w = 0; s.k++; S.creak(pos, 1, s.k % 2 ? 1 : 1.12); }
        } else if (a.kind === 'kid' || a.kind === 'runner') {
          s.w = (s.w || 0) + moved; if (s.w > 0.55) { s.w = 0; S.patter(pos, a.kind === 'kid' ? 0.6 : 0.9); }
        }
        s.roll = a.roll;
      }
      // 人声嘈杂：身边人越多越响，共振峰每隔一会儿随机换一下（像不同的人在说不同的字）
      const m = murmur; m.level += ((Math.min(1, crowd / 14) * 0.5 + 0.04) - m.level) * Math.min(1, dt * 1.5);
      m.t -= dt;
      if (m.t < 0) {
        m.t = 0.08 + Math.random() * 0.14; const now = ctx.currentTime;
        for (const fm of m.forms) { fm.bp.frequency.setTargetAtTime(fm.base * (0.75 + Math.random() * 0.6), now, 0.05); fm.g.gain.setTargetAtTime(0.2 + Math.random() * 0.8, now, 0.04); }
        m.out.gain.setTargetAtTime(m.level * (0.55 + Math.random() * 0.45), now, 0.06);
      }
    },
  };
}
const _v = new THREE.Vector3();
const _p = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
const _p2 = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
