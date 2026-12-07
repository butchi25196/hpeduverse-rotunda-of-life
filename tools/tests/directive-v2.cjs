// Test Master Directive V2.0 (03/12/2026): My Museum là chức năng Web UI (không cổng trong sảnh), lối tắt HUD n/12,
// biểu tượng tách biệt, đèn L/O độc lập (4 tổ hợp) + kiểm tra từng bộ đèn có ánh sáng thật, PaleoDex mặc định phục dựng
// + trình xem 3D + so sánh người 1,80 m, Legacy bốn trạng thái, tỉ lệ trưng bày, tủ kính sảnh, giao diện di sản, bản đồ.
// Chạy: npx vite build && npx vite preview --port 4173, rồi `node tools/tests/directive-v2.cjs` (URL=…, OUT=kết quả.json).
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const T = (n, c, d) => { results.push({ n, ok: !!c, d }); console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
const waitLoad = (p) => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));

async function boot(b, { progress = 0, legacy = null } = {}) {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([n, lg]) => {
    if (sessionStorage.getItem('seeded')) return;
    const s = {}; const from = n >= 12 ? 0 : 1; for (let i = from; i < from + n; i++) s[i] = true; // 12/12 = không gian 0..11; còn lại bắt đầu từ phòng 01 để kiểm tra cổng bản đồ
    localStorage.setItem('rotunda-learning-v1-progress', JSON.stringify(s));
    localStorage.removeItem('rotunda-lights-v1'); localStorage.removeItem('rotunda-hud-museum-seen');
    if (lg) localStorage.setItem('rotunda-legacy-v1', JSON.stringify(lg)); else localStorage.removeItem('rotunda-legacy-v1');
    sessionStorage.setItem('seeded', '1');
  }, [progress, legacy]);
  await p.goto(URL); await p.waitForTimeout(1500);
  await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 180000 }).catch(() => {});
  await p.click('#enterBtn');
  await waitLoad(p); await p.waitForTimeout(1500);
  return { p, errs };
}
const pose = (p) => p.evaluate(() => { const d = window.rotundaDiagnostics(); return { zone: d.zone, mode: d.sceneMode, ...d.pose }; });
const same = (a, b) => a.zone === b.zone && a.mode === b.mode && ['x', 'z', 'yaw', 'pitch'].every((k) => Math.abs(a[k] - b[k]) < 1e-6);
const audit = (p) => p.evaluate(() => window.rotundaLightAudit());

(async () => {
  const b = await chromium.launch({ args: ARGS });
  const allErrs = [];

  // ---------- WP-J: My Museum là Web UI, không cổng trong sảnh ----------
  {
    const { p, errs } = await boot(b, { progress: 3 });
    const hall = await p.evaluate(() => {
      const names = []; window.rotundaHall?.scene?.traverse?.((o) => names.push(o.name || ''));
      return { poi: [...document.querySelectorAll('#mapSvg [data-poi]')].map((g) => g.dataset.poi), portalText: [...document.querySelectorAll('.hotspot')].map((h) => h.textContent).filter((t) => /Bảo tàng của tôi|My Museum/i.test(t)), portalNames: names.filter((n) => /portal|museum-?gate/i.test(n)) };
    });
    T('Sảnh: không còn cổng/nhãn/điểm bản đồ My Museum', !hall.poi.some((x) => /museum/i.test(x)) && hall.portalText.length === 0 && hall.portalNames.length === 0, hall);
    const chip = await p.evaluate(() => { const c = document.getElementById('hudMuseum'); return c && { label: c.getAttribute('aria-label'), text: document.getElementById('hudMuseumText')?.textContent, icon: c.querySelector('svg')?.dataset.icon || c.querySelector('svg use')?.getAttribute('href') || c.querySelector('svg')?.outerHTML.slice(0, 80) }; });
    T('Lối tắt HUD: "Bảo tàng của tôi — My Museum", đếm 3/12 hồ sơ đạt', chip && /^Bảo tàng của tôi — My Museum/.test(chip.label) && chip.text === '3/12 hồ sơ đạt', chip);
    const before = await pose(p);
    await p.click('#hudMuseum'); await p.waitForTimeout(700);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].filter((t) => t.offsetParent).map((t) => t.textContent.trim()));
    const after = await pose(p);
    T('Mở My Museum không di chuyển camera, không đổi không gian', same(before, after), { before, after });
    T('My Museum có 5 mục: tổng quan, 12 kỷ vật, Legacy, thành tích, chứng nhận', tabs.length === 5, tabs);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    // Số đếm chỉ đến từ hồ sơ đạt, không từ phòng đã ghé
    await p.evaluate(() => window.rotundaLearning.act.room(2)); await waitLoad(p); await p.waitForTimeout(800);
    const n2 = await p.evaluate(() => document.getElementById('hudMuseumText')?.textContent);
    T('Ghé phòng mới không làm tăng số đếm My Museum', n2 === '3/12 hồ sơ đạt', n2);
    // Biểu tượng
    const icons = await p.evaluate(() => ({ reset: document.querySelector('#resetBtn svg')?.innerHTML, sky: document.querySelector('#skylightToggle svg')?.innerHTML, spot: document.querySelector('#spotsToggle svg')?.innerHTML }));
    T('"Về vị trí ban đầu" không dùng chung biểu tượng với "Giếng trời"', icons.reset && icons.sky && icons.reset !== icons.sky, { same: icons.reset === icons.sky });
    // Bản đồ: chú giải + dấu đã đạt bằng hình
    await p.evaluate(() => window.rotundaLearning.act.hall()); await waitLoad(p); await p.waitForTimeout(800);
    const map = await p.evaluate(() => ({ legend: document.querySelectorAll('.hp-map-legend li').length, done: [...document.querySelectorAll('#mapSvg .hp-map-door.is-done')].map((g) => ({ n: g.dataset.map, badge: !!g.querySelector('.hp-map-badge.is-done'), label: g.getAttribute('aria-label') })) }));
    T('Bản đồ: chú giải 4 mục, cổng đã đạt có dấu ✓ và tên truy cập', map.legend === 4 && map.done.length === 3 && map.done.every((d) => d.badge && /đã đạt/.test(d.label)), map);
    const tok = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--heritage-leather').trim().toUpperCase());
    T('Giao diện di sản: token Antique Leather #39271D', tok === '#39271D', tok);
    // Tủ kính tiêu bản ở sảnh
    const ex = await p.evaluate(() => window.rotundaExhibits());
    // Giai đoạn 4 (04/12): tủ hominin chứa 3 hộp sọ riêng (slot skull-*, exhibitId hominin-skull), kích thước thật.
    const cases = ex.loaded.filter((o) => ['trilobite', 'early-dino-track', 'ammonite', 'hominin-skull'].includes(o.exhibitId || o.slot));
    // V2.1 WP-A03: tủ hộp cũ (đáy 0,72, lòng 1,3) được thay bằng tủ trụ tròn — đáy = mặt đỡ 0,95 m, lòng kính cao 1,15 m (mẫu ≤ 0,98 m),
    // bán kính kính 0,62 m: mẫu phải nằm gọn trong trụ kính (không lỏng điều kiện: cùng dung sai 2 cm).
    const ANG = { trilobite: 45, 'early-dino-track': 135, ammonite: 225, 'hominin-skull': 315 }; // HALL_VITRINES, bán kính 12,6 m
    const caseC = (o) => { const a = ANG[o.exhibitId || o.slot] * Math.PI / 180; return [12.6 * Math.sin(a), 12.6 * Math.cos(a)]; };
    T('Sảnh 00: 4 tủ trụ tròn đã nạp mẫu (tủ hominin: 3 hộp sọ), mẫu nằm trong lòng kính (đáy 0,95 m, cao ≤ 0,98 m, trong bán kính 0,62 m)', new Set(cases.map((o) => o.exhibitId || o.slot)).size === 4 && cases.filter((o) => o.exhibitId === 'hominin-skull').length === 3 && cases.every((o) => o.min[1] >= 0.95 - 0.005 && o.min[1] <= 0.95 + 0.03 && o.max[1] - o.min[1] <= 0.99 && (() => { const [cx, cz] = caseC(o); return [[o.min[0], o.min[2]], [o.max[0], o.max[2]], [o.min[0], o.max[2]], [o.max[0], o.min[2]]].every(([x, z]) => Math.hypot(x - cx, z - cz) <= 0.62); })()), cases.map((o) => [o.slot, o.min[1], +(o.max[1] - o.min[1]).toFixed(2)]));
    const sk = await p.evaluate(() => window.rotundaHall()?.skeleton);
    // Giai đoạn 4 (04/12, Nghia): kích thước thật — dài 22 m, giữ cổ dựng (thay cho ×1.8 cũ).
    T('Sảnh 00: Brachiosaurus dài đúng 22 m (±1 %), không phóng thêm', sk && sk.realLength === 22 && Math.abs(sk.size[0] - 22) <= 0.22 && sk.final.applied === 1, sk && { realLength: sk.realLength, top: sk.top, size: sk.size, final: sk.final?.applied });
    allErrs.push(...errs);
    await p.close();
  }

  // ---------- WP-H: đèn L/O độc lập, 4 tổ hợp, đèn nào cũng có ánh sáng thật ----------
  {
    const { p, errs } = await boot(b);
    const combos = [];
    for (const [spots, sky] of [[true, true], [true, false], [false, true], [false, false]]) {
      const cur = await p.evaluate(() => window.rotundaLights());
      if (cur.spots !== spots) await p.keyboard.press('l');
      if (cur.skylight !== sky) await p.keyboard.press('o');
      await p.waitForTimeout(400);
      const a = await audit(p);
      combos.push({ want: [spots, sky], got: [a.switch.spots, a.switch.skylight], fixtures: a.fixtures, ok: a.ok, failing: a.failing.slice(0, 5), lit: a.lights.filter((l) => l.switchable && l.intensity > 0).length });
    }
    T('L và O độc lập: đủ 4 tổ hợp bật/tắt', combos.every((c) => c.got[0] === c.want[0] && c.got[1] === c.want[1]), combos.map((c) => c.got));
    T('Sảnh: mọi bộ đèn có nguồn sáng thật, đạt kiểm tra ở cả 4 tổ hợp', combos.every((c) => c.fixtures >= 20 && c.ok === c.fixtures), combos.map((c) => [c.ok, c.fixtures, c.failing]));
    T('Tắt đèn chiếu (L) tắt hẳn ánh sáng đèn, không chỉ mặt phát sáng', combos.filter((c) => !c.want[0]).every((c) => c.lit === 0) && combos.filter((c) => c.want[0]).every((c) => c.lit === c.fixtures), combos.map((c) => c.lit));
    const hallA = await audit(p);
    T('Sảnh: có đèn tủ kính thật cho 4 tủ tiêu bản', hallA.lights.filter((l) => /^hallcase/.test(l.id)).length === 4, hallA.lights.filter((l) => /^hallcase/.test(l.id)).map((l) => l.id));
    // trả về bật cả hai
    let s = await p.evaluate(() => window.rotundaLights()); if (!s.spots) await p.keyboard.press('l'); if (!s.skylight) await p.keyboard.press('o');
    const rooms = [];
    for (const r of [1, 3, 7, 11]) {
      await p.evaluate((i) => window.rotundaLearning.act.room(i), r); await waitLoad(p); await p.waitForTimeout(600);
      const a = await audit(p);
      rooms.push({ r, fixtures: a.fixtures, ok: a.ok, kinds: [...new Set(a.lights.filter((l) => l.switchable).map((l) => l.kind))] });
    }
    T('Phòng 01/03/07/11: đèn trần, tủ kính, bàn đều là nguồn sáng thật và đạt', rooms.every((x) => x.fixtures >= 8 && x.ok === x.fixtures && x.kinds.includes('đèn tủ kính') && x.kinds.some((k) => /đèn trần/.test(k))), rooms);
    await p.keyboard.press('l'); await p.waitForTimeout(300);
    await p.evaluate(() => window.rotundaLearning.act.room(5)); await waitLoad(p); await p.waitForTimeout(600);
    const off = await audit(p);
    T('Trạng thái đèn giữ nguyên khi chuyển phòng (tắt ở phòng 11 → vẫn tắt ở phòng 05)', !off.switch.spots && off.ok === off.fixtures && off.lights.filter((l) => l.switchable && l.intensity > 0).length === 0, { spots: off.switch.spots, ok: off.ok, n: off.fixtures });
    await p.keyboard.press('l');
    allErrs.push(...errs);
    await p.close();
  }

  // ---------- WP-I: PaleoDex ----------
  {
    const { p, errs } = await boot(b);
    const before = await pose(p);
    await p.evaluate(() => window.rotundaLearning.act.species('trex'));
    await p.waitForFunction(() => window.rotundaViewer?.()?.[0]?.loaded, null, { timeout: 240000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const v = (await p.evaluate(() => window.rotundaViewer()))[0];
    T('PaleoDex T. rex: mặc định là mô hình phục dựng sinh vật (trex.glb)', v && v.mode === 'life' && /07\/trex\.glb$/.test(v.path), v && { mode: v.mode, path: v.path });
    T('PaleoDex: chỉ hiện chế độ có tệp hợp lệ (phục dựng, bộ xương, răng)', v && JSON.stringify(v.modes) === '["life","skeleton","tooth"]', v?.modes);
    T('Trình xem 3D vẽ được khung hình (dùng renderer chính, không lỗi)', v && v.loaded && !v.error && v.frames > 0, v && { frames: v.frames, error: v.error });
    await p.click('.hp-viewer-tools [data-v="in"]'); await p.click('.hp-viewer-tools [data-v="reset"]'); await p.waitForTimeout(300);
    await p.click('.hp-viewer-modes [data-mode="skeleton"]');
    await p.waitForFunction(() => window.rotundaViewer()?.[0]?.mode === 'skeleton' && window.rotundaViewer()[0].loaded, null, { timeout: 240000 }).catch(() => {});
    const v2 = (await p.evaluate(() => window.rotundaViewer()))[0];
    T('Đổi chế độ sang bộ xương', v2?.mode === 'skeleton' && v2.loaded, v2 && { mode: v2.mode, loaded: v2.loaded });
    await p.click('.hp-viewer-modes [data-mode="life"]'); await p.waitForTimeout(500);
    await p.check('.hp-viewer-compare input');
    await p.waitForFunction(() => window.rotundaViewer()?.[0]?.compare?.human, null, { timeout: 120000 }).catch(() => {});
    const c = (await p.evaluate(() => window.rotundaViewer()))[0];
    // Giai đoạn 4: PaleoDex đọc chung realSize (realScale.js: T. rex 12,3 m), không theo tỉ lệ trưng bày.
    T('So sánh người 1,80 m theo kích thước khoa học (realScale 12,3 m), không theo tỉ lệ trưng bày', c?.compare && Math.abs(c.compare.human - 1.8) < 0.01 && Math.abs(c.compare.specimen - 12.3) < 0.01, c?.compare);
    const after = await pose(p);
    T('Trình xem không đổi camera tham quan', same(before, after), { before, after });
    allErrs.push(...errs);
    await p.close();
  }

  // ---------- WP-J: Legacy of Life bốn trạng thái ----------
  {
    const { p, errs } = await boot(b, { progress: 5 });
    await p.click('#hudMuseum'); await p.waitForTimeout(500);
    await p.click('[data-tab=legacy]'); await p.waitForTimeout(500);
    const col = await p.evaluate(() => { const bt = document.querySelector('[data-assemble]'); return { btn: bt?.textContent, disabled: bt?.disabled, overlay: !!document.querySelector('.hp-assembly.open, #legacyAssembly.open') }; });
    T('Legacy (5/12): trạng thái Collecting, nút PHỤC DỰNG T. REX bị khóa, không tự chạy', col.btn === 'PHỤC DỰNG T. REX' && col.disabled && !col.overlay, col);
    allErrs.push(...errs);
    await p.close();
  }
  {
    const { p, errs } = await boot(b, { progress: 12 });
    await p.click('#hudMuseum'); await p.waitForTimeout(500);
    await p.click('[data-tab=legacy]'); await p.waitForTimeout(500);
    const ready = await p.evaluate(() => { const bt = document.querySelector('[data-assemble]'); return { btn: bt?.textContent, disabled: bt?.disabled }; });
    T('Legacy (12/12): trạng thái Ready, nút PHỤC DỰNG T. REX bấm được, chưa tự chạy', ready.btn === 'PHỤC DỰNG T. REX' && !ready.disabled, ready);
    const ducks0 = await p.evaluate(() => window.rotundaAudio?.()?.ducks ?? null);
    await p.click('[data-assemble]'); await p.waitForTimeout(1200);
    const run = await p.evaluate(() => ({ ducks: window.rotundaAudio?.()?.ducks ?? null, skip: !![...document.querySelectorAll('button')].find((x) => /Bỏ qua/.test(x.textContent) && x.offsetParent) }));
    T('Legacy Assembling: hạ nhạc nền (duck) và có nút Bỏ qua', run.skip && (run.ducks === null || run.ducks > (ducks0 || 0)), { ducks0, ...run });
    allErrs.push(...errs);
    await p.close();
  }

  // ---------- WP-H: tỉ lệ trưng bày tách tỉ lệ khoa học ----------
  {
    const { p, errs } = await boot(b);
    await p.evaluate(() => window.rotundaLearning.act.room(1)); await waitLoad(p);
    const ex = await p.evaluate(() => window.rotundaExhibits());
    const g = (id) => ex.loaded.find((o) => o.slot === id);
    const len = (o) => o && +Math.max(o.max[0] - o.min[0], o.max[2] - o.min[2]).toFixed(2);
    // Giai đoạn 4 (04/12): kích thước thật theo realScale × WORLD_SCALE (đổi đơn vị); mẫu rất nhỏ phóng có nhãn (Hallucigenia ×6).
    T('Phòng 01: realScale × hệ số phóng có nhãn 05/12 (Anomalocaris 0,38 m ×5; Hallucigenia 3,5 cm ×20) × WORLD_SCALE', Math.abs(len(g('anomalocaris')) - 0.38 * 5 * 3 / 2.2) < 0.03 && Math.abs(len(g('hallucigenia')) - 0.035 * 20 * 3 / 2.2) < 0.03, { a: len(g('anomalocaris')), h: len(g('hallucigenia')) });
    await p.evaluate(() => window.rotundaLearning.act.room(4)); await waitLoad(p);
    const sk4 = (await p.evaluate(() => window.rotundaExhibits())).loaded.find((o) => o.slot === 'dimetrodon-skull');
    // V2.1 WP-A04: tủ phòng dùng case.glb — mẫu đặt trên bục trong tủ (mặt 1,195), lòng kính tới 2,62 → mẫu ≤ 1,25 (cùng dung sai).
    T('Phòng 04: hộp sọ Dimetrodon (assets/rewards/04-dimetrodon-skull.glb) nạp trong tủ kính case.glb, không vượt lòng tủ', sk4 && sk4.tri > 1e6 && Math.abs(sk4.min[1] - 1.195) < 0.02 && sk4.max[1] - sk4.min[1] <= 1.26 && sk4.max[1] <= 2.6, sk4 && { tri: sk4.tri, min: sk4.min, max: sk4.max });
    const ex2 = await import(require('path').resolve(__dirname, '../../src/data/exhibits.js'));
    const sp = await import(require('path').resolve(__dirname, '../../src/data/species.js'));
    const hal = sp.species.find((x) => x.id === 'hallucigenia');
    T('Nhãn ghi tỉ lệ phóng to so với kích thước tham chiếu; dữ liệu khoa học giữ nguyên (3,5 cm)', /Mô hình phóng to ×6 · thật dài 3,5 cm/.test(ex2.scaleNote('hallucigenia')) && hal.size === 0.035, { note: ex2.scaleNote('hallucigenia'), sci: hal.size });
    T('Không có lỗi JavaScript trong toàn bộ test V2.0', allErrs.concat(errs).length === 0, allErrs.concat(errs).slice(0, 5));
    await p.close();
  }

  await b.close();
  const pass = results.filter((r) => r.ok).length;
  console.log(`\n${pass}/${results.length} PASS`);
  fs.writeFileSync(process.env.OUT || 'tools/tests/directive-v2-results.json', JSON.stringify({ date: new Date().toISOString(), pass, total: results.length, results }, null, 2));
  process.exit(pass === results.length ? 0 : 1);
})();
