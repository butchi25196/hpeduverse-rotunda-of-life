// Giai đoạn 0 (brief nâng cấp): overlay đo hiệu năng, chỉ bật bằng `?debug=1`.
// Đo FPS và frame time (p50/p95) bằng vòng requestAnimationFrame độc lập, đọc renderer.info qua window.rotundaPerf()
// (đã có sẵn trong v5-app.js), JS heap (performance.memory, chỉ Chromium) và quality tier.
// Không thay đổi vòng render của ứng dụng; không chạy khi không có `?debug=1`.
// Số liệu cũng mở cho script đo: window.rotundaDebugStats() và window.rotundaDebugReset().

const WINDOW = 240; // số khung gần nhất dùng để tính p50/p95

export function initDebugOverlay() {
  const el = document.createElement('div');
  el.id = 'debugOverlay';
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = [
    'position:fixed', 'top:8px', 'left:50%', 'transform:translateX(-50%)', 'z-index:99999',
    'font:12px/1.35 ui-monospace,Consolas,monospace', 'color:#e8f3ff', 'background:rgba(8,16,32,.82)',
    'padding:6px 10px', 'border-radius:6px', 'pointer-events:none', 'white-space:pre', 'min-width:300px',
  ].join(';');
  document.body.appendChild(el);

  let frames = [];
  let last = performance.now();
  let total = 0; // tổng số khung từ lần reset
  let since = last;

  const pct = (arr, p) => {
    if (!arr.length) return 0;
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(p * s.length))];
  };

  function stats() {
    const perf = typeof window.rotundaPerf === 'function' ? safe(window.rotundaPerf) : null;
    const now = performance.now();
    const mem = performance.memory;
    return {
      fps: frames.length ? +(1000 / avg(frames)).toFixed(1) : 0,
      fpsSinceReset: now > since ? +((total * 1000) / (now - since)).toFixed(1) : 0,
      frameMs: { p50: +pct(frames, 0.5).toFixed(2), p95: +pct(frames, 0.95).toFixed(2), max: +Math.max(0, ...frames).toFixed(2) },
      samples: frames.length,
      calls: perf?.calls ?? null,
      triangles: perf?.triangles ?? null,
      textures: perf?.textures ?? null,
      geometries: perf?.geometries ?? null,
      programs: perf?.programs ?? null,
      heapMB: mem ? +(mem.usedJSHeapSize / 1048576).toFixed(1) : null,
      tier: perf?.tier ?? null,
      pixelRatio: perf?.pixelRatio ?? null,
      size: perf?.size ?? null,
      zone: perf?.zone ?? null,
    };
  }

  window.rotundaDebugStats = stats;
  window.rotundaDebugReset = () => { frames = []; total = 0; since = performance.now(); last = since; };

  let paint = 0;
  function tick(t) {
    const dt = t - last;
    last = t;
    if (dt > 0 && dt < 2000) { frames.push(dt); total++; if (frames.length > WINDOW) frames.shift(); }
    if (t - paint > 500) {
      paint = t;
      const s = stats();
      el.textContent =
        `FPS ${s.fps}  ·  frame p50 ${s.frameMs.p50} ms  p95 ${s.frameMs.p95} ms\n` +
        `calls ${s.calls ?? '–'}  tris ${fmt(s.triangles)}  tex ${s.textures ?? '–'}  geo ${s.geometries ?? '–'}  prog ${s.programs ?? '–'}\n` +
        `heap ${s.heapMB ?? 'n/a'} MB  ·  tier ${s.tier ?? '–'}  ·  dpr ${s.pixelRatio ?? '–'}  ·  zone ${s.zone ?? '–'}`;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function avg(a) { return a.reduce((x, y) => x + y, 0) / a.length; }
function fmt(n) { return n == null ? '–' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n); }
function safe(f) { try { return f(); } catch { return null; } }

export function debugRequested() {
  try { return new URLSearchParams(location.search).get('debug') === '1'; } catch { return false; }
}
