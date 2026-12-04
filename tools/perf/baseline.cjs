// Giai đoạn 0 (brief nâng cấp) — đo baseline bằng Playwright trên bản build production (`npm run build && npm run preview`).
// Trình tự: trang bìa (LCP/CLS/INP) → vào sảnh, đứng yên 5 s đo FPS → phòng 01 (5 s) → phòng 07 (5 s).
// Ghi mọi request theo giai đoạn (tên, dung lượng, thời điểm) để biết cái gì tải lúc đầu.
// Chạy:  npm run build && npx vite preview --port 4173 --strictPort
//        npm run perf:baseline            (URL=..., OUT=perf-baseline.json, GPU=swiftshader|host)
// LƯU Ý: chạy headless trên SwiftShader (CPU) thì FPS KHÔNG đại diện cho GPU thật. Muốn số đo UHD 620 phải chạy
// trên chính máy đó với GPU=host (Chrome dùng GPU thật, có cửa sổ).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = process.env.URL || 'http://127.0.0.1:4173/';
const OUT = process.env.OUT || 'docs/perf/perf-baseline.json';
const GPU = process.env.GPU || 'swiftshader';
const STAND_MS = +(process.env.STAND_MS || 5000);
const VIEW = { width: +(process.env.W || 1920), height: +(process.env.H || 1080) };
const ARGS = GPU === 'host'
  ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization']
  : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

const withDebug = (u) => u + (u.includes('?') ? '&' : '?') + 'debug=1';

(async () => {
  const browser = await chromium.launch({ args: ARGS, headless: GPU !== 'host' });
  const ctx = await browser.newContext({ viewport: VIEW });
  const page = await ctx.newPage();
  const t0 = Date.now();
  let phase = 'cover';
  const requests = [];
  const consoleMsgs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleMsgs.push({ phase, type: m.type(), text: m.text().slice(0, 300) }); });
  page.on('pageerror', (e) => consoleMsgs.push({ phase, type: 'pageerror', text: String(e.message).slice(0, 300) }));
  page.on('requestfinished', async (req) => {
    let bytes = null;
    try { const s = await req.sizes(); bytes = s.responseBodySize; } catch { /* bỏ qua */ }
    const u = new globalThis.URL(req.url());
    requests.push({ phase, ms: Date.now() - t0, type: req.resourceType(), path: decodeURIComponent(u.pathname), bytes });
  });

  // Web vitals cơ bản bằng PerformanceObserver (buffered) — không cần thư viện ngoài.
  await page.addInitScript(() => {
    const v = { lcp: null, lcpEl: null, cls: 0, inp: 0, interactions: 0, fcp: null };
    window.__vitals = v;
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { v.lcp = e.startTime; v.lcpEl = e.element ? (e.element.id || e.element.tagName) : (e.url || null); } })
        .observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value; })
        .observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) { v.interactions++; v.inp = Math.max(v.inp, e.duration); } })
        .observe({ type: 'event', buffered: true, durationThreshold: 16 });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') v.fcp = e.startTime; })
        .observe({ type: 'paint', buffered: true });
    } catch { /* trình duyệt không hỗ trợ */ }
  });

  const waitLoad = () => page.waitForTimeout(500)
    .then(() => page.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));

  async function stand(label) {
    await page.evaluate(() => window.rotundaDebugReset && window.rotundaDebugReset());
    const start = Date.now();
    await page.waitForTimeout(STAND_MS);
    const s = await page.evaluate(() => (window.rotundaDebugStats ? window.rotundaDebugStats() : null));
    const diag = await page.evaluate(() => { try { const d = window.rotundaDiagnostics?.(); return d ? { zone: d.zone, mode: d.sceneMode } : null; } catch { return null; } });
    return { label, standMs: Date.now() - start, ...s, diag };
  }

  // 1) Trang bìa
  const navStart = Date.now();
  await page.goto(withDebug(URL), { waitUntil: 'load' });
  const loadMs = Date.now() - navStart;
  await page.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 300000 }).catch(() => {});
  const coverReadyMs = Date.now() - navStart;
  await page.waitForTimeout(1000);
  const coverVitals = await page.evaluate(() => ({ ...window.__vitals }));
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { ttfb: n.responseStart, domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd } : null; });

  // 2) Vào sảnh (click thật → tính INP cho lượt tương tác này)
  phase = 'hall';
  const hallStart = Date.now();
  await page.click('#enterBtn');
  await waitLoad();
  const hallLoadMs = Date.now() - hallStart;
  await page.waitForTimeout(1500);
  const afterEnterVitals = await page.evaluate(() => ({ ...window.__vitals }));
  const hall = await stand('hall');

  // 3) Phòng 01 và 07
  const rooms = [];
  for (const n of [1, 7]) {
    phase = 'room-' + String(n).padStart(2, '0');
    const s0 = Date.now();
    await page.evaluate((k) => window.rotundaLearning.act.room(k), n);
    await waitLoad();
    const loadMs2 = Date.now() - s0;
    await page.waitForTimeout(1500);
    rooms.push({ room: n, loadMs: loadMs2, ...(await stand(phase)) });
  }

  // Tổng hợp request theo giai đoạn
  const byPhase = {};
  for (const r of requests) {
    const b = (byPhase[r.phase] ||= { count: 0, bytes: 0 });
    b.count++; b.bytes += r.bytes || 0;
  }
  for (const k of Object.keys(byPhase)) byPhase[k].MB = +(byPhase[k].bytes / 1048576).toFixed(2);

  const out = {
    when: new Date().toISOString(),
    url: URL,
    gpu: GPU,
    gpuNote: GPU === 'host' ? 'GPU thật của máy chạy script' : 'SwiftShader (CPU) — FPS KHÔNG đại diện cho GPU tích hợp thật',
    viewport: VIEW,
    userAgent: await page.evaluate(() => navigator.userAgent),
    webgl: await page.evaluate(() => { try { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch { return null; } }),
    cover: { loadEventMs: loadMs, readyMs: coverReadyMs, navigation: nav, vitals: coverVitals },
    enterHall: { loadMs: hallLoadMs, inpAfterClick: afterEnterVitals.inp, interactions: afterEnterVitals.interactions },
    hall,
    rooms,
    requestsByPhase: byPhase,
    requests: requests.sort((a, b) => a.ms - b.ms),
    console: consoleMsgs,
  };
  fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  console.log(JSON.stringify({ cover: out.cover.vitals, hall: { fps: hall.fpsSinceReset, frameMs: hall.frameMs, calls: hall.calls, triangles: hall.triangles }, rooms: rooms.map((r) => ({ room: r.room, fps: r.fpsSinceReset, calls: r.calls, triangles: r.triangles })), requestsByPhase: byPhase }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
