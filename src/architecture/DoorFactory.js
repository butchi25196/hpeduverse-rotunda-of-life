// DoorFactory — bộ cửa vòm hai cánh DÙNG CHUNG cho 11 cổng phòng ở sảnh và cửa ra của 11 phòng (Final Delta, mục 1).
// Cửa tĩnh (không animation): hai cánh gỗ óc chó pano nổi mở hé ~70° vào hành lang phía sau tường, ô kính quạt
// (fanlight) bán nguyệt có song đồng toả tia phía trên đố ngang. Click vào/ra vẫn do phép thử phẳng giải tích của V5
// (không phụ thuộc hình học này) nên lối đi giữ nguyên; cánh nằm sát má cửa, không chắn đường đi giữa.
//
// Hệ toạ độ cục bộ (giống bayMatrix của sảnh): +z hướng vào không gian đang đứng, mặt tường trong tại z = 0,
// tường dày `wallThick` (z ∈ [−wallThick, 0]), cánh cửa mở về phía −z (vào hành lang).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { material } from '../materials/MaterialLibrary.js';

const WALNUT_TILE = 1.2; // m — khớp tileMeters của 'walnut' (TX-09)
let shared = null;

/** Vật liệu dùng chung (gỗ óc chó TX-09, đồng thau đánh bóng, kính). `userData.keep` = không bị V5 clear() giải phóng. */
export function doorMaterials() {
  if (shared) return shared;
  const wood = material('walnut');
  const brass = new THREE.MeshStandardMaterial({ name: 'door:brass', color: 0xd9b25e, metalness: 1, roughness: 0.24, envMapIntensity: 1.3 });
  const glass = new THREE.MeshStandardMaterial({ name: 'door:glass', color: 0xd6e6e4, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.26, depthWrite: false, envMapIntensity: 1.6, side: THREE.DoubleSide });
  for (const m of [wood, brass, glass]) m.userData.keep = true;
  shared = { wood, brass, glass };
  return shared;
}

/** UV hộp theo mét (chiếu theo pháp tuyến) để vân gỗ không kéo giãn trên các thanh có kích thước khác nhau. */
function metricUV(g, tile) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** Một cánh cửa pano nổi, bản lề tại x = 0, cánh chạy về +x (rộng w, cao h, dày t, tâm dày z = 0). */
function leaf(w, h, t) {
  const wood = [], brass = [];
  const st = Math.min(0.16, w * 0.12), top = 0.16, bot = 0.3, lock = 0.2, yl = h * 0.42;
  wood.push(boxAt(st, h, t, st / 2, h / 2, 0), boxAt(st, h, t, w - st / 2, h / 2, 0)); // đố đứng
  wood.push(boxAt(w - 2 * st, top, t, w / 2, h - top / 2, 0), boxAt(w - 2 * st, bot, t, w / 2, bot / 2, 0), boxAt(w - 2 * st, lock, t, w / 2, yl, 0)); // đố ngang
  // Hai ô pano: tấm lõm mỏng + mặt nổi vát (2 bậc) ở cả hai mặt cánh.
  for (const [y0, y1] of [[bot, yl - lock / 2], [yl + lock / 2, h - top]]) {
    const pw = w - 2 * st, ph = y1 - y0, cy = (y0 + y1) / 2;
    wood.push(boxAt(pw, ph, t * 0.45, w / 2, cy, 0));
    wood.push(boxAt(pw - 0.12, ph - 0.12, t * 0.7, w / 2, cy, 0));
    wood.push(boxAt(pw - 0.24, ph - 0.24, t * 0.86, w / 2, cy, 0));
  }
  // Đồng: tấm chắn chân, tay nắm đứng hai mặt, ba bản lề.
  brass.push(boxAt(w - 0.04, 0.2, t + 0.012, w / 2, 0.14, 0));
  for (const s of [-1, 1]) brass.push(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 10).translate(w - st * 0.55, yl + 0.05, s * (t / 2 + 0.05)), boxAt(0.03, 0.06, 0.06, w - st * 0.55, yl + 0.26, s * (t / 2 + 0.025)), boxAt(0.03, 0.06, 0.06, w - st * 0.55, yl - 0.16, s * (t / 2 + 0.025)));
  for (const y of [0.35, h / 2, h - 0.35]) brass.push(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 10).translate(0, y, 0));
  return { wood: wood.map((g) => metricUV(g, WALNUT_TILE)), brass };
}

/**
 * Hình học bộ cửa (gộp theo vật liệu) trong hệ cục bộ ở trên.
 * @param {{halfWidth:number, spring:number, wallThick:number, openAngle?:number, leafThick?:number, fanlight?:boolean}} o
 * @returns {{wood:THREE.BufferGeometry, brass:THREE.BufferGeometry, glass:THREE.BufferGeometry|null, info:object}}
 */
export function doorSetGeometry({ halfWidth: hw, spring, wallThick, openAngle = 1.22, leafThick = 0.09, fanlight = true }) {
  const out = { wood: [], brass: [], glass: [] };
  const lw = hw - 0.05, lh = spring - 0.02, zh = -wallThick - leafThick / 2 - 0.03;
  for (const side of [-1, 1]) {
    const L = leaf(lw, lh, leafThick);
    // Cánh trái: bản lề x = −hw, cánh chạy +x rồi xoay +θ quanh Y (đầu tự do lùi về −z). Cánh phải đối xứng.
    const M = new THREE.Matrix4().makeTranslation(side * (hw - 0.03), 0, zh)
      .multiply(new THREE.Matrix4().makeRotationY(side < 0 ? openAngle : Math.PI - openAngle));
    for (const k of ['wood', 'brass']) for (const g of L[k]) out[k].push(g.applyMatrix4(M));
  }
  // Khuôn cửa gỗ ốp má (chạy hết bề dày tường) + đố ngang tại chân vòm.
  const jt = 0.07;
  for (const s of [-1, 1]) out.wood.push(metricUV(boxAt(jt, spring, wallThick + 0.04, s * (hw - jt / 2), spring / 2, -wallThick / 2), WALNUT_TILE));
  if (fanlight) {
    const zf = -wallThick * 0.5, r = hw - 0.02;
    out.brass.push(boxAt(2 * hw, 0.12, 0.12, 0, spring + 0.02, zf)); // đố ngang (transom)
    out.brass.push(new THREE.TorusGeometry(r - 0.03, 0.035, 8, 48, Math.PI).translate(0, spring + 0.06, zf));
    out.brass.push(new THREE.TorusGeometry(r * 0.24, 0.03, 8, 24, Math.PI).translate(0, spring + 0.06, zf));
    for (let k = 1; k <= 5; k++) { // song toả tia
      const a = (k * Math.PI) / 6, len = r * 0.76, rm = r * 0.24 + len / 2;
      out.brass.push(boxAt(0.035, len, 0.035, 0, 0, 0).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * rm, spring + 0.06 + Math.sin(a) * rm, zf));
    }
    out.glass.push(new THREE.CircleGeometry(r - 0.02, 40, 0, Math.PI).translate(0, spring + 0.06, zf));
  }
  const merge = (list) => {
    if (!list.length) return null;
    const norm = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; });
    const m = mergeGeometries(norm); list.forEach((g) => g.dispose()); norm.forEach((g) => g.dispose());
    return m;
  };
  return {
    wood: merge(out.wood), brass: merge(out.brass), glass: merge(out.glass),
    info: { leafWidth: +lw.toFixed(2), leafHeight: +lh.toFixed(2), openAngleDeg: Math.round((openAngle * 180) / Math.PI), fanlight },
  };
}

/** Lưới cửa hoàn chỉnh tại một hoặc nhiều ma trận (gộp mọi vị trí: tối đa 3 draw call). */
export function createDoorSets(opts, matrices, name = 'doors') {
  const geo = doorSetGeometry(opts), mats = doorMaterials(), group = new THREE.Group();
  group.name = name;
  for (const k of ['wood', 'brass', 'glass']) {
    if (!geo[k]) continue;
    const g = mergeGeometries(matrices.map((M) => geo[k].clone().applyMatrix4(M)));
    geo[k].dispose();
    const mesh = new THREE.Mesh(g, mats[k]);
    mesh.name = `${name}-${k}`;
    if (k === 'glass') mesh.renderOrder = 2;
    group.add(mesh);
  }
  group.userData.door = { ...geo.info, count: matrices.length };
  return group;
}
