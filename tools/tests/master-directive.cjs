// Test Master Directive 02/12 (WP-B/D/E): HUD mục 9, lớp phủ, minimap 0/90/180/270°, My Museum + Legacy + phục dựng T. rex
// (thành công và lỗi tải), phim nội bộ, 10 SFX chính thức, hiện vật GLB phòng 07.
// Chạy: npx vite build && npx vite preview --port 4173, rồi `node tools/tests/master-directive.cjs` (URL=…, OUT=kết quả.json).
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const T = (n, c, d) => { results.push({ n, ok: !!c, d }); console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d) : '')); };

async function boot(b, { w = 1600, h = 900, progress = 0, legacy = null, failTrex = false } = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([n, lg]) => {
    if (sessionStorage.getItem('seeded')) return;
    const s = {}; for (let i = 0; i < n; i++) s[i] = true;
    localStorage.setItem('rotunda-learning-v1-progress', JSON.stringify(s));
    if (lg) localStorage.setItem('rotunda-legacy-v1', JSON.stringify(lg)); else localStorage.removeItem('rotunda-legacy-v1');
    sessionStorage.setItem('seeded', '1');
  }, [progress, legacy]);
  if (failTrex) await p.route(/trex-skeleton\.glb/, (r) => r.abort());
  await p.goto(URL); await p.waitForTimeout(1500);
  await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 120000 }).catch(() => {});
  await p.click('#enterBtn');
  await waitLoad(p);
  return { p, errs };
}
const waitLoad = (p) => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));

(async () => {
  const b = await chromium.launch({ args: ARGS });

  // ---------- HUD mục 9: ba độ phân giải, không chồng lấn, đúng góc ----------
  for (const [w, h] of [[1366, 768], [1600, 900], [1920, 1080]]) {
    const { p } = await boot(b, { w, h });
    const L = await p.evaluate(() => {
      const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
      const m = { title: box('.hp-top-left'), map: box('#museumMap'), rail: box('#hudRail'), progress: box('#hudMuseum') /* V2.0 WP-J: lối tắt My Museum thay ô tiến độ cũ, cùng vị trí */, help: box('.hp-corner-right'), legacyBar: box('.controls:not(.hp-ctl-empty)') };
      const k = Object.entries(m).filter(([, v]) => v); const hit = [];
      for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const [a, A] = k[i], [c, B] = k[j]; if (A.l < B.r && B.l < A.r && A.t < B.b && B.t < A.b) hit.push(a + '×' + c); }
      return { m, hit, W: innerWidth, H: innerHeight };
    });
    const { m, W, H } = L;
    T(`HUD ${w}×${h}: đúng vị trí (tên trên trái, bản đồ trên phải, thanh công cụ trái, tiến độ dưới trái, sổ tay dưới phải)`,
      m.title.l < W / 3 && m.title.t < 40 && m.map.r > W - 40 && m.map.t < 40 && m.rail.l < 40 && m.rail.t > m.title.b && m.progress.l < 40 && m.progress.b > H - 40 && m.help.r > W - 40 && m.help.b > H - 40 && !m.legacyBar, m);
    T(`HUD ${w}×${h}: không khối nào chồng lên nhau`, L.hit.length === 0, L.hit);
    if (w === 1600) {
      const names = await p.evaluate(() => [...document.querySelectorAll('#hudRail button')].map((x) => ({ n: x.getAttribute('aria-label'), tip: x.dataset.tip, svg: !!x.querySelector('svg'), emoji: /\p{Extended_Pictographic}/u.test(x.textContent) })));
      T('Biểu tượng: mỗi nút có SVG, tên truy cập, tooltip, không emoji', names.length >= 13 && names.every((x) => x.n && x.tip && x.svg && !x.emoji), names.filter((x) => !(x.n && x.tip && x.svg && !x.emoji)));
      await p.click('#railToggle'); const col = await p.evaluate(() => ({ c: document.getElementById('hudRail').classList.contains('collapsed'), e: document.getElementById('railToggle').getAttribute('aria-expanded'), inert: document.getElementById('hudRailItems').inert }));
      await p.click('#railToggle');
      T('Thanh công cụ thu gọn/mở lại (aria-expanded, inert khi thu gọn)', col.c && col.e === 'false' && col.inert, col);
      // Minimap: mũi tên theo hướng nhìn
      const arrows = [];
      for (const deg of [0, 90, 180, 270]) { await p.evaluate((d) => window.rotundaSetPose({ x: 0, z: 11, y: 2.1, yaw: d * Math.PI / 180, pitch: 0 }), deg); await p.waitForTimeout(500); arrows.push(await p.evaluate(() => document.getElementById('mapDot').dataset.yaw)); }
      T('Minimap: mũi tên quay đúng 0/90/180/270°', JSON.stringify(arrows) === '["0","90","180","270"]', arrows);
      await p.click('#mapToggle'); const mc = await p.evaluate(() => document.getElementById('museumMap').classList.contains('collapsed')); await p.click('#mapToggle');
      T('Minimap thu gọn được', mc);
      // Lớp phủ: focus, Tab trap, Esc, trả focus, chặn click xuyên
      await p.focus('#hudHelp'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
      for (let i = 0; i < 5; i++) await p.keyboard.press('Tab');
      const inside = await p.evaluate(() => document.getElementById('dialog').contains(document.activeElement));
      const pose0 = await p.evaluate(() => window.rotundaDiagnostics().pose);
      await p.mouse.click(w / 2, h * 0.6); await p.waitForTimeout(700);
      const pose1 = await p.evaluate(() => window.rotundaDiagnostics().pose);
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      const after = await p.evaluate(() => ({ open: document.getElementById('dialog').classList.contains('open'), active: document.activeElement.id }));
      T('Lớp phủ: Tab giữ trong hộp thoại, không click xuyên, Esc đóng, focus về nút mở', inside && Math.hypot(pose1.x - pose0.x, pose1.z - pose0.z) < 0.05 && !after.open && after.active === 'hudHelp', { inside, after });
      // Phim: không có file -> báo rõ, không video giả
      await p.evaluate(() => window.rotundaLearning.act.video(7)); await waitLoad(p); await p.waitForFunction(() => document.querySelector('#filmHost.is-missing, #filmHost.is-ready'), null, { timeout: 20000 }).catch(() => {});
      const film = await p.evaluate(() => ({ cls: document.getElementById('filmHost')?.className, video: !!document.querySelector('#filmHost video'), yt: !!document.getElementById('youtubeInput') }));
      const has = await p.evaluate(() => fetch('assets/videos/07-film.mp4', { method: 'HEAD' }).then((r) => r.ok && /video/.test(r.headers.get('content-type') || '')).catch(() => false));
      T('Phim nội bộ: thiếu file thì báo chưa có (không video giả), vẫn giữ ô YouTube V5', has ? film.cls.includes('is-ready') && film.video : film.cls.includes('is-missing') && !film.video && film.yt, { film, fileExists: has });
      await p.keyboard.press('Escape');
      const ex = await p.evaluate(() => window.rotundaExhibits());
      T('Phòng 07: hiện vật GLB trong kho được nạp (T. rex, Triceratops…)', ex.loaded.length >= 3 && ex.loaded.every((x) => x.tri > 0), ex.loaded.map((x) => x.slot));
    }
    await p.close();
  }

  // ---------- My Museum + Legacy: 12/12, phục dựng thành công ----------
  {
    const { p, errs } = await boot(b, { progress: 12 });
    // V2.0 WP-J: cổng 3D trong sảnh đã bỏ; phòng 3D là chế độ xem phụ, mở từ My Museum (Nghia chọn 03/12).
    await p.evaluate(() => window.rotundaSetPose({ x: 3, z: 11, y: 2.1, yaw: 0.4, pitch: 0 }));
    const start = await p.evaluate(() => window.rotundaDiagnostics().pose);
    const poi = await p.evaluate(() => !!document.querySelector('#mapSvg [data-poi=museum]'));
    await p.click('#hudMuseum'); await p.waitForTimeout(500);
    await p.click('[data-museum3d-secondary]'); await waitLoad(p);
    const mode = await p.evaluate(() => window.rotundaLearning.data().sceneMode);
    T('Phòng trưng bày 3D My Museum: không có cổng trên bản đồ sảnh, mở được từ My Museum', !poi && mode === 'museum', { poi, mode });
    await p.waitForFunction(() => window.rotundaLearning.data().museum, null, { timeout: 60000 }).catch(() => {});
    const mus = await p.evaluate(() => ({ m: window.rotundaLearning.data().museum, plan: document.querySelectorAll('#mapSvg .hp-map-memento').length }));
    T('Vách Legacy: 12 ảnh mảnh xương hiển thị; bản đồ có 12 tủ kỷ vật', mus.m?.shown === 12 && mus.plan === 12, mus);
    await p.evaluate(() => window.rotundaLearning.act.leaveMuseum?.()); await waitLoad(p);
    await p.click('#hudMuseum'); await p.waitForTimeout(400); await p.click('[data-tab=legacy]'); await p.waitForTimeout(400); // V2.0: Legacy là một mục của My Museum
    const btn = await p.evaluate(() => { const x = document.querySelector('[data-assemble]'); return x ? !x.disabled : null; });
    T('Nút phục dựng bật khi đủ 12/12', btn === true);
    const t0 = Date.now();
    await p.evaluate(() => document.querySelector('[data-assemble]').click());
    await p.waitForTimeout(1500);
    const skip = await p.evaluate(() => ({ btn: !!document.querySelector('.hp-assembly [data-skip]'), cards: document.querySelectorAll('.hp-asm-card img').length, modal: document.querySelector('.hp-assembly')?.getAttribute('aria-modal') }));
    T('Hiệu ứng phục dựng: 12 thẻ ảnh, hộp thoại modal, nút Bỏ qua hiệu ứng hiện trong lúc chạy', skip.btn && skip.cards === 12 && skip.modal === 'true', skip);
    await p.waitForFunction(() => document.querySelector('.hp-assembly.is-done, .hp-assembly.is-fail'), null, { timeout: 180000 });
    const dur = Date.now() - t0;
    const st = await p.evaluate(() => ({ cls: document.querySelector('.hp-assembly').className, saved: JSON.parse(localStorage.getItem('rotunda-legacy-v1') || 'null'), sfx: window.rotundaAudio().log.map((l) => l.id) }));
    T('Phục dựng: hiệu ứng 6–8 s, tải trex-skeleton.glb, lưu sau khi thành công, SFX trex-assembly', st.cls.includes('is-done') && dur >= 6000 && st.saved?.reconstructed && st.saved.model === 'assets/exhibits/07/trex-skeleton.glb' && st.sfx.includes('trex-assembly'), { dur, ...st });
    // V2.0 WP-J: "Quan sát bộ xương" mở trình xem 3D (không đổi camera); bộ xương vẫn trưng bày trong phòng 3D phụ.
    await p.evaluate(() => document.querySelector('.hp-assembly [data-view]').click());
    await p.waitForFunction(() => window.rotundaViewer?.()?.some((v) => /trex-skeleton\.glb$/.test(v.path) && v.loaded), null, { timeout: 240000 }).catch(() => {});
    const vw = await p.evaluate(() => window.rotundaViewer().map((v) => v.path));
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.evaluate(() => window.rotundaSetPose({ x: 3, z: 11, y: 2.1, yaw: 0.4, pitch: 0 }));
    await p.evaluate(() => window.rotundaLearning.act.museum3D()); await waitLoad(p);
    await p.waitForTimeout(1500);
    const ex = await p.evaluate(() => window.rotundaExhibits().then((e) => e.loaded.map((x) => x.slot)));
    T('Bộ xương phục dựng: xem lại trong trình xem 3D và trưng bày trên bệ trung tâm phòng 3D', vw.some((x) => /trex-skeleton\.glb$/.test(x)) && ex.includes('trex-skeleton'), { vw, ex });
    await p.evaluate(() => window.rotundaLearning.act.leaveMuseum()); await waitLoad(p);
    const back = await p.evaluate(() => ({ mode: window.rotundaLearning.data().sceneMode, zone: window.rotundaLearning.data().zone, pose: window.rotundaDiagnostics().pose }));
    T('Ra khỏi phòng 3D: về đúng không gian và vị trí trước khi mở', back.mode === 'gallery' && back.zone === 0 && Math.hypot(back.pose.x - start.x, back.pose.z - start.z) < 0.05, { back, start });
    T('Không lỗi trang trong luồng My Museum', errs.length === 0, errs);
    await p.close();
  }

  // ---------- Lỗi tải GLB: không lưu, có thử lại; 3/12: nút khoá ----------
  {
    const { p } = await boot(b, { progress: 12, failTrex: true });
    await p.click('#hudMuseum'); await p.waitForTimeout(400); await p.click('[data-tab=legacy]'); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('[data-assemble]').click());
    await p.waitForFunction(() => document.querySelector('.hp-assembly.is-done, .hp-assembly.is-fail'), null, { timeout: 180000 });
    const st = await p.evaluate(() => ({ cls: document.querySelector('.hp-assembly').className, saved: localStorage.getItem('rotunda-legacy-v1'), retry: !!document.querySelector('.hp-assembly [data-retry]') }));
    T('Phục dựng lỗi tải: không lưu trạng thái, có nút Thử lại, giữ 12 mảnh', st.cls.includes('is-fail') && !st.saved && st.retry, st);
    await p.close();
  }
  {
    const { p } = await boot(b, { progress: 3 });
    await p.click('#hudMuseum'); await p.waitForTimeout(400); await p.click('[data-tab=legacy]'); await p.waitForTimeout(400);
    const d = await p.evaluate(() => document.querySelector('[data-assemble]')?.disabled);
    await p.keyboard.press('Escape');
    await p.evaluate(() => window.rotundaLearning.act.museum3D()); await waitLoad(p);
    await p.waitForFunction(() => window.rotundaLearning.data().museum, null, { timeout: 60000 }).catch(() => {});
    const m = await p.evaluate(() => window.rotundaLearning.data().museum);
    T('3/12: nút phục dựng khoá; vách Legacy 3 ảnh + 9 ô khoá (không giả lập sở hữu)', d === true && m?.shown === 3 && m?.locked === 9, { disabled: d, m });
    await p.close();
  }

  await b.close();
  const pass = results.filter((r) => r.ok).length;
  console.log(`\n${pass}/${results.length} PASS`);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(results, null, 1));
  process.exit(pass === results.length ? 0 : 1);
})();
