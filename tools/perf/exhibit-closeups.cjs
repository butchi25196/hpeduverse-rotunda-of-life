// Giai đoạn 4 — ảnh cận cảnh từng hiện vật có trong realScale.js (kiểm tra bằng mắt: tư thế, giá đỡ, chạm mặt đỡ, nhãn).
// Chạy: npx vite preview --port 4173 ; node tools/perf/exhibit-closeups.cjs   (SHOTS=thư mục, ROOMS=0,1,7 để chọn phòng)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const URL = process.env.URL || 'http://127.0.0.1:4173/';
const SHOTS = process.env.SHOTS || 'docs/perf/phase-4/closeups';
const ROOMS = (process.env.ROOMS || '0,1,2,3,4,5,6,7,8,9,10,11').split(',').map(Number);
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch({ args: ARGS });
  const p = await b.newPage({ viewport: { width: 960, height: 640 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const waitLoad = () => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));
  await p.goto(URL);
  await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 300000 }).catch(() => {});
  await p.click('#enterBtn'); await waitLoad();
  await p.addStyleTag({ content: '#hudRoot,.hp-hud,#hotspots,.hp-map,.hp-toast{visibility:hidden!important}' }).catch(() => {});
  for (const zone of ROOMS) {
    if (zone === 0) await p.evaluate(() => window.rotundaLearning.act.hall()); else await p.evaluate((k) => window.rotundaLearning.act.room(k), zone);
    await waitLoad(); await p.waitForTimeout(1000);
    const ex = await p.evaluate(() => window.rotundaExhibits());
    for (const o of ex.loaded) {
      if (!o.real && !/^skull-/.test(o.slot)) continue;
      const c = [(o.min[0] + o.max[0]) / 2, (o.min[1] + o.max[1]) / 2, (o.min[2] + o.max[2]) / 2];
      const size = Math.max(o.max[0] - o.min[0], o.max[1] - o.min[1], o.max[2] - o.min[2]);
      const dist = Math.max(0.9, size * 1.35), eyeY = Math.max(c[1] + size * 0.25, 1.2);
      // nhìn từ phía có lối đi: hướng về tâm phòng (x = 0) hoặc +z
      let dx = -c[0], dz = 6; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
      const ex_ = c[0] + dx * dist, ez = c[2] + dz * dist;
      await p.evaluate(([x, y, z, tx, ty, tz]) => { const ddx = tx - x, ddz = tz - z; window.rotundaSetPose({ x, y, z, yaw: Math.atan2(ddx, -ddz), pitch: Math.atan2(ty - y, Math.hypot(ddx, ddz)) }); }, [ex_, eyeY, ez, c[0], c[1], c[2]]);
      await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(SHOTS, `${String(zone).padStart(2, '0')}-${o.slot}.jpg`), type: 'jpeg', quality: 70 });
    }
    console.log('xong không gian', zone);
  }
  console.log('lỗi trang:', errs.length, errs.slice(0, 3));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
