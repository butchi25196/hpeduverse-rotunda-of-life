// Giai đoạn 0 / 4.5 (brief nâng cấp) — `npm run audit:exhibits`: đo hiện vật đã đặt trong 12 không gian so với
// src/data/realScale.js. Lần chạy đầu chỉ để lấy số liệu gốc (baseline); chưa sửa gì trong cảnh.
// Mỗi phòng: id, kích thước đo (mét thật) so với realSize × boost (lệch > 15 % = lỗi), khoảng hở so với mặt đỡ
// (> 1 cm lơ lửng, < −1 cm chìm), phiến hóa thạch so với pose, trùng lặp, giao nhau (theo hộp bao AABB),
// thiếu giá đỡ (mount). Xuất JSON + ảnh chụp từng phòng.
// Giới hạn đã biết: đo bằng hộp bao trục thế giới (AABB) nên góc nghiêng và giao nhau chỉ là ước lượng;
// "mặt đỡ" lấy theo slot.y mà code đặt hiện vật (không dò hình học bệ).
// Chạy: npm run build && npx vite preview --port 4173 --strictPort ; npm run audit:exhibits (URL=…, OUT=…, SHOTS=thư mục ảnh)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const URL = process.env.URL || 'http://127.0.0.1:4173/';
const OUT = process.env.OUT || 'docs/audit/exhibits-audit.json';
const SHOTS = process.env.SHOTS || 'docs/audit/exhibits';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const SIZE_TOL = 0.15, GAP_TOL = 0.01;

(async () => {
  const root = path.resolve(__dirname, '../..');
  const { realScale } = await import(pathToFileURL(path.join(root, 'src/data/realScale.js')).href);
  const { species } = await import(pathToFileURL(path.join(root, 'src/data/species.js')).href);
  fs.mkdirSync(SHOTS, { recursive: true });

  const b = await chromium.launch({ args: ARGS });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(e.message));
  const failedRequests = [];
  p.on('response', (r) => { if (r.status() >= 400) failedRequests.push({ status: r.status(), url: decodeURIComponent(new globalThis.URL(r.url()).pathname) }); });
  p.on('requestfailed', (r) => failedRequests.push({ status: 'failed', url: r.url(), error: r.failure()?.errorText }));
  const waitLoad = () => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));
  await p.goto(URL);
  await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 300000 }).catch(() => {});
  await p.click('#enterBtn');
  await waitLoad();

  const rooms = [];
  for (let zone = 0; zone <= 11; zone++) {
    if (zone === 0) await p.evaluate(() => window.rotundaLearning.act.hall());
    else await p.evaluate((k) => window.rotundaLearning.act.room(k), zone);
    await waitLoad();
    await p.waitForTimeout(1200);
    const data = await p.evaluate(async () => {
      const ex = await window.rotundaExhibits();
      const cam = window.rotundaQaCamera();
      // giá đỡ: chưa có quy ước tên trong cảnh; tìm đối tượng tên "mount:<id>" (Giai đoạn 4 sẽ đặt tên như vậy)
      // nhãn tỉ lệ trên biển tên (Giai đoạn 4): scaleNote dùng chung realScale
      const notes = {};
      if (window.rotundaScaleNote) for (const o of ex.loaded) notes[o.slot] = window.rotundaScaleNote(o.slot);
      return { ex, ws: cam.worldScale, mounts: [], notes };
    });
    const shot = path.join(SHOTS, `room-${String(zone).padStart(2, '0')}.jpg`);
    await p.screenshot({ path: shot, type: 'jpeg', quality: 70 });

    const ws = data.ws || 1;
    const seen = {};
    const items = [];
    for (const m of data.ex.loaded) {
      const id = m.slot;
      seen[id] = (seen[id] || 0) + 1;
      const dx = (m.max[0] - m.min[0]) / ws, dy = (m.max[1] - m.min[1]) / ws, dz = (m.max[2] - m.min[2]) / ws;
      const horiz = Math.max(dx, dz);
      const rs = realScale[id] || (/-skeleton$/.test(id) && realScale[id.replace(/-skeleton$/, '')] ? { ...realScale[id.replace(/-skeleton$/, '')], mount: 'armature', pose: 'mounted' } : null);
      const it = { id, path: m.path, dims_m: [+dx.toFixed(3), +dy.toFixed(3), +dz.toFixed(3)], boostInScene: m.boost, errors: [], warnings: [] };
      // khoảng hở với mặt đỡ (slot.y)
      if (typeof m.slotY === 'number') {
        const gap = (m.min[1] - m.slotY) / ws;
        it.gap_m = +gap.toFixed(3);
        if (gap > GAP_TOL) it.errors.push(`lơ lửng ${(gap * 100).toFixed(1)} cm`);
        if (gap < -GAP_TOL) it.errors.push(`chìm ${(-gap * 100).toFixed(1)} cm`);
      }
      // phiến/hóa thạch: trục mỏng nhất
      const thin = [dx, dy, dz].indexOf(Math.min(dx, dy, dz));
      it.thinAxis = ['x', 'y', 'z'][thin];
      const real = m.real || null; // Giai đoạn 4: normalizeExhibit báo kích thước kỳ vọng (gồm chế độ trưng bày), giới hạn, giá đỡ
      if (!rs && /^skull-/.test(id)) {
        it.note = 'hộp sọ tách từ hominin-skull.glb, kích thước thật theo GLB dẫn xuất (scale ' + m.scale + ')';
      } else if (!rs) {
        it.warnings.push('chưa có trong realScale.js');
      } else {
        const measured = rs.axis === 'height' ? dy : horiz;
        const expected = real?.expected ?? rs.realSize * (rs.boost || 1);
        it.limitedBy = real?.limitedBy || null;
        it.realSize = rs.realSize; it.boost = rs.boost || 1; it.axis = rs.axis; it.measured_m = +measured.toFixed(3);
        it.ratio = +(measured / expected).toFixed(3);
        if (it.limitedBy === 'ceiling') it.deferred = `thu nhỏ để vừa trần phòng (×${(measured / expected).toFixed(2)}) — chờ Giai đoạn 5 (nâng vòm / roomConfig)`;
        else if (it.limitedBy === 'maxHeight') { const mh = rs.maxHeight * ((real?.boost || 1) / (rs.boost || 1)); if (Math.abs(dy / mh - 1) > SIZE_TOL) it.errors.push(`cao ${dy.toFixed(2)} m so với maxHeight ${mh.toFixed(2)} m`); }
        else if (Math.abs(measured / expected - 1) > SIZE_TOL) it.errors.push(`kích thước ${measured.toFixed(2)} m so với ${expected.toFixed(2)} m (×${(measured / expected).toFixed(2)})`);
        if (rs.maxHeight && dy > rs.maxHeight * ((real?.boost || rs.boost || 1) / (rs.boost || 1)) * 1.02) it.errors.push(`cao ${dy.toFixed(2)} m > maxHeight ${rs.maxHeight} m`);
        if (rs.pose === 'lying-flat' && thin !== 1) it.errors.push('phiến không nằm ngang (trục mỏng nhất không phải trục đứng)');
        if (rs.pose === 'on-easel' && thin === 1) it.warnings.push('phiến đang nằm phẳng, pose yêu cầu giá nghiêng');
        if (rs.mount && rs.mount !== 'none' && !(real?.mounted || data.mounts.includes(id))) it.errors.push(`thiếu giá đỡ (${rs.mount})`);
        if ((rs.boost || 1) > 1.2 && !/phóng to/i.test(data.notes[id] || '')) it.errors.push(`thiếu nhãn "Mô hình phóng to ×${rs.boost}"`);
      }
      it.aabb = { min: m.min, max: m.max };
      items.push(it);
    }
    for (const it of items) if (seen[it.id] > 1) it.errors.push(`trùng lặp (${seen[it.id]} bản)`);
    // giao nhau theo AABB giữa các id khác nhau
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const A = items[i].aabb, B = items[j].aabb;
      if (items[i].id === items[j].id) continue;
      const ov = [0, 1, 2].map((k) => Math.min(A.max[k], B.max[k]) - Math.max(A.min[k], B.min[k]));
      if (ov.every((v) => v > 0.02 * ws)) {
        const vol = ov.reduce((a, v) => a * (v / ws), 1);
        const msg = `giao nhau (AABB) với ${items[j].id}: ${vol.toFixed(3)} m³`;
        items[i].warnings.push(msg); items[j].warnings.push(`giao nhau (AABB) với ${items[i].id}: ${vol.toFixed(3)} m³`);
      }
    }
    for (const it of items) delete it.aabb;
    const errors = items.reduce((a, it) => a + it.errors.length, 0);
    const deferred = items.filter((it) => it.deferred).map((it) => ({ id: it.id, why: it.deferred }));
    rooms.push({ zone, worldScale: +ws.toFixed(4), screenshot: shot, slots: data.ex.slots.length, loaded: items.length, errors, deferred, items, missingModels: data.ex.slots.filter((s) => !s.repo && !s.supplied).map((s) => s.id) });
    console.log(`Không gian ${String(zone).padStart(2, '0')}: ${items.length} mô hình, ${errors} lỗi${deferred.length ? `, ${deferred.length} chờ Giai đoạn 5` : ''}`);
    for (const it of items) for (const e of it.errors) console.log(`   ✗ ${it.id}: ${e}`);
  }

  const unmeasured = species.filter((s) => s.size === 1 && !s.measure).map((s) => ({ id: s.id, name: s.name, room: s.room, inRealScale: !!realScale[s.id] }));
  const out = {
    when: new Date().toISOString(),
    note: 'Giai đoạn 4: kích thước theo realScale.js qua normalizeExhibit (chế độ trưng bày cho khủng long lớn). Đo bằng AABB trên SwiftShader; giao nhau/góc nghiêng là ước lượng.',
    thresholds: { size: SIZE_TOL, gap_m: GAP_TOL },
    totals: { rooms: rooms.length, models: rooms.reduce((a, r) => a + r.loaded, 0), errors: rooms.reduce((a, r) => a + r.errors, 0) },
    rooms,
    unmeasuredSpecies: unmeasured,
    pageErrors,
    failedRequests,
  };
  fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  console.log(`Tổng: ${out.totals.models} mô hình, ${out.totals.errors} lỗi → ${OUT}`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
