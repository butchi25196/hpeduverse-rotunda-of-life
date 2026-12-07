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
// Giai đoạn 5: mặt bằng phòng. Lối đi giữa bệ/tủ (mét thật, đo giữa hai mép bệ, không tính vòng an toàn 0,45 đơn vị).
const AISLE_MIN = 3, AISLE_WALL = 1.5, WALL_BAND = 2, WALL_CLEAR = 0.3;
// Đảo trưng bày (bệ/tủ giữa phòng) cách nhau ≥ AISLE_MIN; vật sát tường (cột, tủ tường, bàn, máy quay: mép ngoài cách tường < WALL_BAND) cách đảo ≥ AISLE_WALL; hai vật sát tường không xét.
const ZONES = process.env.ROOMS ? process.env.ROOMS.split(',').map(Number) : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

(async () => {
  const root = path.resolve(__dirname, '../..');
  const { realScale } = await import(pathToFileURL(path.join(root, 'src/data/realScale.js')).href);
  const { species } = await import(pathToFileURL(path.join(root, 'src/data/species.js')).href);
  const { PHASE5_ROOMS } = await import(pathToFileURL(path.join(root, 'src/data/roomDims.js')).href);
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
  for (const zone of ZONES) {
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
      return { ex, ws: cam.worldScale, mounts: [], notes, layout: window.rotundaRoomLayout ? window.rotundaRoomLayout() : null };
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
      // ảnh hóa thạch treo trong tủ kính tường: không có mặt đỡ, không xét lơ lửng
      if (typeof m.slotY === 'number' && !m.wallImage) {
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
        // 07/12: levelOnFeet nghiêng thân cho bốn chân chạm sàn làm hộp bao cao thêm (feetLevelGain) — không tính là sai tỉ lệ
        if (rs.maxHeight && dy / (m.feetLevelGain || 1) > rs.maxHeight * ((real?.boost || rs.boost || 1) / (rs.boost || 1)) * ((m.feetLevelGain || 1) > 1 ? 1.06 : 1.02)) it.errors.push(`cao ${dy.toFixed(2)} m > maxHeight ${rs.maxHeight} m`);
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
    // Giai đoạn 5 · mặt bằng: hiện vật nằm trong tường/dưới trần; lối đi giữa bệ/tủ.
    let layout = null;
    const dim = data.layout?.dim;
    if (dim) {
      const converted = PHASE5_ROOMS.includes(zone);
      const ceil = (x, z) => { if (!dim.vault) return dim.H; const r = z < 0 ? Math.hypot(x, z) : Math.abs(x), q = Math.min(1, r / dim.R); return dim.H + dim.vault.rise * Math.sqrt(1 - q * q); };
      const inside = (x, z) => Math.abs(x) <= dim.R - WALL_CLEAR * ws && z <= dim.D - WALL_CLEAR * ws && (z >= 0 || Math.hypot(x, z) <= dim.R - WALL_CLEAR * ws);
      for (const it of items) {
        const A = it.aabb, cs = [[A.min[0], A.min[2]], [A.max[0], A.min[2]], [A.min[0], A.max[2]], [A.max[0], A.max[2]]];
        const bad = [];
        if (cs.some(([x, z]) => !inside(x, z))) bad.push('chạm/xuyên tường');
        // trần phẳng: so đỉnh hộp bao; mái vòm: hộp bao phóng đại ở góc, dùng kết quả khớp trần theo từng đỉnh lưới (fitCeiling)
        if (!dim.vault) { const top = A.max[1] - dim.H; if (top > 0) bad.push(`xuyên trần ${(top / ws).toFixed(2)} m`); }
        else if (it.limitedBy === 'ceiling') bad.push(`bị thu nhỏ để vừa mái vòm (×${it.ratio})`);
        for (const m of bad) (converted ? it.errors : it.warnings).push(`mặt bằng: ${m}`);
        if (converted) delete it.deferred; // phòng đã chuyển roomConfig: không còn "chờ Giai đoạn 5"
      }
      const ring = 0.45; // vòng an toàn addPlinth/caseDisplay quanh mép (đơn vị cảnh)
      const obs = (data.layout.obstacles || []).filter((o) => !o.r).map((o) => ({ x: o.x, z: o.z, rx: Math.max(0, o.rx - ring), rz: Math.max(0, o.rz - ring), tag: o.tag }));
      const nearWall = (o) => Math.abs(o.x) + o.rx > dim.R - WALL_BAND * ws || o.z + o.rz > dim.D - WALL_BAND * ws || (o.z - o.rz < 0 && Math.hypot(Math.abs(o.x) + o.rx, Math.abs(Math.min(0, o.z - o.rz))) > dim.R - WALL_BAND * ws);
      for (const o of obs) o.wall = nearWall(o);
      const aisles = [];
      for (let i = 0; i < obs.length; i++) for (let j = i + 1; j < obs.length; j++) {
        const a = obs[i], c = obs[j];
        if (a.wall && c.wall) continue;
        const gx = Math.abs(a.x - c.x) - a.rx - c.rx, gz = Math.abs(a.z - c.z) - a.rz - c.rz;
        const gap = (gx > 0 && gz > 0 ? Math.hypot(gx, gz) : Math.max(gx, gz)) / ws;
        const need = a.wall || c.wall ? AISLE_WALL : AISLE_MIN;
        aisles.push({ a: i, b: j, gap: +gap.toFixed(2), need });
      }
      const close = aisles.filter((g) => g.gap < g.need - 0.005).sort((p, q) => p.gap - q.gap);
      const outside = obs.filter((o) => !o.wall && [[o.x - o.rx, o.z - o.rz], [o.x + o.rx, o.z - o.rz], [o.x - o.rx, o.z + o.rz], [o.x + o.rx, o.z + o.rz]].some(([x, z]) => !inside(x, z)));
      layout = {
        converted,
        size_m: { width: +(2 * dim.R / ws).toFixed(1), depth: +((dim.R + dim.D) / ws).toFixed(1), wall: +(dim.H / ws).toFixed(1), top: +((dim.H + (dim.vault?.rise || 0)) / ws).toFixed(1) },
        fit: dim.fit || null,
        obstacles: obs.length,
        minAisle_m: aisles.length ? Math.min(...aisles.map((g) => g.gap)) : null,
        narrow: close.map((g) => ({ gap_m: g.gap, need_m: g.need, a: obs[g.a], b: obs[g.b] })),
        outside: outside.length,
      };
      layout.errors = converted ? close.length + outside.length : 0;
      layout.warnings = converted ? 0 : close.length + outside.length;
    }
    for (const it of items) delete it.aabb;
    const errors = items.reduce((a, it) => a + it.errors.length, 0) + (layout?.errors || 0);
    const deferred = items.filter((it) => it.deferred).map((it) => ({ id: it.id, why: it.deferred }));
    rooms.push({ zone, worldScale: +ws.toFixed(4), layout, screenshot: shot, slots: data.ex.slots.length, loaded: items.length, errors, deferred, items, missingModels: data.ex.slots.filter((s) => !s.repo && !s.supplied).map((s) => s.id) });
    console.log(`Không gian ${String(zone).padStart(2, '0')}: ${items.length} mô hình, ${errors} lỗi${deferred.length ? `, ${deferred.length} chờ Giai đoạn 5` : ''}`);
    for (const it of items) for (const e of it.errors) console.log(`   ✗ ${it.id}: ${e}`);
    if (layout) console.log(`   mặt bằng ${layout.converted ? '(roomConfig)' : '(V5 cũ)'}: ${layout.size_m.width}×${layout.size_m.depth} m, tường ${layout.size_m.wall} m, đỉnh ${layout.size_m.top} m · lối đi hẹp nhất ${layout.minAisle_m} m · ${layout.narrow.length} lối hẹp hơn quy định · ${layout.outside} vật cản ngoài tường`);
    // 07/12: in rõ từng lối hẹp (mét thật, tâm vật cản) để sửa ROOM_LAYOUT/ROOM_FIT nhanh
    if (layout) for (const g of layout.narrow) { const f = (o) => `${o.tag || '?'}(${(o.x / ws).toFixed(1)}, ${(o.z / ws).toFixed(1)}) ±${(o.rx / ws).toFixed(1)}×${(o.rz / ws).toFixed(1)}`; console.log(`     · ${g.gap_m} < ${g.need_m} m: ${f(g.a)} ↔ ${f(g.b)}`); }
  }

  const unmeasured = species.filter((s) => s.size === 1 && !s.measure).map((s) => ({ id: s.id, name: s.name, room: s.room, inRealScale: !!realScale[s.id] }));
  const out = {
    when: new Date().toISOString(),
    note: 'Giai đoạn 5: thêm kiểm tra mặt bằng (trong tường, dưới trần, lối giữa các đảo trưng bày ≥ 3 m, giữa đảo và vật sát tường ≥ 1,5 m; chỉ tính lỗi ở phòng đã chuyển roomConfig). Giai đoạn 4: kích thước theo realScale.js qua normalizeExhibit (chế độ trưng bày cho khủng long lớn). Đo bằng AABB trên SwiftShader; giao nhau/góc nghiêng là ước lượng.',
    thresholds: { size: SIZE_TOL, gap_m: GAP_TOL, aisle_m: AISLE_MIN, aisleWall_m: AISLE_WALL, wallBand_m: WALL_BAND },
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
