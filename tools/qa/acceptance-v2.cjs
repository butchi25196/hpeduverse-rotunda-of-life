// Ảnh nghiệm thu Master Directive V2.0 (mục 40): cùng vị trí camera, độ phân giải, điều kiện ánh sáng cho ảnh trước/sau.
// Chạy: npx vite build && npx vite preview --port 4173, rồi `node tools/qa/acceptance-v2.cjs <thư-mục-ra> [before|after]`.
// Ảnh có tiến độ giả lập ghi "QA FIXTURE" trong tên file; dữ liệu giả chỉ nằm trong localStorage của trình duyệt kiểm thử.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = (process.argv[2] || 'docs/qa/v2').replace(/\/$/, '') + '/';
const TAG = process.argv[3] || 'after';
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const want = (k) => !ONLY.length || ONLY.includes(k);
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
fs.mkdirSync(OUT, { recursive: true });

async function boot(b, { w = 1600, h = 900, progress = 0, legacy = null, lights = { spots: true, skylight: true } } = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.addInitScript(([n, lg, li]) => {
    if (sessionStorage.getItem('seeded')) return;
    const s = {}; for (let i = 0; i < n; i++) s[i] = true;
    localStorage.setItem('rotunda-learning-v1-progress', JSON.stringify(s));
    if (lg) localStorage.setItem('rotunda-legacy-v1', JSON.stringify(lg)); else localStorage.removeItem('rotunda-legacy-v1');
    localStorage.setItem('rotunda-lights-v1', JSON.stringify(li));
    sessionStorage.setItem('seeded', '1');
  }, [progress, legacy, lights]);
  await p.goto(URL);
  await p.waitForFunction(() => window.rotundaLobby?.().state === 'done', null, { timeout: 180000 }).catch(() => {});
  await p.click('#enterBtn');
  await waitLoad(p);
  await p.waitForFunction(() => { const h = window.rotundaHall?.(); return h && h.loaded.length + h.failed.length >= h.jobs; }, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2500);
  return p;
}
const waitLoad = (p) => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));
const pose = (p, o) => p.evaluate((o) => window.rotundaSetPose({ y: 2.1, pitch: 0, ...o }), o);
const shot = async (p, n, opt = {}) => { await p.waitForTimeout(opt.wait ?? 2200); await p.screenshot({ path: `${OUT}${n}-${TAG}.jpg`, quality: 82, type: 'jpeg', ...(opt.clip ? { clip: opt.clip } : {}) }); console.log(n); };
const room = async (p, i) => { await p.evaluate((i) => window.rotundaLearning.act.room(i), i); await waitLoad(p); await p.evaluate(() => window.rotundaExhibits?.()).catch(() => {}); await p.waitForTimeout(3500); };

(async () => {
  const b = await chromium.launch({ args: ARGS });
  if (want('hud')) for (const [w, h] of [[1366, 768], [1600, 900], [1920, 1080]]) {
    const p = await boot(b, { w, h });
    await pose(p, { x: 0, z: 11.5, yaw: 0, pitch: 0.12 });
    await shot(p, `01-hud-${w}`);
    if (w === 1600) {
      await p.click('#navToggle'); await shot(p, '02-navigation-open', { wait: 900 });
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
      const m = await p.$('#museumMap'); const bb = m && await m.boundingBox(); if (bb) { await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}03-minimap-${TAG}.jpg`, type: 'jpeg', quality: 90, clip: bb, timeout: 120000 }); } // clip: bản đồ cập nhật mũi tên liên tục nên element.screenshot không chờ được 'stable'
      await p.click('#railToggle').catch(() => {}); await shot(p, '04-rail-collapsed', { wait: 900 }); await p.click('#railToggle').catch(() => {});
      // Sảnh nhìn về vị trí cổng My Museum cũ (góc 345°, r 13,2 m)
      const a = -Math.PI / 12; await pose(p, { x: 5.2 * Math.sin(a), z: 5.2 * Math.cos(a), yaw: Math.PI - a, pitch: 0.06 });
      await shot(p, '05-hall-portal-area');
      // Bốn tổ hợp đèn/giếng trời cùng một góc nhìn
      await pose(p, { x: 0, z: 13.5, yaw: 0, pitch: 0.2 });
      for (const [s, k] of [[1, 1], [1, 0], [0, 1], [0, 0]]) {
        await p.evaluate(([s, k]) => { const c = window.rotundaLights(); if (c.spots !== !!s) document.getElementById('spotsToggle').click(); if (window.rotundaLights().skylight !== !!k) document.getElementById('skylightToggle').click(); }, [s, k]);
        await shot(p, `06-hall-lights-${s ? 'on' : 'off'}-sky-${k ? 'open' : 'closed'}`);
      }
      await p.evaluate(() => { if (!window.rotundaLights().spots) document.getElementById('spotsToggle').click(); if (!window.rotundaLights().skylight) document.getElementById('skylightToggle').click(); });
      // Đèn sàn quanh bệ, cận cảnh
      await pose(p, { x: 4.5, z: 9.5, yaw: -0.45, pitch: -0.12 }); await shot(p, '07-hall-floor-uplights');
      await pose(p, { x: 0, z: 14.8, yaw: Math.PI * 0.75, pitch: 0.25 }); await shot(p, '08-hall-sconces');
      // V2.0 sảnh 00: tủ kính tiêu bản (Bọ ba thùy, giữa cổng 01–02)
      await pose(p, { x: 6.2, z: 6.2, yaw: -Math.PI * 0.75, pitch: -0.18 }); await shot(p, '09-hall-vitrine');
      // My Museum (Web UI, không di chuyển camera) + Legacy
      await pose(p, { x: 0, z: 11.5, yaw: 0, pitch: 0.12 });
      await p.click('#hudMuseum'); await shot(p, '12-my-museum-overview', { wait: 900 });
      await p.click('[data-tab=legacy]'); await shot(p, '13-my-museum-legacy', { wait: 900 });
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      // PaleoDex: mặc định phục dựng + so sánh người 1,80 m
      await p.evaluate(() => window.rotundaLearning.act.species('trex'));
      await p.waitForFunction(() => window.rotundaViewer?.()?.[0]?.loaded, null, { timeout: 240000 }).catch(() => {});
      await shot(p, '14-paleodex-default', { wait: 1500 });
      await p.check('.hp-viewer-compare input').catch(() => {});
      await p.waitForFunction(() => window.rotundaViewer?.()?.[0]?.compare?.human, null, { timeout: 120000 }).catch(() => {});
      await shot(p, '15-paleodex-compare', { wait: 1500 });
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      if (want('rooms')) for (let i = 1; i <= 11; i++) {
        await room(p, i);
        await shot(p, `10-room${String(i).padStart(2, '0')}-entry`);
        const lt = await p.evaluate(() => window.rotundaLightAudit?.() ?? null);
        if (lt) fs.writeFileSync(`${OUT}lights-room${String(i).padStart(2, '0')}-${TAG}.json`, JSON.stringify(lt, null, 1));
        if (i === 7) {
          await p.evaluate(() => document.getElementById('spotsToggle').click()); await shot(p, '11-room07-lights-off');
          await p.evaluate(() => document.getElementById('spotsToggle').click()); await p.waitForTimeout(300);
        }
      }
      await p.evaluate(() => window.rotundaLearning.act.hall()); await waitLoad(p); await p.waitForTimeout(2500);
      const lt = await p.evaluate(() => window.rotundaLightAudit?.() ?? null);
      if (lt) fs.writeFileSync(`${OUT}lights-hall-${TAG}.json`, JSON.stringify(lt, null, 1));
    }
    await p.close();
  }
  await b.close();
})();
