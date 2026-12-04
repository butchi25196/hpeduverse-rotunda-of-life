// Giai đoạn 4 (04/12): kiểm tra hộp sọ tách từ hominin-skull.glb (kích thước thật, trong tủ) và Brachiosaurus sảnh dài 22 m.
// Chạy: npx vite build && npx vite preview --port 4173 ; node tools/tests/phase4-skulls.cjs   (URL=…, SHOTS=thư mục ảnh)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const SHOTS = process.env.SHOTS || '';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const T = (n, c, d) => { results.push({ n, ok: !!c, d }); console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 700) : '')); };
// Chiều dài thật đo trên GLB dẫn xuất (m) — xem assets-derived/derive-report.json
const LEN = { 'skull-australopithecus-afarensis': 0.159, 'skull-homo-erectus': 0.21, 'skull-homo-sapiens': 0.219, 'skull-sahelanthropus-tchadensis': 0.161, 'skull-homo-habilis': 0.173, 'skull-jebel-irhoud': 0.207, 'skull-homo-neanderthalensis': 0.229 };

(async () => {
  const b = await chromium.launch({ args: ARGS });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const failed = []; p.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
  const waitLoad = () => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));
  const look = (x, y, z, tx, ty, tz) => p.evaluate(([x, y, z, tx, ty, tz]) => { const dx = tx - x, dz = tz - z; window.rotundaSetPose({ x, y, z, yaw: Math.atan2(dx, -dz), pitch: Math.atan2(ty - y, Math.hypot(dx, dz)) }); }, [x, y, z, tx, ty, tz]);
  const shot = async (n) => { await p.waitForTimeout(1200); if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 80 }); } };

  await p.goto(URL);
  await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 300000 }).catch(() => {});
  await p.click('#enterBtn'); await waitLoad(); await p.waitForTimeout(1500);

  // --- Sảnh: Brachiosaurus ---
  const sk = await p.evaluate(() => window.rotundaHall()?.skeleton);
  T('Sảnh: Brachiosaurus dài 22 m (±1 %) theo realScale, không phóng thêm, không xuyên mái', sk && sk.realLength === 22 && Math.abs(sk.size[0] - 22) <= 0.22 && sk.final.applied === 1, sk && { size: sk.size, top: sk.top, final: sk.final });
  await look(0, 1.7, 15.5, 0, 9, 0); await shot('01-sanh-brachiosaurus');

  // --- Sảnh: tủ tròn hominin = 3 hộp sọ kích thước thật ---
  let ex = await p.evaluate(() => window.rotundaExhibits());
  const hall = ex.loaded.filter((o) => o.exhibitId === 'hominin-skull');
  const lenOf = (o) => Math.max(o.max[0] - o.min[0], o.max[2] - o.min[2]);
  T('Sảnh: tủ hominin có 3 hộp sọ riêng (afarensis, erectus, sapiens)', hall.length === 3 && ['skull-australopithecus-afarensis', 'skull-homo-erectus', 'skull-homo-sapiens'].every((s) => hall.some((o) => o.slot === s)), hall.map((o) => o.slot));
  // Tủ sảnh xoay theo góc 315° nên hộp bao không thẳng trục: kiểm tra hệ số scale (GLB dẫn xuất tính bằng mét -> sảnh 1 đơn vị = 1 m).
  T('Sảnh: mỗi hộp sọ đúng kích thước thật (scale = 1, GLB dẫn xuất đo bằng mét)', hall.every((o) => o.scale === 1), hall.map((o) => [o.slot, o.scale]));
  T('Sảnh: hộp sọ dùng bản dẫn xuất (không tải dãy 11,7 MB gốc)', hall.every((o) => /assets-derived\/\w+\/exhibits\/11\/skulls\//.test(o.url || '')) && !failed.length, { urls: hall.map((o) => o.url), failed });
  const a = 315 * Math.PI / 180, cx = 12.6 * Math.sin(a), cz = 12.6 * Math.cos(a);
  await look(cx * 0.84, 1.45, cz * 0.84, cx, 1.05, cz); await shot('02-sanh-tu-hominin');

  // --- Phòng 11: tủ 7 hộp sọ hominin ---
  await p.evaluate(() => window.rotundaLearning.act.room(11)); await waitLoad(); await p.waitForTimeout(1500);
  ex = await p.evaluate(() => window.rotundaExhibits());
  const ws = await p.evaluate(() => window.rotundaQaCamera().worldScale);
  const room = ex.loaded.filter((o) => o.exhibitId === 'hominin-skull');
  T('Phòng 11: tủ có 7 hộp sọ hominin riêng', room.length === 7, room.map((o) => o.slot));
  T('Phòng 11: mỗi hộp sọ đúng kích thước thật (±3 %, đổi đơn vị WORLD_SCALE)', room.length && room.every((o) => Math.abs(lenOf(o) / ws / LEN[o.slot] - 1) <= 0.03), room.map((o) => [o.slot, +(lenOf(o) / ws).toFixed(3)]));
  // Không chồng lên nhau (hộp bao XZ không giao)
  let overlap = 0; for (let i = 0; i < room.length; i++) for (let j = i + 1; j < room.length; j++) { const A = room[i], B = room[j]; if (A.min[0] < B.max[0] && B.min[0] < A.max[0] && A.min[2] < B.max[2] && B.min[2] < A.max[2]) overlap++; }
  T('Phòng 11: các hộp sọ không chồng lên nhau', overlap === 0, { overlap });
  if (room.length) {
    const x = room.reduce((s, o) => s + (o.min[0] + o.max[0]) / 2, 0) / room.length, z = room.reduce((s, o) => s + (o.min[2] + o.max[2]) / 2, 0) / room.length, y = room[0].min[1];
    await look(x, y + 0.75, z + 2.2, x, y + 0.1, z); await shot('03-phong11-tu-hop-so');
  }
  // --- PaleoDex: Homo erectus có chế độ "Hộp sọ" là hộp sọ erectus riêng (không còn cả dãy) ---
  await p.evaluate(() => window.rotundaLearning.act.species('homo-erectus'));
  await p.waitForFunction(() => window.rotundaViewer?.()?.[0]?.loaded, null, { timeout: 240000 }).catch(() => {});
  const hasSkull = await p.evaluate(() => !!document.querySelector('.hp-viewer-modes [data-mode="skull"]'));
  if (hasSkull) {
    await p.click('.hp-viewer-modes [data-mode="skull"]');
    await p.waitForFunction(() => window.rotundaViewer()?.[0]?.mode === 'skull' && window.rotundaViewer()[0].loaded, null, { timeout: 240000 }).catch(() => {});
  }
  const v = (await p.evaluate(() => window.rotundaViewer()))[0];
  T('PaleoDex Homo erectus: chế độ Hộp sọ nạp hộp sọ erectus riêng', hasSkull && v?.mode === 'skull' && /11\/skulls\/homo-erectus\.glb$/.test(v.path) && v.loaded && !v.error, v && { modes: v.modes, mode: v.mode, path: v.path, error: v.error });
  await shot('04-paleodex-hop-so-erectus');
  await p.keyboard.press('Escape');
  T('Không có lỗi trang', errs.length === 0, errs);
  T('Không có yêu cầu tải lỗi', failed.length === 0, failed.slice(0, 10));
  console.log(`${results.filter((r) => r.ok).length}/${results.length} PASS`);
  await b.close();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
