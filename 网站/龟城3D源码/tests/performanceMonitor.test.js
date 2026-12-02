import test from 'node:test';
import assert from 'node:assert/strict';
import { monitorRequested, isMonitorShortcut, frameSummary, createPerformanceMonitor } from '../src/performanceMonitor.js';
function fixture(search = '') {
  const listeners = new Map(), nodes = [];
  const host = { addEventListener: (k,v) => listeners.set(k,v), removeEventListener: k => listeners.delete(k) };
  const doc = { ...host, hidden: false, body: { appendChild: n => nodes.push(n) }, createElement: () => ({ style: {}, setAttribute() {}, remove() { nodes.pop(); } }) };
  let reads = 0;
  const renderer = { info: {render: {calls: 12, triangles: 34}, memory: {geometries: 56, textures: 78}}, domElement: {width: 800, height: 600}, getPixelRatio: () => 1.25, xr: { enabled: true, isPresenting: false, getSession: () => null } };
  const monitor = createPerformanceMonitor({renderer, document: doc, window: {...host, location: {search}}, readState: () => { reads++; return {ready: 2, total: 5, loading: 1, failed: 1, lastLoadMs: 42, elapsedMs: 2000, npcVisible: 3, npcTotal: 7, npcShown: true}; }});
  return {monitor, doc, renderer, listeners, nodes, reads: () => reads};
}
test('URL opt in is explicit; shortcut ignores editing and repeats', () => {
  for (const q of ['', '?perf=0', '?perf=false', '?performance=1']) assert.equal(monitorRequested(q), false);
  assert.equal(monitorRequested('?perf=1'), true);
  const e = {code:'KeyP', altKey:true, shiftKey:true};
  assert.equal(isMonitorShortcut(e), true);
  for (const more of [{repeat:true}, {ctrlKey:true}, {target:{tagName:'INPUT'}}, {target:{isContentEditable:true}}]) assert.equal(isMonitorShortcut({...e,...more}), false);
});
test('mean FPS and nearest rank p95 include long frames', () => {
  assert.equal(frameSummary([]), null);
  const s = frameSummary([...Array(18).fill(10), 100, 1000]);
  assert.equal(s.p95,100); assert.equal(s.mean,64); assert.equal(s.fps,1000/64);
});
test('disabled monitor does no state reads or DOM allocation', () => {
  const f=fixture(); for(let n=0;n<100;n++) f.monitor.frame(n*16);
  assert.equal(f.reads(),0); assert.equal(f.nodes.length,0);
  f.listeners.get('keydown')({code:'KeyP',altKey:true,shiftKey:true,preventDefault(){}});
  f.monitor.frame(1600); assert.equal(f.reads(),1);
  f.monitor.setEnabled(false); f.monitor.frame(3000); assert.equal(f.reads(),1); assert.equal(f.nodes[0].hidden,true);
  f.monitor.dispose(); assert.equal(f.listeners.size,0); assert.equal(f.nodes.length,0);
});
test('refresh is limited to 1 Hz and reports renderer, progress, NPC and XR', () => {
  const f=fixture('?perf=1');f.monitor.frame(0);
  for(let n=1;n<100;n++) f.monitor.frame(n*10);
  assert.equal(f.reads(),1);f.monitor.frame(1000);assert.equal(f.reads(),2);
  for(const text of ['Draw calls 12','Triangles 34','Geometries 56','Textures 78','800×600','1.25','2/5','加载中 1','失败 1','42 ms','3/7','p95 10.00']) assert.ok(f.nodes[0].textContent.includes(text),text);
  f.renderer.xr.isPresenting=true;f.renderer.xr.getSession=()=>({renderState:{baseLayer:{framebufferWidth:2000,framebufferHeight:1000}}});f.monitor.frame(2000);
  assert.match(f.nodes[0].textContent,/会话中.*2000×1000/);
});
test('visibility, pause and toggling discard stale frame intervals; sample window is bounded', () => {
  const f=fixture('?perf=1');for(let n=0;n<400;n++) f.monitor.frame(n*10);
  f.monitor.frame(4000);assert.match(f.nodes[0].textContent,/p95 10.00/);
  f.doc.hidden=true;f.monitor.frame(5000);f.doc.hidden=false;f.listeners.get('visibilitychange')();
  f.monitor.frame(10000);assert.match(f.nodes[0].textContent,/等待采样/);
  f.monitor.frame(10010);f.monitor.pause();f.monitor.frame(20000);assert.match(f.nodes[0].textContent,/等待采样/);
  f.monitor.setEnabled(false);f.monitor.setEnabled(true);f.monitor.frame(30000);assert.match(f.nodes[0].textContent,/等待采样/);
});
