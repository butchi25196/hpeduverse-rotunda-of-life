// Test Master Directive V2.1 (03/12/2026): pilot phòng 07 (tỉ lệ trưng bày nhân một lần, tiểu cảnh, cột chắn, đèn rọi,
// va chạm, picking ngoài hàng rào và xuyên kính), người tham chiếu 1,80 m, sảnh 00 (tủ trụ tròn, phướn, cột inox),
// tủ kính case.glb trong 11 phòng, tủ kính treo tường, quét 11 phòng (điểm xuất hiện an toàn, cửa thông) + ảnh QA.
// Chạy: npx vite build && npx vite preview --port 4173, rồi `node tools/tests/directive-v21.cjs`
//   (URL=…, OUT=kết quả.json, SHOTS=thư mục ảnh QA — mặc định không chụp).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const SHOTS = process.env.SHOTS || '';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const T = (n, c, d) => { results.push({ n, ok: !!c, d }); console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
const waitLoad = (p) => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));
const GS = (3.0 / 2.2) * 1.08;
const WS = 3.0 / 2.2;
const shot = async (p, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name), quality: 78 }); };

async function boot(b, qs = '', vp = { width: 1600, height: 900 }) {
  const p = await b.newPage({ viewport: vp });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.removeItem('rotunda-lights-v1'); localStorage.setItem('rotunda-hud-museum-seen', '1');
    sessionStorage.setItem('seeded', '1');
  });
  await p.goto(URL + qs); await p.waitForTimeout(1500);
  await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 180000 }).catch(() => {});
  await p.click('#enterBtn');
  await waitLoad(p); await p.waitForTimeout(1200);
  return { p, errs };
}
const room = async (p, z) => { await p.evaluate((n) => window.rotundaLearning.act.room(n), z); await waitLoad(p); await p.waitForTimeout(800); };
const len = (o) => o && +Math.max(o.max[0] - o.min[0], o.max[2] - o.min[2]).toFixed(3);
const ctr = (o) => [(o.min[0] + o.max[0]) / 2, (o.min[1] + o.max[1]) / 2, (o.min[2] + o.max[2]) / 2];

(async () => {
  const b = await chromium.launch({ args: ARGS });
  const allErrs = [];

  // ---------- WP-A01/A02/A06/A07/A08: pilot phòng 07 (mặc định) ----------
  {
    const { p, errs } = await boot(b);
    await room(p, 7);
    const ex = await p.evaluate(() => window.rotundaExhibits());
    const L = await p.evaluate(() => window.rotundaQaLayout());
    const G = await p.evaluate(() => window.rotundaGallery());
    const g = (id) => ex.loaded.find((o) => o.slot === id);
    const rex = g('trex'), sk = g('trex-skeleton'), tri = g('triceratops');
    // 05/12 Nghia chọn phương án C: ×1,5 thay ×1,25. Giai đoạn 4 (04/12, Nghia chọn "theo realScale cho tất cả", tiêu chí hoành tráng): T. rex theo realScale 12,3 m × chế độ trưng bày ×1,25,
    // nhân ĐÚNG MỘT LẦN (bỏ Display Scale ×2,0 của pilot và DISPLAY_GRANDEUR); tiểu cảnh giữ nguyên.
    const WS = 3 / 2.2;
    T('Pilot 07: T. rex phục dựng = realScale 12,3 m × trưng bày ×1,5 (một lần, × hệ số trần)', rex && rex.real && rex.real.boost === 1.5 && rex.ceilingFit <= 1 && Math.abs(len(rex) - 12.3 * 1.5 * WS * rex.ceilingFit) < 0.05, rex && { len: len(rex), fit: rex.ceilingFit, expect: +(12.3 * 1.5 * WS * rex.ceilingFit).toFixed(3) });
    T('Pilot 07: bộ xương và Triceratops theo realScale (12,3 m, 8,5 m × ×1,5), không nhân pilot', sk && tri && sk.boost === 1 && tri.boost === 1 && Math.abs(len(sk) - 12.3 * 1.5 * WS) < 0.05 && Math.abs(len(tri) - 8.5 * 1.5 * WS) < 0.05, { sk: len(sk), tri: len(tri) });
    T('Pilot 07: T. rex không chạm trần (đỉnh ≤ H − 1,3)', rex && rex.max[1] <= L.dims.H - 1.3 + 0.01, rex && { top: rex.max[1], H: L.dims.H });
    const dio = L.plinths.filter((q) => q.diorama);
    T('Pilot 07: đúng một bệ tiểu cảnh, cho hiện vật PHỤC DỰNG; bộ xương ở bệ cổ điển', dio.length === 1 && rex.diorama === true && sk.diorama === false, { dio: dio.length });
    const di = G?.dioramas?.[0];
    T('Tiểu cảnh: đất/trầm tích, đá, dương xỉ, bụi cây có hoa, thân gỗ đổ (thực vật Phấn Trắng muộn)', di && di.palette === 'cretaceous-laramidia' && ['đất', 'đá', 'dương xỉ', 'có hoa', 'gỗ'].every((k) => di.components.some((c) => c.includes(k))), di && di.components);
    T('Tiểu cảnh: thực vật không che giải phẫu (vùng chân phẳng, chân T. rex đặt đúng mặt đất 0,57)', rex && Math.abs(rex.min[1] - 0.57) < 0.02, rex && rex.min[1]);
    const st = di?.stanchions;
    T('Cột chắn di sản: cao 0,85–1,0 m, cách 1,5–2,2 m, võng 0,1–0,2 m (đồng cổ + nhung Burgundy)', st && st.variant === 'brass' && st.height >= 0.85 && st.height <= 1 && st.spacing >= 1.5 && st.spacing <= 2.2 && st.sag >= 0.1 && st.sag <= 0.2 && st.posts >= 8, st);
    T('Tiểu cảnh: 2 đèn rọi có thân đèn, đăng ký như bộ đèn (tắt/bật theo L)', di && di.keyLights === 2, di && di.keyLights);
    const audit = await p.evaluate(() => window.rotundaLightAudit());
    const keyFx = audit.lights.filter((f) => /diorama/.test(f.id || ''));
    T('Kiểm toán đèn phòng 07: mọi bộ đèn (kể cả 2 đèn rọi tiểu cảnh) có ánh sáng thật tới mục tiêu', keyFx.length === 2 && keyFx.every((f) => f.ok === true && f.lux >= 5) && audit.failing.length === 0, { n: keyFx.length, lux: keyFx.map((f) => f.lux), failing: audit.failing });
    const sw0 = await p.evaluate(() => window.rotundaLights());
    if (sw0.spots) await p.keyboard.press('l');
    await p.waitForTimeout(300);
    const off = (await p.evaluate(() => window.rotundaLightAudit())).lights.filter((f) => /diorama/.test(f.id || ''));
    const skyOff = await p.evaluate(() => window.rotundaLights());
    await p.keyboard.press('l'); await p.waitForTimeout(300);
    const on = (await p.evaluate(() => window.rotundaLightAudit())).lights.filter((f) => /diorama/.test(f.id || ''));
    T('Phím L tắt/bật đèn rọi tiểu cảnh, không đụng giếng trời O', off.every((f) => f.intensity === 0) && on.every((f) => f.intensity > 0) && skyOff.skylight === sw0.skylight, { off: off.map((f) => f.intensity), on: on.map((f) => f.intensity), sky: [sw0.skylight, skyOff.skylight] });
    // Người tham chiếu 1,80 m (chỉ QA)
    const hu = await p.evaluate(() => window.rotundaQaHuman(-3.4, 2.2, 0.4));
    T('Người tham chiếu human-reference.glb chuẩn hoá đúng 1,80 m (× WORLD_SCALE trong phòng)', hu && Math.abs(hu.heightM - 1.8) < 0.01 && Math.abs(hu.heightUnits - 1.8 * WS) < 0.02, hu);
    await p.evaluate(() => window.rotundaSetPose({ x: 2.5, z: 13, y: 2.1, yaw: -0.25, pitch: 0.12 })); await p.waitForTimeout(1500);
    await shot(p, 'room07-pilot-human.jpg');
    await p.evaluate(() => window.rotundaQaHuman(null));
    // Va chạm tiểu cảnh: không đi xuyên dây; trượt được; không kẹt
    const ob = L.obstacles.find((o) => o.tag === 'diorama'), front = ob.z + ob.rz;
    const safe = await p.evaluate(([f]) => ({ inRope: window.rotundaQaWalk.safe(0, f - 0.4), outside: window.rotundaQaWalk.safe(0, f + 0.3), side: window.rotundaQaWalk.safe(-10, f - 0.5), spawn: window.rotundaQaWalk.safe(0, 20), door: window.rotundaQaWalk.safe(0, 21.5) }), [front]);
    T('Va chạm tiểu cảnh: trong vòng dây chặn, ngoài dây đi được, điểm xuất hiện và cửa thông', !safe.inRope && safe.outside && !safe.side && safe.spawn && safe.door, safe);
    await p.evaluate(([f]) => window.rotundaSetPose({ x: 0, z: f + 2.5, y: 2.1, yaw: 0, pitch: 0 }), [front]);
    await p.keyboard.down('w'); await p.waitForTimeout(2200); await p.keyboard.up('w'); await p.waitForTimeout(200);
    const after = await p.evaluate(() => window.rotundaDiagnostics().pose);
    // Bước đi = dt × 6,6 m/s; dưới SwiftShader dt lớn nên điểm dừng cách mép ≤ một bước khung hình (≤ 0,22 s × 6,6 = 1,45).
    T('Đi thẳng vào tiểu cảnh bằng phím W: đã tiến lại gần, dừng TRƯỚC mép vùng an toàn, không xuyên dây', after.z >= front - 0.01 && after.z < front + 2.5 - 1.0 && after.z - front <= 1.46, { z: after.z, front, gap: +(after.z - front).toFixed(2) });
    await p.keyboard.down('s'); await p.waitForTimeout(600); await p.keyboard.up('s'); await p.waitForTimeout(200);
    const back = await p.evaluate(() => window.rotundaDiagnostics().pose);
    T('Không bị kẹt: lùi lại (S) rời mép được', back.z > after.z + 0.3, { from: after.z, to: back.z });
    // Picking từ ngoài hàng rào (thân + đầu)
    await p.evaluate(([f]) => window.rotundaSetPose({ x: 0, z: f + 1.2, y: 2.1, yaw: 0.45, pitch: 0.28 }), [front]);
    await p.waitForTimeout(800);
    const c = ctr(rex);
    const pk = await p.evaluate(([x, y, z]) => window.rotundaQaPick(x, y, z), [c[0], c[1] + 0.8, c[2]]);
    T('Picking T. rex từ ngoài hàng rào (thân) → mở hồ sơ trex', pk.ok && pk.id === 'trex', pk);
    await p.evaluate(() => document.querySelector('[data-close], .hp-modal-close, #closeSpecies')?.click());
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    // Picking xuyên kính: răng T. rex trong tủ case.glb
    const tooth = g('trex-tooth');
    await p.evaluate(([x, z]) => window.rotundaSetPose({ x: x + 3.2, z, y: 2.1, yaw: -Math.PI / 2, pitch: -0.12 }), [tooth.slotXZ[0], tooth.slotXZ[1]]);
    await p.waitForTimeout(900);
    const pt = await p.evaluate(([x, y, z]) => window.rotundaQaPick(x, y, z), ctr(tooth));
    T('Picking xuyên kính tủ case.glb: chọn được răng T. rex', pt.ok && pt.id === 'trex-tooth', pt);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await shot(p, 'room07-case-glb.jpg');
    T('Tủ kính case.glb (AR-09) dùng cho mẫu nhỏ; kính truyền qua (transmission) được thay bằng kính chung', G.caseGlb && G.caseGlb.source === 'AR-09' && G.caseGlb.count >= 1 && G.caseGlb.transmissionReplaced === true, G.caseGlb);
    // Tủ kính treo tường: có vật cản phía trước
    const wv = L.obstacles.filter((o) => o.tag === 'wall-vitrine');
    const wsafe = await p.evaluate((o) => o.map((q) => window.rotundaQaWalk.safe(q.x, q.z)), wv);
    T('Tủ kính treo tường: có vật cản, không đi xuyên tủ', wv.length >= 1 && wsafe.every((v) => v === false), { n: wv.length, wsafe });
    allErrs.push(...errs);
    await p.close();
  }

  // ---------- Đối chiếu: ?pilot=0 khôi phục bố cục §19; ?boost=2.5 bị giới hạn bởi trần, không nhân chồng ----------
  {
    const { p, errs } = await boot(b, '?pilot=0');
    await room(p, 7);
    const ex = await p.evaluate(() => window.rotundaExhibits());
    const L = await p.evaluate(() => window.rotundaQaLayout());
    const rex = ex.loaded.find((o) => o.slot === 'trex');
    T('?pilot=0: không tiểu cảnh, T. rex vẫn theo realScale (12,3 m × ×1,5)', rex && rex.boost === 1 && Math.abs(len(rex) - 12.3 * 1.5 * 3 / 2.2) < 0.05 && !L.plinths.some((q) => q.diorama), { len: len(rex) });
    allErrs.push(...errs);
    await p.close();
  }
  {
    const { p, errs } = await boot(b, '?showcase=0');
    await room(p, 7);
    const ex = await p.evaluate(() => window.rotundaExhibits());
    const rex = ex.loaded.find((o) => o.slot === 'trex');
    // Giai đoạn 4: ?showcase=0 (chế độ học tập) -> đúng realScale.boost (BIG_ANIMAL_BOOST 1,1), không nhân trưng bày.
    T('?showcase=0: T. rex = 12,3 m × 1,1 (realScale.boost), không chế độ trưng bày', rex && rex.real && rex.real.boost === 1.1 && Math.abs(len(rex) - 12.3 * 1.1 * 3 / 2.2 * rex.ceilingFit) < 0.05, rex && { len: len(rex), fit: rex.ceilingFit, real: rex.real });
    allErrs.push(...errs);
    await p.close();
  }

  // ---------- WP-A03: sảnh 00 ----------
  for (const vp of [{ width: 1600, height: 900 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    const { p, errs } = await boot(b, '', vp);
    await p.waitForTimeout(1500);
    await shot(p, `hall-${vp.width}x${vp.height}.jpg`);
    if (vp.width === 1600) {
      const L = await p.evaluate(() => window.rotundaQaLayout());
      const cases = L.obstacles.filter((o) => o.tag === 'case');
      T('Sảnh: 4 tủ trụ tròn với vật cản hình tròn', cases.length === 4 && cases.every((o) => o.r > 1 && o.r < 1.4), cases.map((o) => o.r));
      const cs = await p.evaluate((cs) => cs.map((o) => ({ c: window.rotundaQaWalk.safe(o.x, o.z), edge: window.rotundaQaWalk.safe(o.x + (o.r - 0.05) * 0.7071, o.z + (o.r - 0.05) * 0.7071), out: window.rotundaQaWalk.safe(o.x + (o.r + 0.1) * Math.sign(o.x) * 0.7071, o.z + (o.r + 0.1) * Math.sign(o.z) * 0.7071) })), cases);
      T('Sảnh: vật cản tròn chặn trong bán kính, ngoài bán kính đi được (không còn ô vuông 1,7)', cs.every((q) => !q.c && !q.edge && q.out), cs);
      T('Sảnh: 4 tủ trụ tròn, 2 phướn Burgundy, 2 lối dây inox đã dựng', L.named['round-vitrine'] === 4 && L.named['hall-banner'] === 2 && L.named['stanchions-inox'] === 2, L.named);
      const spawn = await p.evaluate(() => [window.rotundaQaWalk.safe(0, 15.1), ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => { const a = (k * 30 * Math.PI) / 180; return window.rotundaQaWalk.safe(14.8 * Math.sin(a), 14.8 * Math.cos(a)); })]);
      T('Sảnh: điểm xuất hiện cổng chính và 11 điểm trở về từ phòng đều an toàn', spawn.every(Boolean), spawn);
      const sk = await p.evaluate(() => window.rotundaHall()?.skeleton);
      T('Sảnh: Brachiosaurus dài đúng 22 m, không phóng thêm (Giai đoạn 4)', sk && sk.realLength === 22 && Math.abs(sk.size[0] - 22) <= 0.22, sk && { realLength: sk.realLength, size: sk.size });
      const ex = await p.evaluate(() => window.rotundaExhibits());
      const tri = ex.loaded.find((o) => o.slot === 'trilobite');
      const cx = (tri.min[0] + tri.max[0]) / 2, cz = (tri.min[2] + tri.max[2]) / 2, a = Math.atan2(cx, cz), r = Math.hypot(cx, cz) - 2.6;
      await p.evaluate(([x, z, a]) => window.rotundaSetPose({ x, z, y: 1.75, yaw: Math.PI - a, pitch: -0.12 }), [r * Math.sin(a), r * Math.cos(a), a]);
      await p.waitForTimeout(1000);
      await shot(p, 'hall-round-vitrine.jpg');
      const pk = await p.evaluate(([x, y, z]) => window.rotundaQaPick(x, y, z), ctr(tri));
      T('Sảnh: picking mẫu trong tủ trụ tròn xuyên kính cong', pk.ok && pk.id === 'trilobite', pk);
      await p.keyboard.press('Escape');
      await p.evaluate(() => window.rotundaSetPose({ x: 0, z: 9.5, y: 2.1, yaw: Math.PI, pitch: 0.05 })); await p.waitForTimeout(1200);
      await shot(p, 'hall-entry-banners.jpg');
    }
    allErrs.push(...errs);
    await p.close();
  }

  // ---------- Quét 11 phòng: tủ case.glb, điểm xuất hiện an toàn, cửa thông, ảnh contact sheet ----------
  {
    const { p, errs } = await boot(b);
    await p.evaluate(() => window.rotundaSetPose({ x: 0, z: 15.1, y: 2.1, yaw: 0, pitch: 0.04 })); await p.waitForTimeout(600);
    await shot(p, 'space-00.jpg');
    const rows = [];
    for (let z = 1; z <= 11; z++) {
      await room(p, z);
      const L = await p.evaluate(() => window.rotundaQaLayout());
      const G = await p.evaluate(() => window.rotundaGallery());
      const D = L.dims.D;
      const s = await p.evaluate((D) => ({ spawn: window.rotundaQaWalk.safe(0, 20 > D ? D - 2 : 20), door: window.rotundaQaWalk.safe(0, D - 0.4) }), D);
      const pose = await p.evaluate(() => window.rotundaDiagnostics().pose);
      const spawnSafe = await p.evaluate(([x, z]) => window.rotundaQaWalk.safe(x, z), [pose.x, pose.z]);
      const nCases = L.obstacles.filter((o) => o.tag === 'case').length;
      rows.push({ z, spawnSafe, door: s.door, nCases, caseGlb: G?.caseGlb || null, pilot: L.plinths.some((q) => q.diorama) });
      await shot(p, `space-${String(z).padStart(2, '0')}.jpg`);
    }
    T('11 phòng: điểm xuất hiện an toàn và cửa phòng thông', rows.every((r) => r.spawnSafe && r.door), rows.map((r) => [r.z, r.spawnSafe, r.door]));
    T('11 phòng: mọi phòng có tủ mẫu nhỏ đều dùng case.glb (instancing, đủ số tủ)', rows.every((r) => !r.nCases || (r.caseGlb && r.caseGlb.count === r.nCases && !r.caseGlb.error)), rows.map((r) => [r.z, r.nCases, r.caseGlb?.count, r.caseGlb?.error]));
    T('Tiểu cảnh chỉ ở phòng pilot 07 (chưa nhân rộng khi chưa nghiệm thu)', rows.filter((r) => r.pilot).map((r) => r.z).join() === '7', rows.filter((r) => r.pilot).map((r) => r.z));
    allErrs.push(...errs);
    await p.close();
  }

  T('Không có lỗi JavaScript trong toàn bộ test V2.1', allErrs.length === 0, allErrs.slice(0, 5));
  await b.close();
  const pass = results.filter((r) => r.ok).length;
  console.log(`\n${pass}/${results.length} PASS`);
  fs.writeFileSync(process.env.OUT || 'tools/tests/directive-v21-results.json', JSON.stringify({ date: new Date().toISOString(), pass, total: results.length, results }, null, 2));
  process.exit(pass === results.length ? 0 : 1);
})();
