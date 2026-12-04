// Trình xem mô hình tương tác cho PaleoDex và Legacy of Life (Master Directive V2.0 mục 26–28, 34).
// KHÔNG phải renderer thứ hai: mỗi khung hình, renderer WebGL DUY NHẤT của bảo tàng vẽ cảnh xem mẫu vào một vùng scissor
// góc dưới trái của canvas chính, chép vùng đó sang <canvas 2D> trong hộp thoại (drawImage, cùng tác vụ), rồi mới vẽ cảnh tham
// quan đè lên như thường. Camera tham quan, vị trí và trạng thái phòng không bị đụng tới; đóng hộp thoại là trở lại đúng chỗ.
// GLB lấy từ cache AssetManager (cùng bản đã nạp cho phòng trưng bày), chỉ clone cây đối tượng.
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
    <div class="hp-viewer-compare" hidden><label class="hp-check"><input type="checkbox" data-v="compare"> So sánh với người cao 1,80 m (kích thước khoa học)</label><p class="hp-viewer-scale"></p></div>`;
  const canvas = container.querySelector('canvas'), ctx = canvas.getContext('2d');
  const state = container.querySelector('.hp-viewer-state'), kindEl = container.querySelector('.hp-viewer-kind');
  const cmpBox = container.querySelector('.hp-viewer-compare'), cmpChk = cmpBox.querySelector('input'), scaleEl = container.querySelector('.hp-viewer-scale');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a221b);
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x3a2e24, 1.1);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight(0xd8e4ff, 0.9); rim.position.set(-4, 3, -3);
  scene.add(hemi, key, rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const grid = new THREE.GridHelper(2, 2, 0x9c7c4c, 0x6d5a3c); grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
  const stage = new THREE.Group(); scene.add(stage);
  const camera = new THREE.PerspectiveCamera(35, 1.5, 0.01, 500);
  const orbit = { yaw: 0.6, pitch: 0.18, dist: 3, target: new THREE.Vector3(), home: null, spin: false };
  let mode = null, serial = 0, frame = { r: 1, h: 1 }, loaded = false, lastErr = null, compare = false, measured = null;

  const fit = (radius, center) => {
    frame = { r: radius, h: center.y };
    orbit.target.copy(center);
    orbit.dist = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.8; // khung chặt hơn: hình cầu bao của mẫu dài (đuôi) làm mẫu trông nhỏ
    orbit.home = { yaw: 0.6, pitch: 0.18, dist: orbit.dist };
    orbit.yaw = 0.6; orbit.pitch = 0.18;
    const g = Math.max(2, Math.ceil(radius * 2.6));
    floor.scale.setScalar(g * 0.6);
    grid.scale.setScalar(g / 2); grid.position.y = 0.002;
    camera.near = Math.max(0.005, radius / 200); camera.far = radius * 60; camera.updateProjectionMatrix();
  };

  async function load(m) {
    const token = ++serial; loaded = false; lastErr = null;
    stage.clear();
    container.querySelectorAll('[data-mode]').forEach((b) => { const on = b.dataset.mode === m.key; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    kindEl.textContent = m.kind ? `Loại tài nguyên: ${m.kind}` : '';
    const sci = m.scientific && m.scientific.size > 0 ? m.scientific : null;
    cmpBox.hidden = !sci; if (!sci) compare = false; cmpChk.checked = compare;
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
      // Đặt chân lên sàn, xếp cạnh nhau theo trục X.
      let x = 0; const gap = compare ? 0.35 : 0;
      for (const it of items) {
        let bb = bounds(it); const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
        it.position.set(x - bb.min.x - (c.x - bb.min.x) + s.x / 2, -bb.min.y, -c.z); x += s.x + gap * Math.max(1, s.y);
        stage.add(it);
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
  const setMode = (k) => { const m = usable.find((x) => x.key === k) || usable[0]; if (!m) return; mode = m; load(m); };

  // ---------- Điều khiển: kéo xoay, cuộn/nút phóng to, bàn phím ----------
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); orbit.spin = false; spinBtn.setAttribute('aria-pressed', 'false'); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; orbit.yaw -= (e.clientX - drag.x) * 0.008; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + (e.clientY - drag.y) * 0.006, -0.2, 1.35); drag = { x: e.clientX, y: e.clientY }; });
  const end = () => { drag = null; }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  const zoom = (f) => { orbit.dist = THREE.MathUtils.clamp(orbit.dist * f, frame.r * 0.35, frame.r * 8); };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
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
      const cp = Math.cos(orbit.pitch);
      camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * cp * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * cp * orbit.dist);
      camera.lookAt(orbit.target);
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
    destroy() { views.delete(view); serial++; stage.clear(); floor.geometry.dispose(); floor.material.dispose(); grid.geometry.dispose(); grid.material.dispose(); },
    report() { return { mode: mode?.key || null, path: mode?.path || null, loaded, error: lastErr, compare: compare && measured ? measured : compare, frames, size: [canvas.width, canvas.height], modes: usable.map((m) => m.key), camera: { yaw: +orbit.yaw.toFixed(3), dist: +orbit.dist.toFixed(3) } }; },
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
