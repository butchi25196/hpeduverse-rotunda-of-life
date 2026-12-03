// Kiểm thử Phase 1 · đợt 3 (02/12): mở sách đối xứng từ tâm (từng frame), bìa T. rex, dome-frieze, dây nhung,
// bốn nhóm Khám phá / Học tập / Bảo tàng của tôi / Thiết lập, các lỗi UX đã sửa, và số liệu hiệu năng (SwiftShader:
// chỉ đếm draw call / tam giác / đèn, KHÔNG phải FPS thật).
// Chạy: npx vite build && npx vite preview --port 4173, rồi `node tools/tests/book-ui.cjs` (URL=… để đổi địa chỉ; SHOTS=thư mục để lưu ảnh).
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const SHOTS = process.env.SHOTS || '';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const T = (name, pass, detail = '') => { const d = typeof detail === 'string' ? detail : JSON.stringify(detail); results.push({ name, pass: !!pass, detail: d }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${d ? ' — ' + d.slice(0, 400) : ''}`); };
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}`, type: 'jpeg', quality: 86 }); };
const booted = (p) => p.waitForFunction(() => window.rotundaLobby?.().state === 'done' && !document.querySelector('#lobby.open'), null, { timeout: 180000 });

const probe = (p) => p.evaluate(() => {
  const mm = document.getElementById('mainMenu'), lb = document.querySelector('.lobby-book');
  const fb = document.querySelector('#mainMenu .fieldBook').getBoundingClientRect();
  const hit = (fx) => { const e = document.elementFromPoint(fb.left + fb.width * fx, fb.top + fb.height / 2); return e?.closest('#mainMenu') ? 'MENU' : 'LOBBY'; };
  const cs = getComputedStyle(lb), pv = parseFloat(cs.getPropertyValue('--p')) || 0, w = parseFloat(cs.getPropertyValue('--w')) || 0;
  const m = new DOMMatrix(cs.transform), cover = new DOMMatrix(getComputedStyle(lb.querySelector('.lb-cover')).transform);
  const angle = Math.atan2(-cover.m13, cover.m11) * 180 / Math.PI; // rotateY
  return { phase: window.rotundaLobby().phase, p: pv, tx: m.m41, expectTx: (pv * w) / 2, angle, expectAngle: -180 * pv,
    menuHidden: getComputedStyle(mm).visibility === 'hidden', inert: mm.inert, bookText: lb.innerText.trim().length, hitL: hit(0.25), hitR: hit(0.75) };
});

(async () => {
  const b = await chromium.launch({ args: ARGS });
  // ---------------------------------------------------------------- 1. Mở sách theo từng frame (1600×900)
  let p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.rotundaLobby?.().phase === 'BOOK_CLOSED', null, { timeout: 180000, polling: 16 });
  await p.waitForTimeout(300);
  const closed = await probe(p);
  const rect = await p.evaluate(() => ({ br: window.rotundaLobby().bookRect, fb: (() => { const r = document.querySelector('#mainMenu .fieldBook').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })() }));
  T('Sách đóng: nằm giữa sổ tay, kích thước đúng một trang', Math.abs(rect.br.closed[0] - (rect.fb[0] + rect.fb[2] / 4)) <= 2 && Math.abs(rect.br.closed[2] - rect.fb[2] / 2) <= 2, rect);
  T('Sách đóng: nội dung sổ tay ẩn, không bấm được', closed.menuHidden && closed.inert && closed.bookText === 0 && closed.hitL === 'LOBBY' && closed.hitR === 'LOBBY', closed);
  const cover = await p.evaluate(() => { const i = document.querySelector('.lb-cover-img'); const cs = getComputedStyle(i); return { src: i.getAttribute('src'), nw: i.naturalWidth, nh: i.naturalHeight, fit: cs.objectFit, tf: cs.transform, imgs: document.querySelectorAll('.lobby-book img').length }; });
  T('Bìa: book-cover.webp đã nạp (1086×1448), object-fit contain, không lật, chỉ một ảnh', cover.src.endsWith('assets/ui/book-cover.webp') && cover.nw === 1086 && cover.nh === 1448 && cover.fit === 'contain' && (cover.tf === 'none' || !cover.tf.startsWith('matrix(-')) && cover.imgs === 1, cover);
  await shot(p, '70-book-closed.jpg');
  await p.waitForFunction(() => window.rotundaLobby?.().phase === 'BOOK_OPENING' && window.rotundaLobbyAnim, null, { timeout: 10000, polling: 'raf' });
  await p.evaluate(() => window.rotundaLobbyAnim.pause());
  const frames = [];
  for (const f of [0.25, 0.5, 0.75, 0.95]) {
    await p.evaluate((f) => { window.rotundaLobbyAnim.currentTime = 1500 * f; }, f);
    await p.waitForTimeout(120);
    const fr = await probe(p); frames.push({ f, ...fr });
    await shot(p, `7${[1, 2, 3, 4][[0.25, 0.5, 0.75, 0.95].indexOf(f)]}-book-opening-${Math.round(f * 100)}.jpg`);
  }
  T('Khi đang mở (25/50/75/95 %): không lộ trang trái/phải, không bấm xuyên', frames.every((x) => x.menuHidden && x.inert && x.bookText === 0 && x.hitL === 'LOBBY' && x.hitR === 'LOBBY'), frames.map((x) => [x.f, x.menuHidden, x.inert, x.bookText, x.hitL, x.hitR]));
  T('Bìa và thân sách đồng bộ một timeline (góc bìa = −180·p, dịch thân = p·w/2)', frames.every((x) => Math.abs(x.angle - x.expectAngle) < 1.5 && Math.abs(x.tx - x.expectTx) < 1.5), frames.map((x) => ({ p: +x.p.toFixed(3), a: +x.angle.toFixed(1), ea: +x.expectAngle.toFixed(1), tx: +x.tx.toFixed(1), etx: +x.expectTx.toFixed(1) })));
  await p.evaluate(() => window.rotundaLobbyAnim.play());
  await booted(p);
  const done = await p.evaluate(() => ({ phases: window.rotundaLobby().phases.map((x) => x.phase).join('→'), by: window.rotundaLobby().phases.find((x) => x.phase === 'BOOK_OPEN')?.by, anim: window.rotundaLobby().animation, inert: document.getElementById('mainMenu').inert, focus: document.activeElement?.id }));
  T('Kết thúc bằng sự kiện animation (không setTimeout cố định); sổ tay nhận focus', done.phases === 'BOOT→LOADING→BOOK_CLOSED→BOOK_OPENING→BOOK_OPEN' && done.by === 'finished' && done.anim === 'waapi' && !done.inert && done.focus === 'enterBtn', done);
  await shot(p, '75-book-open-index.jpg');
  T('Không có lỗi trang khi mở sách', errs.length === 0, errs.join(' | '));
  await p.close();

  // ---------------------------------------------------------------- 2. Giảm chuyển động, đổi kích thước giữa chừng, mạng chậm, tải lại
  const ctxR = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  p = await ctxR.newPage(); const t0 = Date.now();
  await p.goto(URL); await booted(p);
  const rm = await p.evaluate(() => ({ phases: window.rotundaLobby().phases.map((x) => x.phase).join('→'), anim: window.rotundaLobby().animation, inert: document.getElementById('mainMenu').inert }));
  T('prefers-reduced-motion: vẫn đủ trạng thái, không kẹt, sổ tay dùng được', rm.phases.endsWith('BOOK_OPEN') && !rm.inert, { ...rm, ms: Date.now() - t0 });
  await ctxR.close();

  p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await p.goto(URL, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.rotundaLobby?.().phase === 'BOOK_OPENING', null, { timeout: 180000, polling: 16 });
  await p.setViewportSize({ width: 1366, height: 768 });
  await booted(p);
  const rs = await p.evaluate(() => { const r = document.querySelector('#mainMenu .fieldBook').getBoundingClientRect(); return { phase: window.rotundaLobby().phase, inert: document.getElementById('mainMenu').inert, fbW: Math.round(r.width), vw: innerWidth }; });
  T('Đổi kích thước cửa sổ khi đang mở: không kẹt, sổ tay vừa màn hình mới', rs.phase === 'BOOK_OPEN' && !rs.inert && rs.fbW <= rs.vw, rs);
  await p.reload({ waitUntil: 'commit' });
  await p.waitForFunction(() => window.rotundaLobby?.().phase === 'BOOK_OPENING', null, { timeout: 180000, polling: 16 });
  await p.reload(); await booted(p);
  T('Tải lại trang giữa lúc mở sách: lần sau vẫn mở bình thường', await p.evaluate(() => window.rotundaLobby().phase === 'BOOK_OPEN' && !document.getElementById('mainMenu').inert));
  await p.close();

  p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await p.route('**/assets/ui/book-cover.webp', async (r) => { await new Promise((res) => setTimeout(res, 2500)); await r.continue(); });
  await p.goto(URL, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.rotundaLobby?.().phase === 'BOOK_CLOSED', null, { timeout: 180000, polling: 16 });
  const slow = await p.evaluate(() => { const i = document.querySelector('.lb-cover-img'); return { complete: i.complete, nw: i.naturalWidth }; });
  T('Mạng chậm (bìa trễ 2,5 s): sách chỉ hiện khi bìa đã giải mã xong', slow.complete && slow.nw === 1086, slow);
  await booted(p);
  await p.close();

  // ---------------------------------------------------------------- 3. Bốn nhóm, Học tập, Bảo tàng của tôi (tiến độ thật đặt trước)
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('rotunda-learning-v1-progress', JSON.stringify({ 6: true })); localStorage.setItem('rotunda-learning-best', JSON.stringify({ 6: 9, 7: 5 })); localStorage.setItem('rotunda-learning-seen', JSON.stringify({ brachiosaurus: true, stegosaurus: true })); } });
  p = await ctx.newPage(); const errs2 = []; p.on('pageerror', (e) => errs2.push(e.message));
  await p.goto(URL); await booted(p);
  const idx = await p.evaluate(() => ({ groups: [...document.querySelectorAll('.hp-index h3')].map((h) => h.textContent), learn: document.querySelectorAll('[id^=menuLearn]').length, my: document.querySelectorAll('[id^=menuMy-], #menuMyMuseum, #menuCollection').length, v5: ['enterBtn', 'menuMuseum', 'menuDex', 'menuAssets'].every((id) => document.getElementById(id)?.closest('.hp-book-index')) }));
  T('Sổ tay: bốn nhóm Khám phá / Học tập / Bảo tàng của tôi / Thiết lập; nút V5 giữ id', idx.groups.join('|') === 'Khám phá|Học tập|Bảo tàng của tôi|Thiết lập' && idx.learn === 6 && idx.my === 5 && idx.v5, idx);
  await p.click('#menuLearn-fieldbook');
  const fbk = await p.evaluate(() => { const row = document.querySelector('[data-quiz="6"]').closest('li'); return { stamp: row.querySelector('.hp-stamp').textContent, best: row.querySelector('.hp-score b')?.textContent, tabs: document.querySelectorAll('#dialogContent [role=tab]').length }; });
  T('Học tập · Sổ giám định: đọc đúng tiến độ đã lưu (phòng 06 đạt, 9/10)', fbk.stamp === 'Đạt' && fbk.best === '9' && fbk.tabs === 6, fbk);
  await p.click('[data-tab=diary]');
  T('Nhật ký khám phá: liệt kê đúng 2 hồ sơ đã mở', await p.evaluate(() => document.querySelectorAll('#hp-tabpanel [data-species]').length === 2));
  await p.keyboard.press('Escape');
  await p.click('#menuCollection'); await p.waitForTimeout(300); await p.click('[data-tab=legacy]');
  // V2.0 WP-J: Legacy hiển thị 12 thẻ ảnh WebP (.hp-part) thay danh sách dòng.
  const leg = await p.evaluate(() => ({ got: document.querySelectorAll('#hp-tabpanel .hp-part.is-on').length, lead: document.querySelector('.hp-lead').textContent }));
  T('Bảo tàng của tôi · Legacy of Life: 1/12 thu thập, không mở khóa giả', leg.got === 1 && /1\/12/.test(leg.lead), leg);
  await p.click('[data-tab=achievements]');
  const ach = await p.evaluate(() => [...document.querySelectorAll('.hp-award')].map((a) => a.dataset.award + ':' + a.classList.contains('is-on')).join(','));
  // V2.0 §Fieldbook: huy hiệu theo cột mốc 1/3/6/9/12 hồ sơ đạt (thay bộ thành tựu cũ).
  T('Thành tựu tính từ dữ liệu thật', ach === 'badge-01:true,badge-03:false,badge-06:false,badge-09:false,badge-12:false', ach);
  await p.click('[data-tab=certificate]');
  T('Chứng nhận khóa khi chưa đủ 12/12', await p.evaluate(() => document.querySelector('[data-cert]').disabled));
  await shot(p, '76-my-museum-certificate.jpg');
  await p.click('[data-tab=mementos]'); await shot(p, '77-my-museum-mementos.jpg'); // V2.0: mục T. rex gộp vào Legacy of Life
  await p.keyboard.press('Escape');
  await p.click('#menuLearn'); await shot(p, '78-learning-journey.jpg'); await p.keyboard.press('Escape');
  await p.click('#menuSettings'); await p.waitForTimeout(450);
  T('Thiết lập mở được từ sổ tay và nằm trên sổ', await p.evaluate(() => { const d = document.getElementById('settingsDrawer'), r = d.getBoundingClientRect(); return d.classList.contains('open') && d.contains(document.elementFromPoint(r.left + r.width / 2, r.top + 60)); }));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);

  // ---------------------------------------------------------------- 4. Vào sảnh: frieze, nhung, điều hướng, phím, hiệu năng
  await p.click('#menuPlan'); await p.click('.hp-ledger [data-go="0"]');
  await p.waitForFunction(() => window.rotundaHall?.() && (window.rotundaHall().loaded.length + window.rotundaHall().failed.length) >= window.rotundaHall().jobs && !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 });
  await p.waitForTimeout(1500);
  const hall = await p.evaluate(() => { const h = window.rotundaHall(); return { frieze: h.domeFrieze, velvet: h.velvet, lights: h.lights, layers: h.lightLayers, floor: h.floorLights, sw: h.lightSwitch }; });
  T('Dome-frieze: texture TX-19 áp dụng, lặp đối xứng số chẵn (liền mạch)', hall.frieze?.state === 'applied' && hall.frieze.wrap === 'mirrored-even' && hall.frieze.repeat % 2 === 0, hall.frieze);
  T('Dây nhung: đỏ sáng, không phát sáng', hall.velvet && /d01530/i.test(hall.velvet.color || '') && !hall.velvet.emissive, hall.velvet);
  await p.click('#navToggle'); await p.waitForTimeout(400);
  const nav = await p.evaluate(() => { const b = document.getElementById('navLearn-journey'), r = b.getBoundingClientRect(); return { groups: [...document.querySelectorAll('#navDrawer .hp-nav-group .hp-group-title')].map((h) => h.textContent).join('|'), clickable: document.elementFromPoint(r.left + 20, r.top + r.height / 2) === b }; });
  T('Menu điều hướng: bốn nhóm, mục bấm được (lớp mờ không che menu)', nav.groups === 'Khám phá|Học tập|Bảo tàng của tôi|Thiết lập' && nav.clickable, nav);
  await shot(p, '79-nav-four-groups.jpg');
  await p.click('#navLearn-journey'); await p.waitForTimeout(300);
  const pose0 = await p.evaluate(() => ({ pose: window.rotundaDiagnostics().pose, sw: window.rotundaLights() }));
  for (const k of ['m', 'l', 'o', 'w', 'ArrowUp', 'e']) { await p.keyboard.down(k); await p.waitForTimeout(100); await p.keyboard.up(k); }
  const k1 = await p.evaluate(() => ({ pose: window.rotundaDiagnostics().pose, sw: window.rotundaLights(), rooms: document.getElementById('roomMenu')?.classList.contains('open') }));
  T('Hộp thoại mở: M/L/O/W/↑/E không tác động không gian 3D', !k1.rooms && k1.sw.spots === pose0.sw.spots && k1.sw.skylight === pose0.sw.skylight && k1.pose.x === pose0.pose.x && k1.pose.z === pose0.pose.z, { k1, pose0 });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('#navToggle'); await p.waitForTimeout(300); await p.click('#navRooms'); await p.waitForTimeout(400);
  T('Menu → Chọn phòng mở thẳng lớp phủ M', await p.evaluate(() => document.getElementById('roomMenu').classList.contains('open') && !document.getElementById('navDrawer').classList.contains('open')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const perf = await p.evaluate(() => window.rotundaPerf());
  T('Số liệu sảnh (SwiftShader, không phải FPS thật): draw call, tam giác, đèn, DPR', perf.calls > 0 && perf.triangles > 0, { calls: perf.calls, tri: perf.triangles, geo: perf.geometries, tex: perf.textures, programs: perf.programs, lights: perf.lights, dpr: perf.pixelRatio, scale: perf.renderScale, tier: perf.tier, layers: hall.layers, floor: hall.floor?.count });
  T('Không có lỗi trang (Học tập, Bảo tàng của tôi, sảnh)', errs2.length === 0, errs2.join(' | '));
  fs.writeFileSync(process.env.OUT || 'book-ui-results.json', JSON.stringify({ results, perf, hall }, null, 1));
  await ctx.close(); await b.close();
  const fail = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - fail}/${results.length} PASS`);
  process.exit(fail ? 1 : 0);
})();
