// Nhìn xuyên giữa sảnh và phòng (Phase 1 hoàn thiện, mục 3.3).
// Chỉ một renderer, chỉ một cảnh được nạp: thay vì dựng đồng thời phòng bên kia cửa, chụp MỘT LẦN cảnh thật
// (render-to-texture, HalfFloat tuyến tính để tone mapping cuối áp đúng như cảnh gốc) từ ngưỡng cửa nhìn vào,
// rồi dán lên vách cuối một hành lang ngắn sau cửa. Phép chiếu lệch trục (off-axis) khớp đúng kích thước vách:
// đứng ở ngưỡng cửa phía bên này sẽ thấy phối cảnh đúng; ở xa vẫn đọc như khoảng không gian phía sau.
// Chi phí: 1 lượt render nhỏ cho mỗi lần chụp (sảnh: chụp nền lúc rảnh, mỗi cổng một lần; phòng: khi phòng dựng xong).
// Bộ nhớ: mỗi ảnh ≤ 512×576 RGBA16F (~2.4 MB); tối đa 22 ảnh trong phiên.
import * as THREE from 'three';

const store = new Map(); // key -> { rt, at, ms }
const listeners = new Map(); // key -> Set<fn(texture)>
let stats = { captures: 0, lastMs: 0, totalMs: 0 };

/**
 * Chụp cảnh hiện tại.
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {string} key  'hall:<bay>' | 'room:<zone>'
 * @param {{eye:THREE.Vector3, dir:THREE.Vector3, halfW:number, yBottom:number, yTop:number, d:number, size?:[number,number]}} v
 *   Vách hiển thị rộng 2·halfW, từ yBottom tới yTop (tương đối mắt: yBottom < 0 < yTop), cách mắt d.
 */
export function captureView(renderer, scene, key, v) {
  const t0 = performance.now();
  const aspect = (2 * v.halfW) / (v.yTop - v.yBottom);
  const H = v.size?.[1] ?? 576, W = Math.round(H * aspect / 8) * 8 || 8;
  let rec = store.get(key);
  if (!rec || rec.rt.width !== W || rec.rt.height !== H) {
    rec?.rt.dispose();
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0, depthBuffer: true });
    rt.texture.name = `see-through:${key}`;
    rt.texture.generateMipmaps = false; rt.texture.minFilter = THREE.LinearFilter;
    rec = { rt }; store.set(key, rec);
  }
  const n = 0.08, f = 220, k = n / v.d;
  const cam = new THREE.PerspectiveCamera();
  cam.position.copy(v.eye);
  cam.lookAt(v.eye.clone().add(v.dir));
  cam.updateMatrixWorld(true);
  cam.projectionMatrix.makePerspective(-v.halfW * k, v.halfW * k, v.yTop * k, v.yBottom * k, n, f);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const prevRT = renderer.getRenderTarget(), prevAuto = renderer.info.autoReset;
  // Không làm sai số đo draw call của khung hình chính: lưu rồi khôi phục bộ đếm (V2.1: trước đây chỉ tắt autoReset nên lượt chụp
  // CỘNG DỒN vào số của khung trước cho tới khung kế tiếp — đo giữa hai khung bị đội số).
  const info = renderer.info.render, saved = { calls: info.calls, triangles: info.triangles, points: info.points, lines: info.lines };
  renderer.info.autoReset = false;
  renderer.setRenderTarget(rec.rt);
  renderer.clear();
  renderer.render(scene, cam);
  renderer.setRenderTarget(prevRT);
  renderer.info.autoReset = prevAuto;
  Object.assign(info, saved);
  rec.at = Date.now(); rec.ms = Math.round(performance.now() - t0);
  stats = { captures: stats.captures + 1, lastMs: rec.ms, totalMs: stats.totalMs + rec.ms };
  for (const fn of listeners.get(key) || []) fn(rec.rt.texture);
  return rec.rt.texture;
}

export function viewTexture(key) { return store.get(key)?.rt.texture || null; }

/** Đăng ký nhận ảnh khi có (gọi ngay nếu đã có). Trả hàm huỷ. */
export function onView(key, fn) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(fn);
  const t = viewTexture(key); if (t) fn(t);
  return () => listeners.get(key)?.delete(fn);
}

export function seeThroughInfo() {
  const keys = [...store.keys()];
  let bytes = 0; for (const { rt } of store.values()) bytes += rt.width * rt.height * 8;
  return { ...stats, keys, hall: keys.filter((k) => k.startsWith('hall:')).length, room: keys.filter((k) => k.startsWith('room:')).length, gpuMB: +(bytes / 1048576).toFixed(1) };
}

/**
 * Hành lang ngắn sau cửa + vách ảnh. Hệ cục bộ: ngưỡng cửa tại z = 0, hành lang chạy về −z, sàn y = 0.
 * @returns {{group:THREE.Group, panel:THREE.Mesh, setTexture(t):void}}
 */
export function passage({ halfW, height, depth, fallback, wallMaterial, floorMaterial }) {
  const g = new THREE.Group(); g.name = 'see-through-passage';
  const mat = new THREE.MeshBasicMaterial({ name: 'see-through:view', map: fallback || null, color: fallback ? 0xffffff : 0x2a241e, toneMapped: true });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2 * halfW, height).translate(0, height / 2, -depth), mat);
  panel.name = 'see-through-view';
  // keep: V5 clear() huỷ cả texture trong vật liệu -> không để nó huỷ ảnh chụp dùng chung/ảnh dự phòng.
  mat.userData.keep = true;
  g.add(panel);
  if (wallMaterial) {
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(depth, height).rotateY(-s * Math.PI / 2).translate(s * halfW, height / 2, -depth / 2), wallMaterial);
      g.add(w);
    }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(2 * halfW, depth).rotateX(Math.PI / 2).translate(0, height, -depth / 2), wallMaterial);
    g.add(ceil);
  }
  if (floorMaterial) g.add(new THREE.Mesh(new THREE.PlaneGeometry(2 * halfW, depth).rotateX(-Math.PI / 2).translate(0, 0.002, -depth / 2), floorMaterial));
  return {
    group: g, panel,
    setTexture(t) { mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true; panel.userData.live = !!(t && t.name?.startsWith('see-through:')); },
  };
}
