// Test HUD Phase 1: 3D toàn viewport, menu ẩn mặc định, ngăn kéo overlay không đổi kích thước 3D, nhãn Bản đồ bảo tàng,
// điều khiển camera sau khi đóng UI, giữ tiến độ học tập và tuỳ chọn hiển thị.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const res = []; const ok = (n, c, d = '') => { res.push({ n, ok: !!c, d }); console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' — ' + d : '')); };
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(process.env.URL || 'http://127.0.0.1:4173/'); await p.waitForTimeout(1000);
  await p.evaluate(() => localStorage.setItem('rotunda-learning-v1-progress', JSON.stringify({ 3: true })));
  await p.reload(); await p.waitForTimeout(1000);
  await p.waitForFunction(() => !document.querySelector('#lobby.open'), null, { timeout: 120000 });
  await p.click('#enterBtn');
  await p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 });
  await p.waitForFunction(() => window.rotundaHall?.() && (window.rotundaHall().loaded.length + window.rotundaHall().failed.length) >= window.rotundaHall().jobs, null, { timeout: 600000 });
  await p.waitForTimeout(1500);
  const cv = () => p.evaluate(() => { const c = document.querySelector('#threeview'); const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  const full = await cv();
  ok('Khung 3D chiếm toàn viewport', full[0] === 0 && full[1] === 0 && full[2] === 1366 && full[3] === 768, JSON.stringify(full));
  ok('Navigation Menu ẩn mặc định', await p.evaluate(() => !document.querySelector('#navDrawer').classList.contains('open') && document.querySelector('#navDrawer').inert));
  ok('Thanh tiêu đề cũ ẩn, không còn bố cục 3 cột', await p.evaluate(() => getComputedStyle(document.querySelector('.header')).display === 'none'));
  const txt = await p.evaluate(() => document.body.innerText + document.documentElement.innerHTML);
  ok('Nhãn "Bản đồ bảo tàng" thay "Mặt bằng"', /Bản đồ bảo tàng/i.test(txt) && !/MẶT BẰNG|Mặt bằng/.test(txt));
  ok('Accessibility label bản đồ', await p.evaluate(() => /Bản đồ bảo tàng/.test(document.querySelector('#mapSvg').getAttribute('aria-label')) && document.querySelector('#mapToggle').title === 'Bản đồ bảo tàng'));
  await p.click('#navToggle'); await p.waitForTimeout(500);
  ok('Mở menu: overlay, không đổi kích thước 3D', JSON.stringify(await cv()) === JSON.stringify(full) && await p.evaluate(() => document.querySelector('#navDrawer').classList.contains('open')));
  ok('Menu có danh sách phòng + nhóm Học tập (PaleoDex, Di sản) + Thoát', await p.evaluate(() => { const n = document.querySelector('#navDrawer'); return n.querySelectorAll('.navitem').length >= 12 && n.contains(document.querySelector('#dexBtn')) && n.contains(document.querySelector('#collectionBtn')) && n.contains(document.querySelector('#exitBtn')); }));
  ok('Tiến độ học tập giữ nguyên', await p.evaluate(() => JSON.parse(localStorage.getItem('rotunda-learning-v1-progress'))[3] === true && /1\/12/.test(document.querySelector('#progressLabel').textContent)), await p.evaluate(() => document.querySelector('#progressLabel').textContent));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok('Esc đóng menu, trả focus về khung 3D', await p.evaluate(() => !document.querySelector('#navDrawer').classList.contains('open') && document.activeElement?.id === 'threeview'));
  // Không lặp chức năng: mỗi id chỉ một nút
  ok('Không lặp nút chức năng', await p.evaluate(() => ['homeBtn', 'dexBtn', 'collectionBtn', 'assetsBtn', 'exitBtn', 'quality', 'lightBtn', 'guideBtn'].every((id) => document.querySelectorAll('#' + id).length === 1)));
  await p.click('#settingsToggle'); await p.waitForTimeout(400);
  ok('Thiết lập chứa Chất lượng + Ánh sáng', await p.evaluate(() => { const s = document.querySelector('#settingsDrawer'); return s.classList.contains('open') && s.contains(document.querySelector('#quality')) && s.contains(document.querySelector('#lightBtn')); }));
  await p.click('#prefMetric'); await p.waitForTimeout(200);
  ok('Bật thông số hiệu năng', await p.evaluate(() => getComputedStyle(document.querySelector('#metric')).display !== 'none'));
  await p.click('#roomToggle'); await p.waitForTimeout(400);
  ok('Chuyển Thiết lập -> Hồ sơ phòng (một ngăn mở)', await p.evaluate(() => document.querySelector('#roomDrawer').classList.contains('open') && !document.querySelector('#settingsDrawer').classList.contains('open') && document.querySelector('#panel').innerText.length > 40));
  await p.click('#roomClose'); await p.waitForTimeout(400);
  // Điều khiển camera sau khi đóng UI: giữ W 700 ms
  const d0 = await p.evaluate(() => window.rotundaDiagnostics().pose || window.rotundaDiagnostics());
  await p.keyboard.down('w'); await p.waitForTimeout(900); await p.keyboard.up('w'); await p.waitForTimeout(300);
  const d1 = await p.evaluate(() => window.rotundaDiagnostics().pose || window.rotundaDiagnostics());
  const moved = JSON.stringify(d0) !== JSON.stringify(d1);
  ok('WASD điều khiển camera sau khi đóng UI', moved, JSON.stringify({ d0: d0.x ?? d0.pose, d1: d1.x ?? d1.pose }).slice(0, 160));
  // Kéo chuột nhìn quanh
  const r = await cv(); const d2 = await p.evaluate(() => JSON.stringify(window.rotundaDiagnostics()));
  await p.mouse.move(r[2] / 2, r[3] / 2 - 100); await p.mouse.down(); await p.mouse.move(r[2] / 2 + 160, r[3] / 2 - 100, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(300);
  ok('Kéo chuột xoay camera sau khi đóng UI', d2 !== await p.evaluate(() => JSON.stringify(window.rotundaDiagnostics())));
  await p.click('#mapToggle'); await p.waitForTimeout(200);
  ok('Thu gọn bản đồ -> nhãn rút gọn "Bản đồ"', await p.evaluate(() => document.querySelector('#museumMap').classList.contains('collapsed') && getComputedStyle(document.querySelector('.hp-map-short')).display !== 'none'));
  await p.reload(); await p.waitForTimeout(1200);
  ok('Tuỳ chọn hiển thị được lưu (rotunda-ui-v1)', await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('rotunda-ui-v1')); return v.metric === true && v.map === false; }));
  ok('Không có lỗi JS', errs.length === 0, errs.join(' | '));
  require('fs').writeFileSync((process.env.S || '.') + '/hud-results.json', JSON.stringify(res, null, 1));
  await b.close();
})();
