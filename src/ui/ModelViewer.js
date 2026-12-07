// Trình xem mô hình tương tác cho PaleoDex và Legacy of Life (Master Directive V2.0 mục 26–28, 34).
// KHÔNG phải renderer thứ hai: mỗi khung hình, renderer WebGL DUY NHẤT của bảo tàng vẽ cảnh xem mẫu vào một vùng scissor
// góc dưới trái của canvas chính, chép vùng đó sang <canvas 2D> trong hộp thoại (drawImage, cùng tác vụ), rồi mới vẽ cảnh tham
// quan đè lên như thường. Camera tham quan, vị trí và trạng thái phòng không bị đụng tới; đóng hộp thoại là trở lại đúng chỗ.
// GLB lấy từ cache AssetManager (cùng bản đã nạp cho phòng trưng bày), chỉ clone cây đối tượng.
// 07/12 (Nghia: "hồ sơ hiện vật phải vào sâu không gian 3D toàn màn hình để thấy sự chênh lệch so với con người"):
// nút "Vào không gian so sánh 3D" phủ toàn màn hình, đứng ở tầm mắt người (1,6 m) cạnh mẫu ĐÚNG KÍCH THƯỚC THẬT và người 1,80 m,
// sàn lưới 1 m, thước đo chiều dài; đi bằng W A S D / mũi tên, kéo chuột để nhìn, "Nhìn toàn cảnh" để xoay quanh. Esc để thoát.
// Vẫn chỉ một renderer: trong lúc phủ màn hình, vòng render bảo tàng bỏ vẽ cảnh tham quan (viewerCovers()).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { assets } from '../core/AssetManager.js';
import { DEV_MODE } from '../core/devMode.js';

export const HUMAN_REFERENCE = { path: 'assets/models/human-reference.glb', height: 1.8 };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let host = null; // { renderer, tier() }
const views = new Set();
/** Gọi một lần khi bộ dựng Three.js của bảo tàng sẵn sàng. */
export function attachViewerHost(h) { host = h; }
/** Gọi trong vòng render của bảo tàng, TRƯỚC khi vẽ cảnh tham quan. */
export function viewerPass(renderer) { for (const v of views) v.draw(renderer); }
export const viewerReport = () => [...views].map((v) => v.report());
export const viewerActive = () => views.size > 0;
/** Có trình xem đang phủ toàn màn hình (bảo tàng không cần vẽ cảnh tham quan phía sau). */
export const viewerCovers = () => [...views].some((v) => v.covers?.());
const EYE = 1.6; // tầm mắt người xem (m), như camera tham quan
const fmtM = (v) => (v < 1 ? `${Math.round(v * 100)} cm` : `${(Math.round(v * (v >= 10 ? 10 : 100)) / (v >= 10 ? 10 : 100)).toLocaleString('vi-VN')} m`);

/** Nhãn chữ nổi trong cảnh (sprite) cỡ CỐ ĐỊNH trên màn hình (không phình to khi đứng gần): h ≈ tỉ lệ chiều cao khung. */
function labelSprite(text, h = 0.042, { color = '#f2ebdd', bg = 'rgba(32,21,14,0.82)', border = '#d9bd86' } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), fs = 56, pad = 22;
  g.font = `600 ${fs}px "Be Vietnam Pro", "Segoe UI", sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + pad * 2, hh = fs + pad * 1.4;
  c.width = w; c.height = hh;
  g.font = `600 ${fs}px "Be Vietnam Pro", "Segoe UI", sans-serif`;
  g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = 4;
  const r = 18; g.beginPath(); g.roundRect ? g.roundRect(2, 2, w - 4, hh - 4, r) : g.rect(2, 2, w - 4, hh - 4); g.fill(); g.stroke();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, hh / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false }));
  s.scale.set(h * w / hh, h, 1); s.renderOrder = 10;
  return s;
}

/** Thước dây trên sàn dọc chiều dài [x0, x1] ở z, vạch mỗi `step` mét. */
function floorTape(x0, x1, z, step) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xd9bd86 }), dark = new THREE.MeshBasicMaterial({ color: 0x20150e });
  const L = x1 - x0, band = new THREE.Mesh(new THREE.BoxGeometry(L, 0.012, 0.09), mat);
  band.position.set((x0 + x1) / 2, 0.008, z); g.add(band);
  for (let i = 0; i <= Math.floor(L / step + 1e-6); i++) {
    const major = i % 5 === 0 || i === 0;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, major ? 0.32 : 0.18), major ? mat : dark);
    tick.position.set(x0 + i * step, 0.01, z + (major ? 0.12 : 0.05)); g.add(tick);
  }
  for (const x of [x0, x1]) { const end = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.5), mat); end.position.set(x, 0.012, z + 0.1); g.add(end); }
  return g;
}

const tier = () => host?.tier?.() || 'low';
let envTex = null;
function environment(renderer) {
  if (!envTex) { const pm = new THREE.PMREMGenerator(renderer), env = new RoomEnvironment(); envTex = pm.fromScene(env, 0.04).texture; env.dispose(); pm.dispose(); }
  return envTex;
}

/** Đo hộp bao chính xác (theo đỉnh) của một đối tượng đã cập nhật ma trận. */
function bounds(o) { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); }

/**
 * Gắn trình xem vào `container`. modes: [{ key, label, path, kind, height?:bool, scientific?:{ size, axis:'length'|'height', review } }]
 * Trả về bộ điều khiển { setMode, destroy }.
 */
export function mountModelViewer(container, { modes, initial } = {}) {
  const usable = (modes || []).filter((m) => m && m.path);
  container.classList.add('hp-viewer');
  container.innerHTML = `
    <div class="hp-viewer-stage">
      <canvas class="hp-viewer-canvas" tabindex="0" role="img" aria-label="Mô hình 3D: kéo để xoay, cuộn để phóng to"></canvas>
      <p class="hp-viewer-state" role="status" aria-live="polite"></p>
      <div class="hp-viewer-tools" role="toolbar" aria-label="Điều khiển mô hình">
        <button type="button" data-v="spin" aria-pressed="false" title="Xoay 360°">Xoay 360°</button>
        <button type="button" data-v="in" title="Phóng to" aria-label="Phóng to">+</button>
        <button type="button" data-v="out" title="Thu nhỏ" aria-label="Thu nhỏ">−</button>
        <button type="button" data-v="reset" title="Đặt lại góc nhìn">Đặt lại</button>
      </div>
    </div>
    ${usable.length > 1 ? `<div class="hp-viewer-modes" role="tablist" aria-label="Chế độ quan sát">${usable.map((m) => `<button type="button" role="tab" data-mode="${esc(m.key)}">${esc(m.label)}</button>`).join('')}</div>` : ''}
    <p class="hp-viewer-kind"></p>
    <div class="hp-viewer-compare" hidden><label class="hp-check"><input type="checkbox" data-v="compare"> So sánh với người cao 1,80 m (kích thước khoa học)</label><p class="hp-viewer-scale"></p>
      <button type="button" class="hp-viewer-immersive-btn" data-v="immersive"><span aria-hidden="true">⛶</span> So sánh trong không gian 3D toàn màn hình</button></div>`;
  const canvas = container.querySelector('canvas'), ctx = canvas.getContext('2d');
  const state = container.querySelector('.hp-viewer-state'), kindEl = container.querySelector('.hp-viewer-kind');
  const cmpBox = container.querySelector('.hp-viewer-compare'), cmpChk = cmpBox.querySelector('input'), scaleEl = container.querySelector('.hp-viewer-scale');

  const stageEl = container.querySelector('.hp-viewer-stage'), immBtn = container.querySelector('[data-v=immersive]');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a221b);
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x3a2e24, 1.1);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight(0xd8e4ff, 0.9); rim.position.set(-4, 3, -3);
  scene.add(hemi, key, rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  let grid = null;
  /** Lưới sàn: ô 1 m thật khi so sánh (lưới cũ co theo mẫu nên ô không còn là 1 m); ô 1/4 khung khi chỉ quan sát. */
  const setGrid = (size, cells) => {
    if (grid) { scene.remove(grid); grid.geometry.dispose(); grid.material.dispose(); }
    grid = new THREE.GridHelper(size, cells, 0xd9b77a, 0x9a8058); grid.material.transparent = true; grid.material.opacity = 0.55; grid.position.y = 0.002; scene.add(grid);
  };
  setGrid(2, 2);
  const stage = new THREE.Group(); scene.add(stage);
  const extras = new THREE.Group(); scene.add(extras); // nhãn, thước (chỉ khi so sánh)
  const camera = new THREE.PerspectiveCamera(35, 1.5, 0.01, 500);
  const orbit = { yaw: 0.6, pitch: 0.18, dist: 3, target: new THREE.Vector3(), home: null, spin: false };
  let mode = null, serial = 0, frame = { r: 1, h: 1 }, loaded = false, lastErr = null, compare = false, measured = null;
  // Không gian so sánh toàn màn hình: walk = đứng ở tầm mắt người; false = xoay quanh (toàn cảnh).
  const imm = { on: false, walk: true, overlay: null, fsMine: false, eye: new THREE.Vector3(0, EYE, 6), yaw: 0, pitch: 0, keys: new Set(), group: null, homeEye: null };

  const fit = (radius, center) => {
    frame = { r: radius, h: center.y };
    orbit.target.copy(center);
    orbit.dist = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.8; // khung chặt hơn: hình cầu bao của mẫu dài (đuôi) làm mẫu trông nhỏ
    orbit.home = { yaw: 0.6, pitch: 0.18, dist: orbit.dist };
    orbit.yaw = 0.6; orbit.pitch = 0.18;
    let g = Math.max(2, Math.ceil(radius * 2.6));
    if (compare) { g = Math.ceil((imm.on ? Math.max(30, radius * 7) : g) / 2) * 2; setGrid(g, g); } // ô đúng 1 m
    else setGrid(g, 4);
    floor.scale.setScalar(g * 0.6);
    camera.near = Math.max(0.005, radius / 200); camera.far = Math.max(radius * 60, 200); camera.updateProjectionMatrix();
  };

  async function load(m) {
    const token = ++serial; loaded = false; lastErr = null;
    stage.clear(); extras.clear();
    container.querySelectorAll('[data-mode]').forEach((b) => { const on = b.dataset.mode === m.key; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    kindEl.textContent = m.kind ? `Loại tài nguyên: ${m.kind}` : '';
    const sci = m.scientific && m.scientific.size > 0 ? m.scientific : null;
    cmpBox.hidden = !sci; if (!sci) compare = false; cmpChk.checked = compare;
    if (!sci && imm.on) exitImmersive();
    state.hidden = false; state.className = 'hp-viewer-state'; state.textContent = 'Đang tải mô hình…';
    try {
      const g = await assets.gltf(m.path, { tier: tier() });
      if (token !== serial) return;
      const obj = cloneSkinned(g.scene);
      const wrap = new THREE.Group(); wrap.add(obj);
      let b = bounds(wrap), d = b.getSize(new THREE.Vector3());
      if (!(d.x + d.y + d.z > 0)) throw new Error('mô hình rỗng');
      const items = [];
      if (compare && sci) {
        // 07/12: trục dài nằm ngang trước mặt người xem (GLB như T. rex dài theo Z -> nhìn từ đầu, mất cảm giác chiều dài).
        if (d.z > d.x * 1.2) { obj.rotation.y += Math.PI / 2; b = bounds(wrap); d = b.getSize(new THREE.Vector3()); }
        // SCIENTIFIC SCALE: mô hình -> kích thước sinh học tham khảo (m), người tham chiếu -> 1,80 m. Không dùng tỉ lệ trưng bày.
        const len = sci.axis === 'height' ? d.y : Math.max(d.x, d.z);
        wrap.scale.setScalar(sci.size / len);
        const hg = await assets.gltf(HUMAN_REFERENCE.path, { tier: tier() });
        if (token !== serial) return;
        const human = new THREE.Group(); human.add(cloneSkinned(hg.scene));
        const hb = bounds(human), hh = hb.getSize(new THREE.Vector3()).y;
        human.scale.setScalar(HUMAN_REFERENCE.height / hh);
        human.userData.rawHeight = hh;
        items.push(wrap, human);
      } else {
        wrap.scale.setScalar(1 / Math.max(d.x, d.y, d.z)); // quan sát: chuẩn hoá về 1 đơn vị
        items.push(wrap);
      }
      // Đặt chân lên sàn. 07/12 (Nghia: "khi mở so sánh người thì cho người gần lại vật"): người đứng SÁT mẫu.
      // Mẫu cao (≥ 1,2 m): người đứng ngay trước thân, cạnh chân, ở khoảng 70 % chiều dài -> thấy ngay chiều cao so với người.
      // Mẫu thấp / nhỏ: người đứng ngay đầu mút mẫu, cách 0,3 m (đứng trước sẽ che mất mẫu).
      for (const it of items) { const bb = bounds(it), c = bb.getCenter(new THREE.Vector3()); it.position.set(-c.x, -bb.min.y, -c.z); stage.add(it); }
      if (items.length > 1) {
        const sb = bounds(items[0]), ss = sb.getSize(new THREE.Vector3()), hb = bounds(items[1]), hs = hb.getSize(new THREE.Vector3());
        const human = items[1];
        if (ss.y >= 1.2 && ss.x >= 1.5) {
          human.position.x += (sb.min.x + ss.x * 0.7) - (hb.min.x + hb.max.x) / 2;
          human.position.z += (sb.max.z + 0.25 + hs.z / 2) - (hb.min.z + hb.max.z) / 2;
        } else {
          human.position.x += (sb.max.x + 0.3 + hs.x / 2) - (hb.min.x + hb.max.x) / 2;
        }
      }
      const all = bounds(stage), cs = all.getCenter(new THREE.Vector3());
      stage.position.x = -cs.x; const sphere = bounds(stage).getBoundingSphere(new THREE.Sphere());
      fit(sphere.radius, sphere.center);
      scene.environment = host?.renderer ? environment(host.renderer) : null;
      measured = null;
      if (compare && sci) {
        const human = items[1];
        const hs = bounds(human).getSize(new THREE.Vector3()), ws = bounds(wrap).getSize(new THREE.Vector3());
        measured = { human: +hs.y.toFixed(3), specimen: +(sci.axis === 'height' ? ws.y : Math.max(ws.x, ws.z)).toFixed(3), axis: sci.axis, humanRaw: +human.userData.rawHeight.toFixed(3) };
        // Nhãn và thước: chỉ trong không gian toàn màn hình (khung nhỏ quá chật).
        if (imm.on) {
          const wb = bounds(wrap), hb2 = bounds(human), sz = wb.getSize(new THREE.Vector3());
          const real = sci.axis === 'height' ? sz.y : Math.max(sz.x, sz.z);
          const hl = labelSprite('Người 1,80 m', 0.036); hl.position.set((hb2.min.x + hb2.max.x) / 2, hb2.max.y + 0.25, (hb2.min.z + hb2.max.z) / 2); extras.add(hl);
          const sl = labelSprite(`${m.speciesName || 'Sinh vật'} · ${sci.axis === 'height' ? 'cao' : 'dài'} ${fmtM(real)}`, 0.046);
          sl.position.set((wb.min.x + wb.max.x) / 2, wb.max.y + Math.max(0.3, sz.y * 0.12), (wb.min.z + wb.max.z) / 2); extras.add(sl);
          if (sci.axis !== 'height') {
            const step = real > 40 ? 5 : 1, tz = wb.max.z + 0.6;
            extras.add(floorTape(wb.min.x, wb.max.x, tz, step));
            const tl = labelSprite(`Thước ${fmtM(real)} · vạch ${step} m`, 0.03); tl.position.set((wb.min.x + wb.max.x) / 2, 0.15, tz + 0.3); extras.add(tl);
          }
          placeEye(bounds(stage));
        }
        scaleEl.textContent = `Người tham chiếu cao 1,80 m${DEV_MODE ? ` (mô hình gốc cao ${human.userData.rawHeight.toFixed(2)} đơn vị, đã chuẩn hóa)` : ''}. ${m.speciesName || 'Sinh vật'}: ${sci.axis === 'height' ? 'cao' : 'dài'} khoảng ${String(sci.size).replace('.', ',')} m theo dữ liệu tham khảo${DEV_MODE && sci.review ? ' (chờ duyệt khoa học)' : ''}. Lưới 1 m.`;
      } else scaleEl.textContent = '';
      loaded = true; state.hidden = true;
    } catch (e) {
      if (token !== serial) return;
      lastErr = e.message || String(e);
      state.hidden = false; state.className = 'hp-viewer-state is-error';
      state.innerHTML = `Không tải được mô hình (${esc(lastErr)}). Hồ sơ và tiến độ của bạn không bị ảnh hưởng. <button type="button" data-v="retry">Thử lại</button>`;
      state.querySelector('[data-v=retry]').onclick = () => load(m);
    }
  }
  // ---------- Không gian so sánh toàn màn hình ----------
  /** Đứng ở tầm mắt người phía trước nhóm (mẫu + người), lùi vừa đủ để thấy trọn bề ngang. */
  function placeEye(all) {
    const c = all.getCenter(new THREE.Vector3()), s = all.getSize(new THREE.Vector3());
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * Math.max(0.5, camera.aspect || 1.6));
    const vf = THREE.MathUtils.degToRad(camera.fov);
    let d = Math.max(3, (s.x / 2) / Math.tan(hf / 2) * 1.12, (s.y - EYE) / Math.tan(vf / 2 * 0.85));
    d = Math.min(d, 90);
    imm.eye.set(c.x, EYE, all.max.z + d * 0.92);
    imm.yaw = 0; imm.pitch = THREE.MathUtils.clamp(Math.atan((s.y / 2 - EYE) / d), -0.3, 0.6);
    imm.homeEye = { x: imm.eye.x, z: imm.eye.z, yaw: imm.yaw, pitch: imm.pitch };
    imm.walk = true; syncImmUi();
  }
  const onImmKey = (e) => {
    if (!imm.on) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); exitImmersive(); return; }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['w', 'a', 's', 'd', 'q', 'e', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Shift'].includes(k)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.type === 'keydown') imm.keys.add(k); else imm.keys.delete(k);
    }
  };
  function syncImmUi() {
    const o = imm.overlay; if (!o) return;
    o.querySelector('[data-imm=walk]').setAttribute('aria-pressed', String(imm.walk));
    o.querySelector('[data-imm=orbit]').setAttribute('aria-pressed', String(!imm.walk));
    o.querySelector('.hp-imm-hint').textContent = imm.walk
      ? 'Bạn đang đứng ở tầm mắt 1,6 m · Kéo chuột để nhìn quanh · W A S D hoặc mũi tên để đi · Shift đi nhanh · Cuộn để tiến/lùi'
      : 'Toàn cảnh · Kéo chuột để xoay · Cuộn để phóng to/thu nhỏ';
  }
  async function enterImmersive() {
    if (imm.on || !mode?.scientific) return;
    imm.on = true; imm.keys.clear();
    const o = document.createElement('div');
    o.className = 'hp-imm'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Không gian so sánh kích thước 3D');
    o.innerHTML = `<div class="hp-imm-top"><div><div class="hp-imm-eyebrow">SO SÁNH KÍCH THƯỚC THẬT</div><h2>${esc(mode.speciesName || 'Hiện vật')} và người cao 1,80 m</h2></div>
      <div class="hp-imm-tools" role="toolbar"><button type="button" data-imm="walk" aria-pressed="true">Tầm mắt người</button><button type="button" data-imm="orbit" aria-pressed="false">Nhìn toàn cảnh</button><button type="button" data-imm="home">Về chỗ đứng</button><button type="button" data-imm="exit" class="hp-imm-exit">Thoát · Esc</button></div></div>
      <p class="hp-imm-hint"></p><p class="hp-imm-note">Kích thước khoa học (không phóng to như trong phòng trưng bày). Lưới sàn ô 1 m.</p>`;
    document.body.appendChild(o); o.insertBefore(stageEl, o.firstChild); imm.overlay = o;
    stageEl.classList.add('is-immersive');
    o.querySelector('[data-imm=walk]').onclick = () => { imm.walk = true; syncImmUi(); };
    o.querySelector('[data-imm=orbit]').onclick = () => { imm.walk = false; if (orbit.home) Object.assign(orbit, orbit.home); syncImmUi(); };
    o.querySelector('[data-imm=home]').onclick = () => { if (imm.homeEye) { imm.eye.x = imm.homeEye.x; imm.eye.z = imm.homeEye.z; imm.yaw = imm.homeEye.yaw; imm.pitch = imm.homeEye.pitch; } imm.walk = true; syncImmUi(); };
    o.querySelector('[data-imm=exit]').onclick = () => exitImmersive();
    window.addEventListener('keydown', onImmKey, true); window.addEventListener('keyup', onImmKey, true);
    imm.fsMine = false;
    if (!document.fullscreenElement && document.fullscreenEnabled && document.documentElement.requestFullscreen) {
      try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); imm.fsMine = true; } catch { /* không hỗ trợ: phủ toàn khung nhìn */ }
    }
    camera.fov = 55; compare = true; cmpChk.checked = true; syncImmUi();
    canvas.focus({ preventScroll: true });
    await load(mode);
  }
  function exitImmersive() {
    if (!imm.on) return;
    imm.on = false; imm.keys.clear();
    window.removeEventListener('keydown', onImmKey, true); window.removeEventListener('keyup', onImmKey, true);
    stageEl.classList.remove('is-immersive');
    container.insertBefore(stageEl, container.firstChild);
    imm.overlay?.remove(); imm.overlay = null;
    if (imm.fsMine && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    imm.fsMine = false;
    camera.fov = 35; if (mode) load(mode);
    immBtn?.focus({ preventScroll: true });
  }
  // Thoát toàn màn hình bằng phím Esc của trình duyệt (trình duyệt nuốt phím) -> thoát luôn không gian so sánh.
  const onFs = () => { if (imm.on && imm.fsMine && !document.fullscreenElement) { imm.fsMine = false; exitImmersive(); } };
  document.addEventListener('fullscreenchange', onFs);
  if (immBtn) immBtn.onclick = () => enterImmersive();

  const setMode = (k) => { const m = usable.find((x) => x.key === k) || usable[0]; if (!m) return; mode = m; load(m); };

  // ---------- Điều khiển: kéo xoay, cuộn/nút phóng to, bàn phím ----------
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); orbit.spin = false; spinBtn.setAttribute('aria-pressed', 'false'); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return;
    if (imm.on && imm.walk) { imm.yaw -= (e.clientX - drag.x) * 0.004; imm.pitch = THREE.MathUtils.clamp(imm.pitch - (e.clientY - drag.y) * 0.004, -1.2, 1.35); drag = { x: e.clientX, y: e.clientY }; return; }
    orbit.yaw -= (e.clientX - drag.x) * 0.008; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + (e.clientY - drag.y) * 0.006, -0.2, 1.35); drag = { x: e.clientX, y: e.clientY }; });
  const end = () => { drag = null; }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  const zoom = (f) => { orbit.dist = THREE.MathUtils.clamp(orbit.dist * f, frame.r * 0.35, frame.r * 8); };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation();
    if (imm.on && imm.walk) { const st = Math.max(0.4, frame.r * 0.08) * (e.deltaY > 0 ? -1 : 1); imm.eye.x -= Math.sin(imm.yaw) * st; imm.eye.z -= Math.cos(imm.yaw) * st; return; }
    zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    if (imm.on && imm.walk) return; // phím đi bộ xử lý ở onImmKey
    const k = { ArrowLeft: () => { orbit.yaw += 0.15; }, ArrowRight: () => { orbit.yaw -= 0.15; }, ArrowUp: () => { orbit.pitch = Math.min(1.35, orbit.pitch + 0.1); }, ArrowDown: () => { orbit.pitch = Math.max(-0.2, orbit.pitch - 0.1); }, '+': () => zoom(1 / 1.15), '=': () => zoom(1 / 1.15), '-': () => zoom(1.15) }[e.key];
    if (k) { e.preventDefault(); e.stopPropagation(); k(); }
  });
  const spinBtn = container.querySelector('[data-v=spin]');
  spinBtn.onclick = () => { orbit.spin = !orbit.spin; spinBtn.setAttribute('aria-pressed', String(orbit.spin)); };
  container.querySelector('[data-v=in]').onclick = () => zoom(1 / 1.2);
  container.querySelector('[data-v=out]').onclick = () => zoom(1.2);
  container.querySelector('[data-v=reset]').onclick = () => { if (orbit.home) Object.assign(orbit, orbit.home); orbit.spin = false; spinBtn.setAttribute('aria-pressed', 'false'); };
  container.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });
  container.querySelector('[role=tablist]')?.addEventListener('keydown', (e) => {
    const list = [...container.querySelectorAll('[data-mode]')], i = list.indexOf(document.activeElement);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1 }[e.key]; if (to === undefined || i < 0) return;
    e.preventDefault(); const b = list[(to + list.length) % list.length]; b.focus(); setMode(b.dataset.mode);
  });
  cmpChk.onchange = () => { compare = cmpChk.checked; if (mode) load(mode); };

  // ---------- Vẽ (gọi từ vòng render của bảo tàng) ----------
  const vp = new THREE.Vector4(), sc = new THREE.Vector4(), buf = new THREE.Vector2();
  let last = performance.now(), frames = 0;
  const view = {
    draw(renderer) {
      if (!canvas.isConnected) { view.destroy(); return; }
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
      renderer.getDrawingBufferSize(buf);
      const pr = renderer.getPixelRatio(), dpr = Math.min(2, devicePixelRatio || 1);
      const W = Math.max(1, Math.min(Math.round(r.width * dpr), buf.x)), H = Math.max(1, Math.min(Math.round(r.height * dpr), buf.y));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (orbit.spin) orbit.yaw += dt * 0.6;
      camera.aspect = W / H; camera.updateProjectionMatrix();
      if (imm.on && imm.walk) {
        const K = imm.keys, sp = (K.has('Shift') ? 9 : 3) * dt; // m/s
        const f = (K.has('w') || K.has('ArrowUp') ? 1 : 0) - (K.has('s') || K.has('ArrowDown') ? 1 : 0);
        const sd = (K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0);
        const turn = (K.has('ArrowLeft') || K.has('q') ? 1 : 0) - (K.has('ArrowRight') || K.has('e') ? 1 : 0);
        imm.yaw += turn * dt * 1.4;
        imm.eye.x += (-Math.sin(imm.yaw) * f + Math.cos(imm.yaw) * sd) * sp;
        imm.eye.z += (-Math.cos(imm.yaw) * f - Math.sin(imm.yaw) * sd) * sp;
        const lim = Math.max(15, frame.r * 4); imm.eye.x = THREE.MathUtils.clamp(imm.eye.x, -lim, lim); imm.eye.z = THREE.MathUtils.clamp(imm.eye.z, -lim, lim);
        camera.position.copy(imm.eye);
        camera.rotation.set(imm.pitch, imm.yaw, 0, 'YXZ');
      } else {
        const cp = Math.cos(orbit.pitch);
        camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * cp * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * cp * orbit.dist);
        camera.lookAt(orbit.target);
      }
      renderer.getViewport(vp); renderer.getScissor(sc);
      const test = renderer.getScissorTest(), exp = renderer.toneMappingExposure, shadow = renderer.shadowMap.enabled;
      renderer.setViewport(0, 0, W / pr, H / pr); renderer.setScissor(0, 0, W / pr, H / pr); renderer.setScissorTest(true);
      renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = false;
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, buf.y - H, W, H, 0, 0, W, H);
      renderer.setScissorTest(test); renderer.setViewport(vp); renderer.setScissor(sc);
      renderer.toneMappingExposure = exp; renderer.shadowMap.enabled = shadow;
      frames++;
    },
    destroy() { exitImmersive(); document.removeEventListener('fullscreenchange', onFs); views.delete(view); serial++; stage.clear(); extras.clear(); floor.geometry.dispose(); floor.material.dispose(); grid.geometry.dispose(); grid.material.dispose(); },
    report() { return { mode: mode?.key || null, path: mode?.path || null, loaded, error: lastErr, compare: compare && measured ? measured : compare, frames, size: [canvas.width, canvas.height], modes: usable.map((m) => m.key), camera: { yaw: +orbit.yaw.toFixed(3), dist: +orbit.dist.toFixed(3) }, immersive: imm.on ? { walk: imm.walk, eye: imm.eye.toArray().map((v) => +v.toFixed(2)), fov: camera.fov, fs: !!document.fullscreenElement } : null }; },
    covers: () => imm.on,
    enterImmersive, exitImmersive,
    setMode,
  };
  views.add(view);
  if (!host) { state.hidden = false; state.className = 'hp-viewer-state is-error'; state.textContent = 'Trình xem 3D cần WebGL2; hồ sơ vẫn đọc được.'; }
  else setMode(initial && usable.some((m) => m.key === initial) ? initial : usable[0]?.key);
  if (!usable.length) { state.hidden = false; state.textContent = 'Chưa có mô hình 3D hợp lệ cho hồ sơ này.'; }
  return view;
}

/** Mở trình xem trong hộp thoại dùng chung (#dialog, cùng focus trap / chặn click xuyên). */
export function openModelViewer({ title, modes, initial, note = '', returnTo = null }) {
  const api = window.rotundaLearning; if (!api) return null;
  api.dialog(title, `<div class="hp-viewer-host"></div>${note ? `<p class="hp-meta-line">${esc(note)}</p>` : ''}${returnTo ? '<div class="hp-actions"><button type="button" data-viewer-back>Quay lại</button></div>' : ''}`);
  const body = document.getElementById('dialogContent'); body.closest('article')?.classList.add('hp-wide');
  const v = mountModelViewer(body.querySelector('.hp-viewer-host'), { modes, initial });
  body.querySelector('[data-viewer-back]')?.addEventListener('click', () => returnTo());
  return v;
}

if (typeof window !== 'undefined') window.rotundaViewer = () => viewerReport();
