// Giai đoạn 5–6 (04–05/12): kích thước 11 phòng theo roomConfig (+ ROOM_FIT), camera FOV 48° và điểm vào tự căn (mét thật × WORLD_SCALE), bố trí dọc lối giữa, ?roomsize=0 quay về V5.
// Chạy: npx vite build && npx vite preview --port 4173 ; node tools/tests/phase5-rooms.cjs   (URL=…, SHOTS=thư mục ảnh)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const SHOTS = process.env.SHOTS || '';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const T = (n, c, d) => { results.push({ n, ok: !!c, d }); console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 700) : '')); };

(async () => {
  const root = path.resolve(__dirname, '../..');
  const { roomConfig } = await import(pathToFileURL(path.join(root, 'src/data/realScale.js')).href);
  const { ROOM_FIT, LEGACY_GALLERY_DIMS, PHASE5_ROOMS } = await import(pathToFileURL(path.join(root, 'src/data/roomDims.js')).href);
  const b = await chromium.launch({ args: ARGS });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const waitLoad = () => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));
  const open = async (url) => {
    await p.goto(url);
    await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 300000 }).catch(() => {});
    await p.click('#enterBtn'); await waitLoad();
  };
  const room = async (k) => { await p.evaluate((z) => window.rotundaLearning.act.room(z), k); await waitLoad(); await p.waitForTimeout(1500); };
  const state = () => p.evaluate(async () => ({ L: window.rotundaRoomLayout(), ex: await window.rotundaExhibits(), map: document.getElementById('mapSvg')?.innerHTML.length || 0 }));
  const m = (v, ws) => +(v / ws).toFixed(2);

  await open(URL);
  for (const z of PHASE5_ROOMS) {
    await room(z);
    const { L, ex, map } = await state();
    const ws = L.ws, c = { ...(roomConfig[z] || roomConfig.default), ...(ROOM_FIT[z] || {}) };
    const got = { width: m(2 * L.dim.R, ws), depth: m(L.dim.R + L.dim.D, ws), wall: m(L.dim.H, ws), top: m(L.dim.H + (L.dim.vault?.rise || 0), ws) };
    const near = (a, e) => Math.abs(a - e) <= 0.05;
    T(`Phòng ${String(z).padStart(2, '0')}: kích thước theo roomConfig (rộng ${c.width} · sâu ${c.depth} · tường ${c.wallHeight} · đỉnh vòm ${c.domeTop} m)`, near(got.width, c.width) && near(got.depth, c.depth) && near(got.wall, c.wallHeight) && near(got.top, c.domeTop), got);
    const lim = ex.loaded.filter((o) => o.real?.limitedBy);
    T(`Phòng ${String(z).padStart(2, '0')}: không hiện vật nào bị thu nhỏ để vừa trần/vòm`, !lim.length, lim.map((o) => [o.slot, o.real.limitedBy]));
    const out = ex.loaded.filter((o) => Math.abs(o.min[0]) > L.dim.R || Math.abs(o.max[0]) > L.dim.R || o.max[2] > L.dim.D);
    T(`Phòng ${String(z).padStart(2, '0')}: mọi hiện vật nằm trong tường`, !out.length, out.map((o) => o.slot));
    T(`Phòng ${String(z).padStart(2, '0')}: bản đồ mini vẽ theo kích thước mới`, map > 0, { svg: map });
    // Giai đoạn 6: camera mắt người
    T(`Phòng ${String(z).padStart(2, '0')}: camera FOV 48°, điểm vào thấy trọn hiện vật chính`, L.fov === 48 && !!L.spawn?.fits && L.spawn.pitch >= 0, { fov: L.fov, spawn: L.spawn && { d_m: L.spawn.d_m, fits: L.spawn.fits, id: L.spawn.id } });
    if (z === 6) {
      const br = ex.loaded.find((o) => o.slot === 'brachiosaurus');
      T('Phòng 06: Brachiosaurus phục dựng đặt dọc lối giữa (trục dài theo z)', br && (br.max[2] - br.min[2]) > 4 * (br.max[0] - br.min[0]), br && { x: m(br.max[0] - br.min[0], ws), z: m(br.max[2] - br.min[2], ws) });
      const sk = ex.loaded.find((o) => o.slot === 'brachiosaurus-skeleton');
      T('Phòng 06: bộ xương Brachiosaurus đủ 22 m (không còn bị vòm thu nhỏ)', sk && Math.abs(m(sk.max[0] - sk.min[0], ws) / 22 - 1) <= 0.03, sk && { len: m(sk.max[0] - sk.min[0], ws), top: m(sk.max[1], ws) });
    }
    if (z === 7) {
      const sk = ex.loaded.find((o) => o.slot === 'trex-skeleton');
      T('Phòng 07: bộ xương T. rex đặt dọc lối giữa', sk && (sk.max[2] - sk.min[2]) > 3 * (sk.max[0] - sk.min[0]), sk && { x: m(sk.max[0] - sk.min[0], ws), z: m(sk.max[2] - sk.min[2], ws) });
    }
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `room-${String(z).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 80 }); }
  }
  T('Cả 11 phòng đã chuyển sang roomConfig', PHASE5_ROOMS.length === 11, PHASE5_ROOMS);
  let L;
  // Rollback
  await open(URL + (URL.includes('?') ? '&' : '?') + 'roomsize=0');
  await room(6);
  ({ L } = await state());
  T('?roomsize=0: phòng 06 quay về kích thước V5', L.dim.R === LEGACY_GALLERY_DIMS[6].R && L.dim.D === LEGACY_GALLERY_DIMS[6].D && L.dim.vault?.rise === LEGACY_GALLERY_DIMS[6].vault.rise, L.dim);
  T('Không có lỗi trang', !errs.length, errs.slice(0, 3));
  await b.close();
  const ok = results.filter((r) => r.ok).length;
  console.log(`${ok}/${results.length} PASS`);
  process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
