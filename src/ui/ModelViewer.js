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

/** Thước dây trên sàn dọc chiều dài [x0, x1] ở z, vạch mỗi `step` mét. */
function floorTape(x0, x1, z, step) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xff6036 }), dark = new THREE.MeshBasicMaterial({ color: 0x0b2b4d });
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

/**
 * 08/12 (Nghia: "không gian có chiều sâu hơn, trong không gian hình bán cầu úp ngược"): vòm bán cầu úp ngược sáng màu kiểu
 * phòng thí nghiệm / cung thiên văn — trời vòm chuyển sắc từ ngà (đỉnh) xuống xám xanh (chân vòm), lưới kinh–vĩ tuyến mờ,
 * sàn tròn sáng có vòng cự ly mỗi 5 m (khi so sánh theo mét). Một mesh vòm + một sàn + hai LineSegments: rẻ trên UHD 620.
 */
const DOME_TOP = new THREE.Color(0xf4efe6), DOME_HORIZON = new THREE.Color(0xc9d3db), FLOOR_C = 0xe2ddd3, NAVY = 0x0b2b4d;
function buildDome(R, metric) {
  const g = new THREE.Group(); g.name = 'compare-dome';
  const geo = new THREE.SphereGeometry(R, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { c.lerpColors(DOME_HORIZON, DOME_TOP, Math.pow(Math.max(0, pos.getY(i) / R), 0.6)); c.toArray(col, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
  // lưới kinh–vĩ tuyến của vòm (gợi chiều sâu và độ cong)
  const v = [], seg = 64;
  for (let k = 1; k <= 4; k++) { const a = (k / 5) * Math.PI / 2, rr = R * 0.995 * Math.cos(a), y = R * 0.995 * Math.sin(a);
    for (let i = 0; i < seg; i++) { const t0 = i / seg * Math.PI * 2, t1 = (i + 1) / seg * Math.PI * 2; v.push(Math.cos(t0) * rr, y, Math.sin(t0) * rr, Math.cos(t1) * rr, y, Math.sin(t1) * rr); } }
  for (let m = 0; m < 16; m++) { const t = m / 16 * Math.PI * 2;
    for (let i = 0; i < 12; i++) { const a0 = i / 12 * Math.PI / 2, a1 = (i + 1) / 12 * Math.PI / 2, r9 = R * 0.995;
      v.push(Math.cos(t) * Math.cos(a0) * r9, Math.sin(a0) * r9, Math.sin(t) * Math.cos(a0) * r9, Math.cos(t) * Math.cos(a1) * r9, Math.sin(a1) * r9, Math.sin(t) * Math.cos(a1) * r9); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: NAVY, transparent: true, opacity: 0.08, fog: false, depthWrite: false })));
  const floorM = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshStandardMaterial({ color: FLOOR_C, roughness: 0.92 }));
  floorM.rotation.x = -Math.PI / 2; floorM.receiveShadow = false; g.add(floorM);
  if (metric) { // vòng cự ly mỗi 5 m quanh tâm mẫu
    const rv = [];
    for (let r = 5; r < R * 0.95; r += 5) for (let i = 0; i < 96; i++) { const t0 = i / 96 * Math.PI * 2, t1 = (i + 1) / 96 * Math.PI * 2; rv.push(Math.cos(t0) * r, 0.004, Math.sin(t0) * r, Math.cos(t1) * r, 0.004, Math.sin(t1) * r); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3));
    g.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: NAVY, transparent: true, opacity: 0.28 })));
  }
  return g;
}
function disposeTree(o) { o?.traverse((n) => { n.geometry?.dispose(); n.material?.dispose?.(); }); }

/** Cột thước chiều cao (vạch mỗi 1 m, vạch đậm mỗi 5 m) dựng cạnh người: đọc chiều cao mẫu so với người. */
function heightPole(h) {
  const g = new THREE.Group(), H = Math.max(2, Math.ceil(h)), navy = new THREE.MeshBasicMaterial({ color: NAVY }), coral = new THREE.MeshBasicMaterial({ color: 0xff6036 });
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.05, H, 0.05), navy); pole.position.y = H / 2; g.add(pole);
  for (let i = 1; i <= H; i++) { const major = i % 5 === 0, t = new THREE.Mesh(new THREE.BoxGeometry(major ? 0.34 : 0.2, 0.035, 0.035), major ? coral : navy); t.position.set((major ? 0.34 : 0.2) / 2, i, 0); g.add(t); }
  return g;
}
/** 08/12 (Nghia: "xóa trắng trơn mặt của ma nơ canh"): một vật liệu trắng mờ đồng nhất cho cả người tham chiếu — không còn
 *  texture mắt, mũi, miệng; không đụng tệp GLB gốc (chỉ thay vật liệu trên bản clone). */
const MANNEQUIN = new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.82, metalness: 0 });
// Mặt của human-reference.glb được tạc thẳng vào lưới (mắt, mũi, miệng), nên chỉ đổi vật liệu chưa đủ: phần đầu (từ cằm lên)
// được kéo dần về một khối trứng nhẵn như đầu ma-nơ-canh trưng bày. Làm trên BẢN SAO hình học, tính một lần rồi dùng lại.
const blankGeo = new WeakMap();
function blankMannequin(o) {
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o, true), H = box.max.y - box.min.y, top = box.max.y;
  const neck = top - 0.135 * H, band = 0.025 * H, v = new THREE.Vector3();
  // hộp bao phần đầu (bỏ dải cằm/cổ để vai không làm phình bề ngang)
  const hb = new THREE.Box3();
  o.traverse((n) => { if (!n.isMesh || blankGeo.has(n.geometry)) return; const pa = n.geometry.attributes.position;
    for (let i = 0; i < pa.count; i += 7) { v.fromBufferAttribute(pa, i).applyMatrix4(n.matrixWorld); if (v.y > top - 0.1 * H) hb.expandByPoint(v); } });
  const c = hb.isEmpty() ? null : new THREE.Vector3((hb.min.x + hb.max.x) / 2, top - 0.0675 * H, (hb.min.z + hb.max.z) / 2);
  const r = c && new THREE.Vector3(Math.max(0.02 * H, (hb.max.x - hb.min.x) / 2 * 0.92), 0.0675 * H, Math.max(0.02 * H, (hb.max.z - hb.min.z) / 2 * 0.92));
  o.traverse((n) => {
    if (!n.isMesh) return;
    n.material = MANNEQUIN; n.castShadow = false;
    if (blankGeo.has(n.geometry)) { n.geometry = blankGeo.get(n.geometry); return; }
    const src = n.geometry; if (!c) { blankGeo.set(src, src); return; }
    const g = src.clone(); g.deleteAttribute('color');
    const pa = g.attributes.position, na = g.attributes.normal, inv = n.matrixWorld.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(inv);
    const d = new THREE.Vector3(), q = new THREE.Vector3(), nn = new THREE.Vector3();
    let touched = false;
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(n.matrixWorld); if (v.y <= neck) continue;
      const t = Math.min(1, (v.y - neck) / band), w = t * t * (3 - 2 * t);
      d.set((v.x - c.x) / r.x, (v.y - c.y) / r.y, (v.z - c.z) / r.z); if (d.lengthSq() < 1e-8) continue; d.normalize();
      q.set(c.x + d.x * r.x, c.y + d.y * r.y, c.z + d.z * r.z);
      v.lerp(q, w).applyMatrix4(inv); pa.setXYZ(i, v.x, v.y, v.z);
      if (na) { nn.set(d.x / r.x, d.y / r.y, d.z / r.z).normalize().applyMatrix3(nm).normalize(); q.fromBufferAttribute(na, i).lerp(nn, w).normalize(); na.setXYZ(i, q.x, q.y, q.z); }
      touched = true;
    }
    if (touched) { pa.needsUpdate = true; if (na) na.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); blankGeo.set(src, g); n.geometry = g; }
    else { g.dispose(); blankGeo.set(src, src); }
  });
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
  scene.background = DOME_HORIZON.clone();
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x3a2e24, 1.1);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight(0xd8e4ff, 0.9); rim.position.set(-4, 3, -3);
  scene.add(hemi, key, rim);
  let dome = null, domeKey = '';
  /** Vòm bán cầu bán kính R (m khi so sánh, đơn vị chuẩn hoá khi chỉ quan sát); dựng lại chỉ khi đổi cỡ. */
  const setDome = (R, metric) => {
    const k = `${R.toFixed(2)}|${metric}`; if (k === domeKey) return; domeKey = k;
    if (dome) { scene.remove(dome); disposeTree(dome); }
    dome = buildDome(R, metric); scene.add(dome);
  };
  let grid = null;
  /** Lưới sàn: ô 1 m thật khi so sánh (lưới cũ co theo mẫu nên ô không còn là 1 m); ô 1/4 khung khi chỉ quan sát. */
  const setGrid = (size, cells) => {
    if (grid) { scene.remove(grid); grid.geometry.dispose(); grid.material.dispose(); }
    grid = new THREE.GridHelper(size, cells, NAVY, 0x5d7186); grid.material.transparent = true; grid.material.opacity = 0.32; grid.position.y = 0.003; scene.add(grid);
  };
  setGrid(2, 2);
  const stage = new THREE.Group(); scene.add(stage);
  const extras = new THREE.Group(); scene.add(extras); // nhãn, thước (chỉ khi so sánh)
  const camera = new THREE.PerspectiveCamera(35, 1.5, 0.01, 500);
  const orbit = { yaw: 0.6, pitch: 0.18, dist: 3, target: new THREE.Vector3(), home: null, spin: false };
  let mode = null, serial = 0, frame = { r: 1, h: 1 }, loaded = false, lastErr = null, compare = false, measured = null;
  // Không gian so sánh toàn màn hình: walk = đứng ở tầm mắt người; false = xoay quanh (toàn cảnh).
  const imm = { on: false, walk: true, view: null, overlay: null, fsMine: false, eye: new THREE.Vector3(0, EYE, 6), yaw: 0, pitch: 0, keys: new Set(), group: null, homeEye: null };

  const fit = (radius, center) => {
    frame = { r: radius, h: center.y };
    orbit.target.copy(center);
    orbit.dist = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.8; // khung chặt hơn: hình cầu bao của mẫu dài (đuôi) làm mẫu trông nhỏ
    orbit.home = { yaw: 0.6, pitch: 0.18, dist: orbit.dist };
    orbit.yaw = 0.6; orbit.pitch = 0.18;
    // Vòm: đủ rộng để lùi xa nhìn toàn cảnh (chiều sâu), lưới vuông nằm gọn trong sàn tròn (cạnh ≤ R·√2).
    const R = compare ? Math.max(imm.on ? 30 : 12, radius * (imm.on ? 5 : 3.2)) : Math.max(2.5, radius * 3.2);
    setDome(R, compare);
    let g = Math.max(2, Math.ceil(radius * 2.6));
    if (compare) { g = Math.ceil(Math.min(R * 1.35, imm.on ? Math.max(24, radius * 4) : g) / 2) * 2; setGrid(g, g); } // ô đúng 1 m
    else setGrid(g, 4);
    frame.dome = R;
    scene.fog = imm.on ? new THREE.Fog(DOME_HORIZON.getHex(), R * 0.45, R * 1.6) : null; // phối cảnh không khí: xa thì nhạt dần
    camera.near = Math.max(0.005, radius / 200); camera.far = Math.max(R * 3, 200); camera.updateProjectionMatrix();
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
        const human = new THREE.Group(); human.add(cloneSkinned(hg.scene)); blankMannequin(human);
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
        // 08/12 (Nghia: "đừng để nhãn ghi chú đè lên hiện vật"): không còn nhãn nổi trong cảnh. Số đo đưa vào bảng chú giải
        // HTML ở góc màn hình; trong cảnh chỉ còn thước sàn (trước mặt mẫu) và cột thước chiều cao (phía ngoài người).
        if (imm.on) {
          const wb = bounds(wrap), hb2 = bounds(human), sz = wb.getSize(new THREE.Vector3());
          const real = sci.axis === 'height' ? sz.y : Math.max(sz.x, sz.z);
          const step = real > 40 ? 5 : 1;
          if (sci.axis !== 'height') extras.add(floorTape(wb.min.x, wb.max.x, wb.max.z + 0.6, step));
          // cột thước đứng ngoài đầu mút trái của nhóm, trên vạch trước của mẫu: không che hiện vật ở góc nhìn mặc định
          const pole = heightPole(Math.max(sz.y, 2));
          pole.position.set(Math.min(hb2.min.x, wb.min.x) - 0.7, 0, wb.max.z); pole.rotation.y = Math.PI;
          extras.add(pole);
          const word = sci.axis === 'height' ? 'Cao' : sci.axis === 'wingspan' ? 'Sải cánh' : 'Dài';
          setLegend([
            [`<i class="sw sw-spec"></i><b>${esc(m.speciesName || 'Sinh vật')}</b> · ${word.toLowerCase()} ${fmtM(real)}${sci.range ? ` <small>(${esc(sci.range)})</small>` : ''}`],
            [`<i class="sw sw-human"></i>Ma-nơ-canh người cao 1,80 m · ${(real / 1.8).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} lần`],
            [`<i class="sw sw-pole"></i>Cột thước: vạch 1 m, vạch cam mỗi 5 m`],
            sci.axis !== 'height' ? [`<i class="sw sw-tape"></i>Thước sàn ${fmtM(real)} · vạch ${step} m`] : null,
            [`<i class="sw sw-grid"></i>Lưới sàn ô 1 m · vòng tròn cách nhau 5 m`],
          ]);
          placeEye(bounds(stage));
        }
        scaleEl.textContent = `Người tham chiếu cao 1,80 m${DEV_MODE ? ` (mô hình gốc cao ${human.userData.rawHeight.toFixed(2)} đơn vị, đã chuẩn hóa)` : ''}. ${m.speciesName || 'Sinh vật'}: ${sci.axis === 'height' ? 'cao' : sci.axis === 'wingspan' ? 'sải cánh' : 'dài'} khoảng ${String(sci.size).replace('.', ',')} m${sci.range ? ` (${sci.range})` : ''}. Lưới 1 m.`;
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
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * Math.max(0.5, imm.on ? innerWidth / Math.max(1, innerHeight) : (camera.aspect || 1.6)));
    const vf = THREE.MathUtils.degToRad(camera.fov);
    let d = Math.max(3, (s.x / 2) / Math.tan(hf / 2) * 1.32, (s.y - EYE) / Math.tan(vf / 2 * 0.85));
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
    o.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(!imm.walk && b.dataset.view === imm.view)));
    o.querySelector('.hp-imm-hint').textContent = imm.walk
      ? 'Tầm mắt 1,6 m · Bấm lên sàn để đứng tại đó · Kéo chuột để nhìn quanh · W A S D / mũi tên để đi · Shift đi nhanh'
      : 'Toàn cảnh · Kéo chuột để xoay quanh hiện vật · Cuộn để lại gần / ra xa · Chọn hướng nhìn ở thanh bên phải';
  }
  /** Chú giải số đo (HTML, không đè lên hiện vật). */
  function setLegend(rows) {
    const el = imm.overlay?.querySelector('.hp-imm-legend'); if (!el) return;
    el.innerHTML = `<div class="hp-imm-eyebrow">CHÚ GIẢI SỐ ĐO</div><ul>${rows.filter(Boolean).map((r) => `<li>${r[0]}</li>`).join('')}</ul>`;
  }
  /** Hướng nhìn đặt sẵn (xoay quanh tâm nhóm mẫu + người). */
  const VIEWS = { front: { yaw: 0, pitch: 0.12 }, quarter: { yaw: 0.75, pitch: 0.28 }, side: { yaw: Math.PI / 2, pitch: 0.12 }, back: { yaw: Math.PI, pitch: 0.14 }, top: { yaw: 0.3, pitch: 1.28 } };
  function setView(k) {
    const v = VIEWS[k]; if (!v || !orbit.home) return;
    imm.walk = false; imm.view = k; orbit.yaw = v.yaw; orbit.pitch = v.pitch; orbit.dist = orbit.home.dist * (k === 'top' ? 1.15 : 1); orbit.spin = false; syncImmUi();
  }
  async function enterImmersive() {
    if (imm.on || !mode?.scientific) return;
    imm.on = true; imm.keys.clear();
    const o = document.createElement('div');
    o.className = 'hp-imm'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Không gian so sánh kích thước 3D');
    o.innerHTML = `<div class="hp-imm-top"><div><div class="hp-imm-eyebrow">SO SÁNH KÍCH THƯỚC THẬT</div><h2>${esc(mode.speciesName || 'Hiện vật')} và người cao 1,80 m</h2></div>
      <div class="hp-imm-tools" role="toolbar"><button type="button" data-imm="walk" aria-pressed="true">Tầm mắt người</button><button type="button" data-imm="orbit" aria-pressed="false">Nhìn toàn cảnh</button><button type="button" data-imm="home">Về chỗ đứng</button><button type="button" data-imm="exit" class="hp-imm-exit">Thoát · Esc</button></div></div>
      <nav class="hp-imm-views" aria-label="Chọn hướng quan sát"><div class="hp-imm-eyebrow">HƯỚNG QUAN SÁT</div><button type="button" data-view="front">Chính diện</button><button type="button" data-view="quarter">Góc ¾</button><button type="button" data-view="side">Bên hông</button><button type="button" data-view="back">Phía sau</button><button type="button" data-view="top">Từ trên cao</button><button type="button" data-imm="spin" aria-pressed="false">Xoay tự động</button></nav>
      <aside class="hp-imm-legend" aria-live="polite"></aside>
      <p class="hp-imm-hint"></p><p class="hp-imm-note">Kích thước thật theo số đo khoa học (không phóng to như trong phòng trưng bày).</p>`;
    document.body.appendChild(o); o.insertBefore(stageEl, o.firstChild); imm.overlay = o;
    stageEl.classList.add('is-immersive');
    o.querySelector('[data-imm=walk]').onclick = () => { imm.walk = true; syncImmUi(); };
    o.querySelector('[data-imm=orbit]').onclick = () => { imm.walk = false; if (orbit.home) Object.assign(orbit, orbit.home); syncImmUi(); };
    o.querySelector('[data-imm=home]').onclick = () => { if (imm.homeEye) { imm.eye.x = imm.homeEye.x; imm.eye.z = imm.homeEye.z; imm.yaw = imm.homeEye.yaw; imm.pitch = imm.homeEye.pitch; } imm.walk = true; syncImmUi(); };
    o.querySelector('[data-imm=exit]').onclick = () => exitImmersive();
    o.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => setView(b.dataset.view); });
    const spinB = o.querySelector('[data-imm=spin]');
    spinB.onclick = () => { if (imm.walk) setView(imm.view || 'quarter'); orbit.spin = !orbit.spin; spinB.setAttribute('aria-pressed', String(orbit.spin)); };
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
    if (imm.on) imm.view = null;
    orbit.yaw -= (e.clientX - drag.x) * 0.008; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + (e.clientY - drag.y) * 0.006, -0.2, 1.35); drag = { x: e.clientX, y: e.clientY }; });
  // 08/12 (Nghia: "có thể chọn vị trí quan sát trong không gian"): bấm (không kéo) lên sàn ở chế độ tầm mắt -> đứng tại đó,
  // quay mặt về phía hiện vật.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let downAt = null;
  canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!imm.on || !imm.walk || !downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); if (!ray.ray.intersectPlane(ground, hit)) return;
    const lim = (frame.dome || 30) * 0.85, d = Math.hypot(hit.x, hit.z); if (d > lim) hit.multiplyScalar(lim / d);
    imm.eye.set(hit.x, EYE, hit.z);
    const t = new THREE.Vector3(); bounds(stage).getCenter(t);
    imm.yaw = Math.atan2(-(t.x - hit.x), -(t.z - hit.z)); imm.pitch = 0.05;
  });
  const end = () => { drag = null; }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  const zoom = (f) => { orbit.dist = THREE.MathUtils.clamp(orbit.dist * f, frame.r * 0.35, Math.min(frame.r * 8, (frame.dome || 1e9) * 0.9)); };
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
        const lim = (frame.dome || 30) * 0.85, dd = Math.hypot(imm.eye.x, imm.eye.z); if (dd > lim) { imm.eye.x *= lim / dd; imm.eye.z *= lim / dd; } // trong vòm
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
    destroy() { exitImmersive(); document.removeEventListener('fullscreenchange', onFs); views.delete(view); serial++; stage.clear(); extras.clear(); disposeTree(dome); grid.geometry.dispose(); grid.material.dispose(); },
    report() { return { mode: mode?.key || null, path: mode?.path || null, loaded, error: lastErr, compare: compare && measured ? measured : compare, frames, size: [canvas.width, canvas.height], modes: usable.map((m) => m.key), camera: { yaw: +orbit.yaw.toFixed(3), dist: +orbit.dist.toFixed(3) }, immersive: imm.on ? { walk: imm.walk, eye: imm.eye.toArray().map((v) => +v.toFixed(2)), fov: camera.fov, fs: !!document.fullscreenElement } : null }; },
    covers: () => imm.on,
    /** Kiểm thử (dev): đặt tầm mắt trong không gian so sánh. */
    look(x, y, z, yaw = 0, pitch = 0) { if (!imm.on) return false; imm.walk = true; imm.eye.set(x, y, z); imm.yaw = yaw; imm.pitch = pitch; syncImmUi(); return true; },
    humanBox() { const h = stage.children[1]; return h ? bounds(h).min.toArray().concat(bounds(h).max.toArray()).map((v) => +v.toFixed(2)) : null; },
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
if (typeof window !== 'undefined' && DEV_MODE) window.rotundaViewerView = () => [...views][0] || null;
