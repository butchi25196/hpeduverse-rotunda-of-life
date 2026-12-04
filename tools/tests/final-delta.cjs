// Kiểm thử Final Delta (Phase 1): sảnh chờ + sách, cửa 11 cổng/11 phòng, cột modular trong phòng, tranh thật,
// ánh sáng phân lớp, thẻ ngữ cảnh thay nhãn nổi, bệ tròn + căn chân bộ xương, cột không phình đỉnh.
// Chạy: npx vite build && npx vite preview --port 4173, rồi `node tools/tests/final-delta.cjs` (URL=… để đổi địa chỉ).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const results = []; const T = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name} — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`); };
  const waitLoad = () => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 });

  await p.goto(process.env.URL || 'http://127.0.0.1:4173/');
  await p.waitForSelector('#lobby .lobby-msg');
  const lobbyFirst = await p.evaluate(() => ({ logo: !!document.querySelector('#lobby .lobby-logo'), msg: document.querySelector('#lobby .lobby-msg').textContent }));
  // --- Mục 3: sảnh chờ
  const states = new Set();
  const poll = setInterval(async () => { try { states.add(await p.evaluate(() => window.rotundaLobby?.().state)); } catch { /* đang điều hướng */ } }, 120);
  await p.waitForFunction(() => window.rotundaLobby?.().state === 'done', null, { timeout: 120000 });
  clearInterval(poll);
  const lobby = await p.evaluate(() => window.rotundaLobby());
  T('Sảnh chờ: các bước tải thật đều hoàn tất', lobby.steps.length === 5 && lobby.steps.every((s) => s.ok), lobby.steps.map((s) => `${s.key}:${s.detail}`).join(' | '));
  T('Sảnh chờ: logo + câu "Đang tải và cập nhật tài nguyên…"', lobbyFirst.logo && /Đang tải và cập nhật tài nguyên/.test(lobbyFirst.msg), lobbyFirst.msg);
  T('Sách đóng dập nổi khủng long rồi tự mở (trạng thái loading → book → opening → done)', lobby.history.map((h) => h.state).join('→') === 'loading→book→opening→done', lobby.history.map((h) => `${h.state}@${h.t}ms`).join(' → '));
  T('Sau khi mở: sổ tay khảo cổ (menu V5) nhận focus', await p.evaluate(() => !document.getElementById('mainMenu').hidden && document.activeElement?.id === 'enterBtn'));

  await p.click('#enterBtn'); await p.waitForTimeout(400); await waitLoad();
  await p.waitForFunction(() => window.rotundaHall?.() && (window.rotundaHall().loaded.length + window.rotundaHall().failed.length) >= window.rotundaHall().jobs, null, { timeout: 600000 });
  const hall = await p.evaluate(() => window.rotundaHall());
  T('Sảnh: 11 cổng phòng có bộ cửa vòm hai cánh + ô kính quạt', hall.roomDoors?.count === 11 && hall.roomDoors.fanlight, hall.roomDoors);
  const sk = hall.skeleton?.feet;
  T('Bệ tròn chính giữa; bộ xương căn theo 4 chân vào tâm (lệch < 5 cm)', sk && Math.hypot(sk.cx ?? sk.center?.[0] ?? 0, sk.cz ?? sk.center?.[1] ?? 0) < 0.05, sk);
  const col = await p.evaluate(() => window.rotundaColumns?.('low'));
  T('Cột lớn: vòng astragal đỉnh thân giữ đúng tỉ lệ (không còn phình khi kéo thân)', col && col.astragal.length && col.astragal.every((a) => a.astragalSpan <= a.natural * 1.25), col?.astragal);

  // --- Mục 12: nhãn nổi ẩn, thẻ ngữ cảnh
  const hs = await p.evaluate(() => getComputedStyle(document.getElementById('hotspots')).visibility);
  T('Không còn nhãn nổi trong cảnh (lớp hotspot ẩn)', hs === 'hidden', hs);
  await p.evaluate(() => window.rotundaSetPose({ x: 8.5, z: 5.5, yaw: 0.98, pitch: 0.05 }));
  await p.waitForFunction(() => window.rotundaHud().context, null, { timeout: 8000 }).catch(() => {});
  const ctx = await p.evaluate(() => window.rotundaHud().context);
  T('Thẻ ngữ cảnh hiện điểm tương tác gần tâm nhìn (cổng 03)', ctx && ctx.kind === 'Cổng phòng' && /^03/.test(ctx.title), ctx);
  await p.keyboard.press('e'); await p.waitForTimeout(400); await waitLoad(); await p.waitForTimeout(800);
  T('Phím E kích hoạt đúng hành động (vào phòng 03)', (await p.evaluate(() => window.rotundaDiagnostics().zone)) === 3);

  // --- Mục 1/5/9/11/13: 11 phòng
  const rows = [];
  for (let r = 1; r <= 11; r++) {
    await p.evaluate((n) => document.querySelector(`[data-room="${n}"]`).click(), r);
    await p.waitForTimeout(300); await waitLoad(); await p.waitForTimeout(1200);
    await p.waitForFunction(() => window.rotundaGallery?.()?.painting?.status !== 'loading' && window.rotundaGallery?.()?.columns > 0, null, { timeout: 60000 }).catch(() => {});
    rows.push(await p.evaluate(() => ({ g: window.rotundaGallery(), perf: window.rotundaPerf() })));
  }
  T('11 phòng: cửa ra vòm hai cánh + ô kính quạt', rows.every((x) => x.g?.doors?.count === 1 && x.g.doors.fanlight), rows.map((x) => x.g?.doors?.leafWidth).join(','));
  T('11 phòng: cột modular ColumnFactory thay cột V5', rows.every((x) => x.g?.columns >= 6), rows.map((x) => `${x.g?.zone}:${x.g?.columns}×${x.g?.columnScale}`).join(' '));
  T('11 phòng: tranh phục dựng thật (MU-xx) treo có khung', rows.every((x) => x.g?.painting?.status === 'ok'), rows.map((x) => `${x.g?.painting?.id}:${x.g?.painting?.status}`).join(' '));
  // V2.0 mục 20 (03/12): đèn phụ trợ không có bộ đèn đã bỏ; lớp phụ trợ nay là đèn lối đi / tủ kính / bàn — mỗi lớp gắn với một bộ đèn thật.
  T('11 phòng: ánh sáng phân lớp (nhấn hiện vật / kiến trúc / phụ trợ: lối đi, tủ kính, bàn)', rows.every((x) => ['accent', 'architectural'].every((l) => x.g?.layers?.includes(l)) && ['path', 'case', 'desk'].some((l) => x.g?.layers?.includes(l))), rows[0].g?.layers);
  // V2.0 mục 20–22: mọi bộ đèn được thiết kế phải có ánh sáng thật, không tắt đèn để đổi hiệu năng -> trần cũ (≤ 5 spot) không còn áp dụng; giữ trần 16.
  // 03/12 (Nghia): mỗi mẫu vật treo tường có đèn tuýp dài với nguồn sáng thật (+2/phòng) -> trần 18.
  T('11 phòng: ngân sách nguồn sáng ≤ 18 (mỗi bộ đèn một nguồn sáng thật, gồm 2 đèn tuýp treo tường)', rows.every((x) => x.g?.lights <= 18), rows.map((x) => x.g?.lights).join(','));
  T('11 phòng: draw call hợp lý (< 140)', rows.every((x) => x.perf.calls < 140), rows.map((x) => x.perf.calls).join(','));

  // Click cửa phòng về sảnh vẫn hoạt động sau khi thêm cánh cửa (thử phẳng giải tích V5)
  await p.evaluate(() => window.rotundaSetPose({ x: 0, z: 14, yaw: Math.PI, pitch: 0.02 })); await p.waitForTimeout(500);
  const box = await p.locator('#threeview').boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height * 0.6); await p.waitForTimeout(600); await waitLoad(); await p.waitForTimeout(800);
  T('Click cửa trong phòng -> về sảnh (sau khi có cánh cửa)', (await p.evaluate(() => window.rotundaDiagnostics().zone)) === 0);
  T('Không có lỗi JS chưa xử lý', errs.length === 0, errs.join(' | '));

  const out = process.env.S ? `${process.env.S}/final-delta-results.json` : null;
  if (out) require('fs').writeFileSync(out, JSON.stringify({ results, rows: rows.map((x) => ({ ...x.g, calls: x.perf.calls, triangles: x.perf.triangles })), lobby }, null, 1));
  console.log(`${results.filter((r) => r.pass).length}/${results.length} PASS`);
  await b.close();
})();
