// Optional diagnostics: no extra animation loop, scene traversal or renderer mutations.
export const monitorRequested = search => new URLSearchParams(search).get('perf') === '1';
export function isMonitorShortcut(e) {
  return e.code === 'KeyP' && e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.repeat &&
    !e.target?.isContentEditable && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName);
}
export function frameSummary(values) {
  if (!values.length) return null;
  const sorted = Array.from(values).sort((a, b) => a - b);
  const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  return { fps: 1000 / mean, mean, p95: sorted[Math.ceil(sorted.length * .95) - 1] };
}
export function createPerformanceMonitor({ renderer, readState, document: doc = document, window: win = window }) {
  let enabled = false, panel = null, previous = null, refreshed = null, count = 0, cursor = 0;
  const samples = new Float64Array(300); // bounded rolling window, allocated once
  function reset() { previous = refreshed = null; count = cursor = 0; }
  function setEnabled(value) {
    enabled = value; reset();
    if (enabled && !panel) {
      panel = doc.createElement('pre');
      panel.id = 'performance-monitor';
      panel.setAttribute('aria-label', 'Performance Monitor');
      panel.style.cssText = 'position:fixed;top:8px;right:8px;z-index:10000;margin:0;padding:10px;background:#101820e8;color:#e7ffed;font:12px/1.5 monospace;pointer-events:none;max-width:calc(100vw - 36px);white-space:pre-wrap';
      doc.body.appendChild(panel);
    }
    if (panel) { panel.hidden = !enabled; panel.textContent = 'Performance Monitor · 等待采样…'; }
  }
  function keydown(e) { if (isMonitorShortcut(e)) { e.preventDefault(); setEnabled(!enabled); } }
  function visibility() { reset(); }
  win.addEventListener('keydown', keydown);
  doc.addEventListener('visibilitychange', visibility);
  setEnabled(monitorRequested(win.location.search));
  return {
    setEnabled,
    // Call after the existing render, including lighting preview renders.
    frame(now) {
      if (!enabled) return;
      if (doc.hidden) { reset(); return; }
      if (previous !== null && now > previous) {
        samples[cursor] = now - previous; cursor = (cursor + 1) % samples.length;
        count = Math.min(count + 1, samples.length);
      }
      previous = now;
      if (refreshed !== null && now - refreshed < 1000) return;
      refreshed = now;
      const stats = frameSummary(samples.subarray(0, count));
      const state = readState(), info = renderer.info;
      const session = renderer.xr.getSession();
      const layer = session?.renderState?.baseLayer;
      const canvas = renderer.domElement;
      panel.textContent = [
        'Performance Monitor · Alt+Shift+P',
        stats ? 'FPS ' + stats.fps.toFixed(1) + ' | 帧间隔 ' + stats.mean.toFixed(2) + ' ms | p95 ' + stats.p95.toFixed(2) + ' ms' : 'FPS / 帧间隔 / p95：等待采样',
        'Draw calls ' + info.render.calls + ' | Triangles ' + info.render.triangles,
        'Geometries ' + info.memory.geometries + ' | Textures ' + info.memory.textures,
        '画布 ' + canvas.width + '×' + canvas.height + ' | 像素比 ' + renderer.getPixelRatio().toFixed(2),
        'XR ' + (renderer.xr.isPresenting ? '会话中' : renderer.xr.enabled ? '已启用，未进入' : '未启用') + (layer ? ' | 帧缓冲 ' + layer.framebufferWidth + '×' + layer.framebufferHeight : ''),
        '古建 ' + state.ready + '/' + state.total + ' | 加载中 ' + state.loading + ' | 失败 ' + state.failed,
        '古建最近加载 ' + (state.lastLoadMs == null ? '—' : state.lastLoadMs.toFixed(0) + ' ms') + ' | 启动至今 ' + (state.elapsedMs / 1000).toFixed(1) + ' s',
        'NPC ' + state.npcVisible + '/' + state.npcTotal + ' 可见 | ' + (state.npcShown ? '显示' : '隐藏'),
      ].join('\n');
    },
    pause: reset,
    dispose() { win.removeEventListener('keydown', keydown); doc.removeEventListener('visibilitychange', visibility); panel?.remove(); enabled = false; },
  };
}
