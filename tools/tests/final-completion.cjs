// Kiểm thử Phase 1 — Final Completion (02/12): âm thanh, toàn màn hình, menu chọn phòng, tỉ lệ cổng chính, chuyển cảnh sách,
// panorama phủ kín vách cong, nhìn xuyên sảnh ↔ phòng, đèn hắt sàn + chùm sáng, bảng F3, khung hình đầu của sảnh chờ.
// Chạy: npx vite build && npx vite preview --port 4173, rồi `node tools/tests/final-completion.cjs` (URL=… để đổi địa chỉ).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const results = [];
  const T = (name, pass, detail = '') => { const d = typeof detail === 'string' ? detail : JSON.stringify(detail); results.push({ name, pass: !!pass, detail: d }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name} — ${d}`); };
  const waitLoad = () => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 });
  const room = async (n) => { await p.evaluate((r) => document.querySelector(`#roomList [data-room="${r}"]`).click(), n); await p.waitForTimeout(300); await waitLoad(); await p.waitForTimeout(800); };

  // --- 7.1 Khung hình đầu: chỉ màn tải (logo + thông điệp), sổ tay chưa hiện
  await p.goto(process.env.URL || 'http://127.0.0.1:4173/', { waitUntil: 'commit' });
  await p.waitForSelector('#bootCover, #lobby', { timeout: 15000 });
  const first = await p.evaluate(() => {
    const mm = document.getElementById('mainMenu');
    const book = document.querySelector('.lobby-book');
    return { menuVisible: mm ? getComputedStyle(mm).visibility : 'none', bootOrLobby: !!(document.getElementById('bootCover') || document.querySelector('#lobby.open')),
      logo: !!document.querySelector('#bootCover img, #lobby .lobby-logo'), bookOpacity: book ? getComputedStyle(book).opacity : 'chưa tạo' };
  });
  T('Sảnh chờ: khung hình đầu chỉ có logo + thông điệp, không ló sổ tay/sách', first.menuVisible === 'hidden' && first.bootOrLobby && first.logo && (first.bookOpacity === 'chưa tạo' || first.bookOpacity === '0'), first);

  // --- 7.2 Sách đóng trùng khung trang của sổ tay mở
  await p.waitForFunction(() => window.rotundaLobby?.().state === 'done', null, { timeout: 180000 });
  const lobby = await p.evaluate(() => window.rotundaLobby());
  const fb = await p.evaluate(() => { const r = document.querySelector('#mainMenu .fieldBook').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
  const br = lobby.bookRect;
  T('Sách đóng cùng vị trí/kích thước trang phải của sổ tay mở (không nhảy scale)', br && Math.abs(br.closed[2] - fb[2] / 2) <= 2 && Math.abs(br.closed[3] - fb[3]) <= 2 && Math.abs(br.closed[0] - (fb[0] + fb[2] / 2)) <= 2, { bookRect: br, fieldBook: fb });
  T('Sảnh chờ: loading → book → opening → done, tiến độ thật', lobby.history.map((h) => h.state).join('→') === 'loading→book→opening→done' && lobby.steps.every((s) => s.ok), lobby.history.map((h) => `${h.state}@${h.t}`).join(' '));
  const pre = await p.evaluate(() => window.rotundaAudio());
  T('Âm thanh: không phát trước thao tác người dùng (autoplay policy)', !pre.unlocked && !pre.bgm, { unlocked: pre.unlocked, ctx: pre.ctx });

  // --- 10 Audio
  await p.click('#enterBtn'); await p.waitForTimeout(400); await waitLoad();
  await p.waitForFunction(() => window.rotundaHall?.() && (window.rotundaHall().loaded.length + window.rotundaHall().failed.length) >= window.rotundaHall().jobs, null, { timeout: 600000 });
  await p.waitForFunction(() => window.rotundaAudio().bgm && !window.rotundaAudio().bgm.paused, null, { timeout: 20000 }).catch(() => {});
  let a = await p.evaluate(() => window.rotundaAudio());
  T('Âm thanh: 36 SFX đăng ký, đủ đường dẫn manifest', a.registered === 36 && a.inManifest === 36, { registered: a.registered, inManifest: a.inManifest, phase1: a.phase1 });
  T('Âm thanh: mở khoá sau thao tác, nhạc nền duy nhất bgm-rotunda-of-life.mp3 phát lặp', a.unlocked && a.bgm && /bgm-rotunda-of-life\.mp3$/.test(a.bgm.url) && a.bgm.loop && !a.bgm.paused, a.bgm);
  T('Âm thanh: mặc định Master 80 / BGM 25 / UI 60 / Narration 100 / Env 35', JSON.stringify([a.prefs.master, a.prefs.bgm, a.prefs.ui, a.prefs.narration, a.prefs.env]) === '[0.8,0.25,0.6,1,0.35]', a.prefs);
  T('Âm thanh: vào bảo tàng phát enter-museum, không kèm click chung', a.log.some((l) => l.id === 'enter-museum') && !a.log.some((l) => l.id === 'click'), a.log.map((l) => l.id).join(','));
  await p.waitForFunction(() => window.rotundaAudio().loaded >= 15, null, { timeout: 30000 }).catch(() => {});
  a = await p.evaluate(() => window.rotundaAudio());
  T('Âm thanh: SFX Phase 1 giải mã được', a.loaded >= 21 && !Object.keys(a.errors).length, { loaded: a.loaded, errors: a.errors });
  const t0 = a.bgm.time;
  await room(4);
  let a2 = await p.evaluate(() => window.rotundaAudio());
  T('BGM không khởi động lại khi chuyển phòng/màn tải (thời gian tiếp tục tăng)', a2.bgm.time >= t0 && !a2.bgm.paused && a2.log.some((l) => l.id === 'enter-room'), { before: t0, after: a2.bgm.time });
  // Thuyết minh -> duck
  // Thuyết minh dạng audio (V5 phát file thuyết minh bằng new Audio): dùng tạm một file SFX dài làm nguồn thuyết minh.
  const duck = await p.evaluate(async () => {
    const n = new Audio('assets/audio/ui/ui-certificate.mp3'); n.loop = true; await n.play().catch(() => {});
    await new Promise((r) => setTimeout(r, 700)); const r1 = window.rotundaAudio();
    n.pause(); await new Promise((r) => setTimeout(r, 1500)); const r2 = window.rotundaAudio();
    const tts = 'speechSynthesis' in window;
    return { during: r1.buses.bgm, ducked: r1.bgm.ducked, after: r2.buses.bgm, narrationVolume: n.volume, ttsHooked: tts && /speak/.test(String(speechSynthesis.speak)) };
  });
  T('BGM giảm khi có thuyết minh và hồi lại sau đó', duck.ducked && duck.during < 0.25 * 0.6 && duck.after > 0.2, duck);
  // Phim -> tạm dừng, tiếp tục đúng vị trí
  const film = await p.evaluate(async () => {
    const before = window.rotundaAudio().bgm.time;
    const v = document.createElement('video'); v.muted = true; document.body.append(v); v.play().catch(() => {});
    await new Promise((r) => setTimeout(r, 600));
    const mid = window.rotundaAudio().bgm;
    v.remove(); await new Promise((r) => setTimeout(r, 900));
    const after = window.rotundaAudio().bgm;
    return { before, pausedDuring: mid.paused, timeDuring: mid.time, resumed: !after.paused, timeAfter: after.time };
  });
  T('BGM tạm dừng khi phát phim, phát tiếp đúng vị trí', film.pausedDuring && film.resumed && film.timeAfter >= film.timeDuring && film.timeDuring - film.before < 1, film);
  // Thiết lập lưu
  await p.evaluate(() => { document.getElementById('settingsToggle').click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const i = document.getElementById('vol-bgm'); i.value = '40'; i.dispatchEvent(new Event('input')); const m = document.getElementById('prefHoverSfx'); m.click(); });
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('rotunda-audio-v1')));
  T('Thiết lập âm thanh: thanh trượt + tắt hover được lưu', saved.bgm === 0.4 && saved.hover === false, saved);
  await p.evaluate(() => document.getElementById('audioReset').click());
  const rs = await p.evaluate(() => ({ s: JSON.parse(localStorage.getItem('rotunda-audio-v1')), ui: document.getElementById('vol-bgm').value }));
  T('Thiết lập âm thanh: khôi phục mặc định', rs.s.bgm === 0.25 && rs.s.hover === true && rs.ui === '25', rs);
  await p.evaluate(() => document.getElementById('prefMute').click());
  await p.waitForTimeout(500);
  const mute = await p.evaluate(() => window.rotundaAudio().buses.master);
  await p.evaluate(() => document.getElementById('prefMute').click());
  T('Tắt toàn bộ âm thanh đưa bus Master về 0', mute < 0.05, { master: mute });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);

  // --- 5.3 Menu chọn phòng (đang ở phòng 04)
  await p.keyboard.press('m'); await p.waitForTimeout(400);
  const rm = await p.evaluate(() => ({ ...window.rotundaHud().roomMenu, focus: document.activeElement?.dataset.go }));
  T('Menu chọn phòng mở được trong phòng (phím M), đủ sảnh + 11 phòng, focus phòng hiện tại', rm.open && rm.cards === 12 && rm.current === '4' && rm.focus === '4', rm);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await waitLoad(); await p.waitForTimeout(600);
  T('Menu chọn phòng: bàn phím (mũi tên + Enter) chuyển sang phòng 05', (await p.evaluate(() => window.rotundaDiagnostics().zone)) === 5);
  await p.evaluate(() => document.getElementById('roomsToggle').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#roomMenu [data-go="0"]').click()); await p.waitForTimeout(300); await waitLoad(); await p.waitForTimeout(600);
  T('Menu chọn phòng: quay lại sảnh', (await p.evaluate(() => window.rotundaDiagnostics().zone)) === 0);
  a = await p.evaluate(() => window.rotundaAudio());
  T('Âm thanh: mở/đóng lớp phủ, chọn phòng, về sảnh có SFX', ['panel-open', 'panel-close', 'enter-room'].every((id) => a.log.some((l) => l.id === id)), a.log.map((l) => l.id).join(','));

  // --- 3.1 Cổng chính / 2.1 bộ xương / 6.2–6.3 ánh sáng
  const h = await p.evaluate(() => window.rotundaHall());
  const g = h.gate;
  T('Cổng chính phóng đều, lớn hơn cổng phòng (≥ ×1.25), còn khoảng hở với architrave và chân cột', g.scale >= 1.25 && g.ratio.w === g.ratio.h && g.mainGate.clearArchitrave > 0 && g.mainGate.clearColumnBase > 0, { room: g.roomGate, main: g.mainGate, limitedBy: g.limitedBy, max: [g.maxByArchitrave, g.maxByColumns] });
  T('Cửa chính GLB phóng cùng hệ số (không méo)', Math.abs(h.door.size[0] / h.door.sizeRoomScale[0] - g.scale) < 0.02 && Math.abs(h.door.size[1] / h.door.sizeRoomScale[1] - g.scale) < 0.02, h.door);
  T('Bộ xương: phóng một lần, không xuyên mái (giới hạn đo được)', h.skeleton?.final?.applied >= 1 && h.skeleton.final.applied <= h.skeleton.final.requested, h.skeleton?.final);
  T('Đèn hắt sàn floor-uplight.glb đặt thật + nguồn sáng thật lên bộ xương', h.uplights?.fixtures >= 13 && h.lightLayers?.uplight >= 1, { uplights: h.uplights, layers: h.lightLayers });
  T('Chùm sáng nhìn thấy: 1 draw call cho đèn rọi + đèn hắt', h.lightLayers?.beams?.real >= 3 && h.lightLayers.beams.fake === 12 && h.lightLayers.beams.drawCalls === 1, h.lightLayers?.beams);
  T('Mái vòm không còn hoa (patera hình học), khối vuông đầu cột có phù điêu mới', h.ornament?.domeRosettes === 0 && h.ornament.domePaterae > 0 && h.ornament.ressaut?.count === 12, { domeRosettes: h.ornament?.domeRosettes, paterae: h.ornament?.domePaterae, ressaut: h.ornament?.ressaut });

  // --- 3.3 Nhìn xuyên
  await p.waitForFunction(() => window.rotundaHall().seeThrough?.hall >= 11, null, { timeout: 60000 }).catch(() => {});
  let st = await p.evaluate(() => window.rotundaHall().seeThrough);
  T('Nhìn xuyên: sảnh đã chụp tầm nhìn từ 11 cổng (cho phía phòng)', st.hall >= 11, st);
  await room(7);
  await p.waitForFunction(() => window.rotundaGallery?.()?.seeThrough?.roomCaptured, null, { timeout: 60000 }).catch(() => {});
  const gal = await p.evaluate(() => window.rotundaGallery());
  T('Nhìn xuyên: trong phòng, khung cửa hiện ảnh thật của sảnh', gal.seeThrough?.hallView === 'captured', gal.seeThrough);
  T('Panorama phủ trọn vách cong (π rad, chạm hai đầu), kéo giãn hợp lý', gal.painting?.status === 'ok' && gal.painting.coverage?.fullApse && Math.abs(gal.painting.coverage.arcRad - Math.PI) < 1e-3 && gal.painting.stretch <= 2.0, gal.painting);
  T('Phòng: chùm sáng nhấn hiện vật', gal.beams >= 2, { beams: gal.beams, layers: gal.layers });
  await room(0);
  st = await p.evaluate(() => window.rotundaHall().seeThrough);
  T('Nhìn xuyên: từ sảnh, cổng phòng 07 hiện ảnh chụp thật của phòng', st.passages?.[6] === 'captured' && st.room >= 1, st);

  // --- 11 Fullscreen
  await p.evaluate(() => window.rotundaSetPose({ x: 3, z: 9, yaw: 2.4, pitch: 0.1 })); await p.waitForTimeout(300);
  const before = await p.evaluate(() => ({ pose: window.rotundaDiagnostics().pose, t: window.rotundaAudio().bgm.time, calls: window.rotundaPerf().calls, geos: window.rotundaPerf().geometries }));
  await p.click('#fullscreenToggle'); await p.waitForTimeout(900);
  const on = await p.evaluate(() => ({ hud: window.rotundaHud(), pose: window.rotundaDiagnostics().pose, t: window.rotundaAudio().bgm.time, size: window.rotundaPerf().cssSize, geos: window.rotundaPerf().geometries }));
  await p.click('#fullscreenToggle'); await p.waitForTimeout(900);
  const off = await p.evaluate(() => ({ hud: window.rotundaHud(), pose: window.rotundaDiagnostics().pose, t: window.rotundaAudio().bgm.time }));
  const samePose = (x, y) => ['x', 'z', 'yaw', 'pitch'].every((k) => Math.abs(x[k] - y[k]) < 1e-6);
  T('Toàn màn hình bật/tắt từ nút (native hoặc toàn khung nhìn)', (on.hud.fullscreen || on.hud.viewportFs) && !off.hud.fullscreen && !off.hud.viewportFs, { native: on.hud.fsNative, on: on.hud.fullscreen, viewport: on.hud.viewportFs });
  T('Toàn màn hình: giữ camera, không dựng lại cảnh, nhạc nền không khởi động lại', samePose(before.pose, on.pose) && samePose(before.pose, off.pose) && on.t >= before.t && off.t >= on.t && on.geos === before.geos, { before, on: { pose: on.pose, t: on.t, geos: on.geos }, off: { t: off.t } });

  // --- 12 F3
  await p.keyboard.press('F3'); await p.waitForTimeout(1300);
  const dbg = await p.evaluate(() => ({ on: window.rotundaHud().debug, text: document.getElementById('hpDebug').innerText }));
  T('Bảng F3: FPS, frame time, draw call, tam giác, DPR, độ phân giải, render scale, preset, số đèn', dbg.on && ['FPS', 'Khung hình', 'Draw call', 'Tam giác', 'DPR', 'Render scale', 'Độ phân giải 3D', 'Preset', 'Nguồn sáng'].every((k) => dbg.text.includes(k)), dbg.text.replace(/\n/g, ' | '));
  await p.keyboard.press('F3');
  T('Không có lỗi JS chưa xử lý', errs.length === 0, errs.join(' | '));

  const out = process.env.S ? `${process.env.S}/final-completion-results.json` : null;
  if (out) require('fs').writeFileSync(out, JSON.stringify({ results, gate: h.gate, skeleton: h.skeleton, uplights: h.uplights, lightLayers: h.lightLayers, seeThrough: st, painting: gal.painting, audio: await p.evaluate(() => window.rotundaAudio()) }, null, 1));
  console.log(`${results.filter((r) => r.pass).length}/${results.length} PASS`);
  await b.close();
})();
