// Giai đoạn 4 (brief nâng cấp) · Hàm DUY NHẤT đặt hiện vật theo kích thước thật — đọc src/data/realScale.js.
// Quyết định 04/12/2026 (Nghia): "theo realScale cho tất cả", tiêu chí "cảm nhận thị giác thật hoành tráng":
//   - scale = realSize × boost / số đo theo `axis` × u (u = đơn vị cảnh trên 1 mét: phòng WORLD_SCALE, sảnh 1). Không nhân
//     DISPLAY_GRANDEUR, REPO_MODELS.size, displaySizes, pilot boost hay cỡ tủ cố định cho các mục có trong realScale.
//   - Chế độ trưng bày (grandeurConfig.showcaseMode): khủng long lớn (boost = BIG_ANIMAL_BOOST) phóng ×bigAnimalBoost, biển tên
//     ghi rõ "Kích thước thật … · Trưng bày ×…". Tắt bằng URL ?showcase=0 (chế độ học tập, đúng realScale.boost).
//   - Xoay theo `pose` (PCA cho phiến/mẫu nhỏ), chạm mặt đỡ (lift của giá đỡ), giá đỡ theo `mount`, bóng tiếp xúc.
// Mục chưa có trong realScale giữ cách đặt cũ (v5-app.js) cho tới khi có số đo.
import * as THREE from 'three';
import { realScale, BIG_ANIMAL_BOOST, grandeurConfig, displayConfig } from '../data/realScale.js';

const qp = () => { try { return new URLSearchParams(globalThis.location?.search || ''); } catch { return new URLSearchParams(); } };
/** Chế độ trưng bày cho khủng long lớn: bật mặc định (quyết định 04/12), ?showcase=0 để tắt. */
export const SHOWCASE = (() => { const v = qp().get('showcase'); return v === null ? true : v !== '0'; })();
/** Xem thử hệ số trưng bày khác: ?showcase=1.5 (chỉ để so sánh ảnh, mặc định theo grandeurConfig). */
const SHOWCASE_BOOST = (() => { const v = parseFloat(qp().get('showcase')); return v > 1 && v <= 3 ? v : null; })();

/** Mục realScale cho một id slot (null nếu chưa có). Bộ xương chưa có mục riêng dùng số đo của chính loài đó
 *  (cùng một con vật, ví dụ mosasaurus-skeleton -> mosasaurus), giá đỡ khung thép. */
export const realSpec = (id) => {
  if (realScale[id]) return realScale[id];
  const base = /-skeleton$/.test(id || '') && realScale[id.replace(/-skeleton$/, '')];
  return base ? { ...base, pose: 'mounted', mount: 'armature', derivedFrom: id.replace(/-skeleton$/, '') } : null;
};

/** 05/12: hệ số phóng riêng theo phòng (ví dụ phòng 01 phóng to mẫu nhỏ có nhãn). Đặt khi vào phòng, null ở sảnh/studio. */
let ZONE_OVERRIDE = null;
export function setZoneOverrides(map) { ZONE_OVERRIDE = map || null; }
const zoneOv = (id) => (ZONE_OVERRIDE && ZONE_OVERRIDE[id]) || null;

/** 07/12 (Nghia: "kích thước các vật trong phòng trưng bày phải thật hoành tráng"): hệ số phóng theo phòng cho hiện vật
 *  CHƯA có số đo trong realScale (mammoth, thiên thạch…). Chỉ nhân cỡ hiển thị, không suy ra số đo thật; nhãn ghi "Mô hình phóng to ×N". */
export function zoneDisplayBoost(id) {
  if (realSpec(id)) return 1;
  const b = zoneOv(id)?.boost;
  return b > 1 ? b : 1;
}

/** Hệ số hiển thị thực dùng trong cảnh cho id (gồm chế độ trưng bày). */
export function effectiveBoost(id) {
  const rs = realSpec(id); if (!rs) return 1;
  if (zoneOv(id)?.boost) return zoneOv(id).boost;
  const b = rs.boost || 1;
  if (SHOWCASE && grandeurConfig.showcaseMode && b === BIG_ANIMAL_BOOST) return SHOWCASE_BOOST || grandeurConfig.showcaseMode.bigAnimalBoost;
  return b;
}
const fmtNum = (v) => (v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toLocaleString('vi-VN');
const fmtLen = (m) => (m < 1 ? `${fmtNum(m * 100)} cm` : `${fmtNum(m)} m`);
const AXIS_WORD = { length: 'dài', height: 'cao', wingspan: 'sải cánh' };
/** Nhãn tỉ lệ cho biển tên / thẻ hiện vật, đọc chung realSize. */
export function realScaleNote(id) {
  const rs = realSpec(id); if (!rs) return '';
  const real = `${AXIS_WORD[rs.axis] || 'dài'} ${fmtLen(rs.realSize)}`;
  const b = effectiveBoost(id);
  if (b > 1.2 && (rs.boost > 1.2 || zoneOv(id)?.boost)) return `${(!zoneOv(id) && rs.label) || `Mô hình phóng to ×${fmtNum(b)}`} · thật ${real}`;
  if (b > 1.001) return `Kích thước thật: ${real} · Trưng bày ×${fmtNum(b)}`;
  return `Kích thước thật · ${real}`;
}

// --------------------------------------------------------------------------------------------- PCA
const tmpV = new THREE.Vector3();
/** Đỉnh (toạ độ thế giới, obj ở gốc, chưa xoay) — lấy mẫu tối đa ~8000 điểm. */
function samplePoints(obj, max = 8000) {
  obj.updateMatrixWorld(true);
  let total = 0; obj.traverse((o) => { if (o.isMesh) total += o.geometry.attributes.position.count; });
  const step = Math.max(1, Math.floor(total / max)), pts = [];
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += step) pts.push(tmpV.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone());
  });
  return pts;
}
/** Trị riêng/vector riêng ma trận đối xứng 3×3 (Jacobi). Trả về [{val, vec}] giảm dần. */
function eigen3(a) {
  const m = a.map((r) => r.slice()), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 50; it++) {
    let p = 0, q = 1; for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) if (Math.abs(m[i][j]) > Math.abs(m[p][q])) { p = i; q = j; }
    if (Math.abs(m[p][q]) < 1e-12) break;
    const th = 0.5 * Math.atan2(2 * m[p][q], m[q][q] - m[p][p]), c = Math.cos(th), s = Math.sin(th);
    for (let k = 0; k < 3; k++) { const mkp = m[k][p], mkq = m[k][q]; m[k][p] = c * mkp - s * mkq; m[k][q] = s * mkp + c * mkq; }
    for (let k = 0; k < 3; k++) { const mpk = m[p][k], mqk = m[q][k]; m[p][k] = c * mpk - s * mqk; m[q][k] = s * mpk + c * mqk; }
    for (let k = 0; k < 3; k++) { const vkp = v[k][p], vkq = v[k][q]; v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq; }
  }
  return [0, 1, 2].map((i) => ({ val: m[i][i], vec: new THREE.Vector3(v[0][i], v[1][i], v[2][i]) })).sort((x, y) => y.val - x.val);
}
/** Trục chính của hình (lớn -> nhỏ). */
export function principalAxes(obj) {
  const pts = samplePoints(obj), c = new THREE.Vector3();
  for (const p of pts) c.add(p); c.multiplyScalar(1 / pts.length);
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const p of pts) { const d = [p.x - c.x, p.y - c.y, p.z - c.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; }
  return eigen3(C).map((e) => e.vec.normalize());
}

/** Cách xoay theo pose. 'flat': mặt rộng nằm ngang (trục mỏng nhất thẳng đứng). 'face': mặt rộng hướng người xem (+Z). */
const POSE_FRAME = { 'lying-flat': 'flat', 'in-case': 'flat', 'on-easel': 'face' };
/** Ngoại lệ hướng đặt theo hiện vật (dáng trưng bày quen thuộc trong bảo tàng). */
const POSE_HINT = { ammonite: 'face' };

/** Xoay obj theo pose của id (chỉ cho phiến / mẫu nhỏ; động vật & bộ xương giữ trục đứng của GLB). Trả về tên khung đã dùng. */
export function orientForPose(obj, id) {
  const rs = realSpec(id); if (!rs) return null;
  const frame = POSE_HINT[id] || POSE_FRAME[rs.pose]; if (!frame) return null;
  obj.rotation.set(0, 0, 0); obj.updateMatrixWorld(true);
  const pts = samplePoints(obj, 6000);
  const [e1, e2, e3] = principalAxes(obj);
  // PCA theo đỉnh có thể lệch khi lưới dày không đều -> thử 3 cách gán trục PCA cho trục "mỏng" (Y với 'flat', Z với 'face'),
  // mỗi cách quét thêm góc quay trong mặt phẳng; chọn hướng có hộp bao mỏng nhất, rồi trục dài nhất theo X.
  const thinAxis = frame === 'flat' ? 1 : 2;
  const extent = (q) => {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], v = new THREE.Vector3();
    for (const p of pts) { v.copy(p).applyQuaternion(q); const a = [v.x, v.y, v.z]; for (let k = 0; k < 3; k++) { if (a[k] < mn[k]) mn[k] = a[k]; if (a[k] > mx[k]) mx[k] = a[k]; } }
    return [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
  };
  const Y = new THREE.Vector3(0, 1, 0);
  let best = null;
  for (const thin of [e3, e2, e1]) {
    const others = [e1, e2, e3].filter((e) => e !== thin);
    const n = thin.clone(); if (frame === 'flat' && n.dot(Y) < 0) n.negate();
    const xa = others[0].clone(), za0 = new THREE.Vector3().crossVectors(xa, n);
    // khung: thin -> trục mỏng (Y hoặc Z), others[0] -> X
    const basis = frame === 'flat' ? new THREE.Matrix4().makeBasis(xa, n, za0) : new THREE.Matrix4().makeBasis(xa, new THREE.Vector3().crossVectors(n, xa), n);
    const q0 = new THREE.Quaternion().setFromRotationMatrix(basis.transpose());
    const spin = frame === 'flat' ? Y : new THREE.Vector3(0, 0, 1);
    for (let deg = 0; deg < 180; deg += 6) {
      const q = new THREE.Quaternion().setFromAxisAngle(spin, deg * Math.PI / 180).multiply(q0);
      const e = extent(q), plane = [0, 1, 2].filter((k) => k !== thinAxis);
      const score = e[thinAxis] * 1000 + e[plane[0]] * e[plane[1]] / Math.max(e[plane[0]], e[plane[1]]); // mỏng nhất, rồi gọn nhất
      if (!best || score < best.score) best = { score, q, e, plane };
    }
  }
  let q = best.q;
  // Trục dài nhất trong mặt phẳng -> X (người xem nhìn theo chiều dài).
  if (best.e[best.plane[1]] > best.e[best.plane[0]]) q = new THREE.Quaternion().setFromAxisAngle(frame === 'flat' ? Y : new THREE.Vector3(0, 0, 1), Math.PI / 2).multiply(q);
  obj.quaternion.copy(q);
  obj.updateMatrixWorld(true);
  return frame;
}

/** Hệ số scale theo realScale (sau khi đã xoay). u: đơn vị cảnh / mét. Trả về { k, limitedBy, expected, measuredAxis }. */
export function realScaleFactor(id, box, u, heightGain = 1) {
  const rs = realSpec(id); if (!rs) return null;
  const d = box.getSize(new THREE.Vector3());
  const b = effectiveBoost(id);
  const measured = rs.axis === 'height' ? d.y : Math.max(d.x, d.z);
  if (!(measured > 0)) return null;
  let k = (rs.realSize * b * u) / measured, limitedBy = null;
  // maxHeight theo cùng tỉ lệ trưng bày (chế độ trưng bày nâng cả trần chiều cao theo b / boost gốc).
  // heightGain: phần cao thêm do levelOnFeet nghiêng thân cho chân chạm sàn — không phải lỗi tỉ lệ, không tính vào maxHeight.
  if (rs.maxHeight) { const mh = rs.maxHeight * (b / (rs.boost || 1)) * u, dy = d.y / (heightGain || 1), tol = heightGain > 1 ? 1.06 : 1; /* nghiêng thân làm hộp bao cao thêm vài % (cổ nhô lên): dung sai 6 % */ if (dy * k > mh * tol) { k = mh / dy; limitedBy = 'maxHeight'; } }
  return { k, limitedBy, expected: rs.realSize * b, boost: b, axis: rs.axis };
}

/**
 * 07/12 (Nghia: "khủng long cổ dài đang lỗi 2 chân sau bị nhấc lên khỏi mặt đất"): một số GLB phục dựng đứng bốn chân
 * bị nghiêng sẵn trong file (Brachiosaurus: chân sau cao hơn chân trước ≈ 3,5 % chiều cao, tức ≈ 0,6 m khi dài 31,5 m).
 * Đặt hiện vật theo đáy hộp bao thì chỉ chân trước chạm bệ. Hàm này tìm hai cụm chân thấp nhất cách nhau dọc trục dài
 * (trước/sau), rồi xoay quanh trục ngang cho cả hai cùng chạm mặt đỡ. Chỉ áp cho pose 'standing'; bỏ qua hai đầu mút
 * (mõm, chóp đuôi) và chỉ xoay khi lệch rõ (> 0,4°), tối đa 10°. Gọi SAU orientForPose, TRƯỚC khi đo hộp bao / scale.
 * Trả về góc đã xoay (độ) hoặc 0.
 */
export function levelOnFeet(obj, id) {
  const rs = realSpec(id); if (!rs || rs.pose !== 'standing' || rs.levelFeet === false) return 0;
  const pts = samplePoints(obj, 20000); if (pts.length < 50) return 0;
  const mn = new THREE.Vector3(Infinity, Infinity, Infinity), mx = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const p of pts) { mn.min(p); mx.max(p); }
  const ex = mx.x - mn.x, ez = mx.z - mn.z, H = mx.y - mn.y; if (!(H > 0)) return 0;
  const long = ex >= ez ? 'x' : 'z', Lmin = long === 'x' ? mn.x : mn.z, L = long === 'x' ? ex : ez;
  const N = 24, bins = Array.from({ length: N }, () => ({ y: Infinity, l: 0 }));
  for (const p of pts) {
    const l = long === 'x' ? p.x : p.z, i = Math.min(N - 1, Math.max(0, Math.floor((l - Lmin) / L * N)));
    if (p.y < bins[i].y) bins[i] = { y: p.y, l };
  }
  const inner = (i) => i >= 2 && i <= N - 3; // bỏ mõm / chóp đuôi
  let g = -1; for (let i = 0; i < N; i++) if (inner(i) && (g < 0 || bins[i].y < bins[g].y)) g = i;
  if (g < 0) return 0;
  let h = -1;
  for (let i = 0; i < N; i++) {
    if (!inner(i) || Math.abs(i - g) < 4) continue;
    const isMin = bins[i].y <= bins[i - 1].y && bins[i].y <= bins[i + 1].y;
    if (!isMin || bins[i].y - bins[g].y > 0.12 * H) continue;
    if (h < 0 || bins[i].y < bins[h].y) h = i;
  }
  if (h < 0) return 0;
  const dy = bins[h].y - bins[g].y, dl = bins[h].l - bins[g].l;
  let ang = Math.atan2(dy, Math.abs(dl)); if (ang < 0.4 * Math.PI / 180) return 0;
  ang = Math.min(ang, 10 * Math.PI / 180);
  // Xoay quanh trục ngang vuông góc trục dài, chọn chiều làm cụm chân h hạ xuống.
  const axis = long === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const h0 = new THREE.Box3().setFromObject(obj, true).getSize(new THREE.Vector3()).y;
  const sgn = (long === 'x' ? -1 : 1) * Math.sign(dl); // quay +z: điểm ở +x đi lên; quay +x: điểm ở +z đi xuống
  obj.rotateOnWorldAxis(axis, sgn * ang);
  obj.updateMatrixWorld(true);
  obj.userData.feetLevelDeg = +(sgn * ang * 180 / Math.PI).toFixed(2);
  obj.userData.feetLevelGain = h0 > 0 ? new THREE.Box3().setFromObject(obj, true).getSize(new THREE.Vector3()).y / h0 : 1;
  return obj.userData.feetLevelDeg;
}

/** Nghiêng phiến trên giá: đỉnh ngả ra sau (−Z) displayConfig.easelAngleDeg. Gọi SAU khi scale. */
export function tiltForEasel(obj, id) {
  const rs = realSpec(id); if (!rs || rs.pose !== 'on-easel') return 0;
  const a = -(displayConfig.easelAngleDeg || 22) * Math.PI / 180;
  obj.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a));
  obj.updateMatrixWorld(true);
  return a;
}

// --------------------------------------------------------------------------------------------- giá đỡ
const MAT = {};
function mat(kind) {
  if (MAT[kind]) return MAT[kind];
  if (kind === 'steel') MAT.steel = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.55, metalness: 0.7 });
  if (kind === 'acrylic') MAT.acrylic = new THREE.MeshStandardMaterial({ color: 0xdfe8ec, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.38, depthWrite: false });
  if (kind === 'brass') MAT.brass = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.4, metalness: 0.8 });
  if (kind === 'shadow') {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    MAT.shadow = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  return MAT[kind];
}
const GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 12), plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), arc: new THREE.TorusGeometry(1, 0.06, 6, 16, Math.PI) };
const part = (g, m, name) => { const o = new THREE.Mesh(GEO[g], mat(m)); o.name = name; o.raycast = () => {}; o.castShadow = false; return o; };

/** Độ nâng (đơn vị cảnh) giá đỡ tạo ra giữa mặt đỡ và đáy hiện vật. */
export function mountLift(id, u) {
  if (zoneOv(id)?.ground) return 0; // 08/12: đứng thẳng trên mặt bệ (không cột/chốt đỡ)
  if (zoneOv(id)?.lift) return zoneOv(id).lift * u; // cột đỡ cao: mẫu "đang bơi"
  const m = realSpec(id)?.mount;
  if (m === 'cradle') return 0.02 * u;
  if (m === 'pin') return 0.08 * u;
  if (m === 'easel') return 0.02 * u;
  if (m === 'twin-cradle') return 0.06 * u;
  return 0;
}

/** Điểm thấp nhất của thân (bỏ phần chân sát đáy) quanh mặt cắt x = xs, trong hộp b. Dùng cho trụ khung thép bộ xương. */
function bellyY(pts, b, axisX, xs, minUp) {
  const W = axisX ? b.max.z - b.min.z : b.max.x - b.min.x, cz = axisX ? (b.min.z + b.max.z) / 2 : (b.min.x + b.max.x) / 2, L = axisX ? b.max.x - b.min.x : b.max.z - b.min.z;
  let y = Infinity;
  for (const p of pts) {
    const a = axisX ? p.x : p.z, c = axisX ? p.z : p.x;
    if (Math.abs(a - xs) > L * 0.05 || Math.abs(c - cz) > W * 0.25 || p.y < minUp) continue;
    if (p.y < y) y = p.y;
  }
  return y;
}

/**
 * Dựng giá đỡ cho obj (đã đặt đúng chỗ, đã scale). supportY: mặt đỡ (đơn vị cảnh). u: đơn vị cảnh / mét.
 * Trả về Group tên "mount:<id>" (null nếu mount là 'plinth'/'none' hoặc không có realScale).
 */
export function buildMount(obj, id, supportY, u) {
  const rs = realSpec(id); if (!rs || !rs.mount || rs.mount === 'none' || rs.mount === 'plinth' || zoneOv(id)?.ground) return null;
  const g = new THREE.Group(); g.name = 'mount:' + id; g.userData.mountFor = id; g.userData.mount = rs.mount;
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj, true), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const axisX = s.x >= s.z, L = Math.max(s.x, s.z), W = Math.min(s.x, s.z), lift = mountLift(id, u);
  const add = (o, x, y, z, sx, sy, sz, ry = 0) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = ry; g.add(o); return o; };
  if (rs.mount === 'armature') {
    // Khung thép đen mờ: 2 trụ từ mặt bệ lên bụng/ngực (35 % và 65 % chiều dài) + đế thép.
    const pts = samplePoints(obj, 20000), r = Math.max(0.03, Math.min(0.06, L / u * 0.004)) * u;
    for (const f of [0.35, 0.65]) {
      const xs = (axisX ? b.min.x : b.min.z) + L * f;
      const top = bellyY(pts, b, axisX, xs, supportY + s.y * 0.18);
      if (!Number.isFinite(top) || top <= supportY + 0.1 * u) continue;
      const h = top - supportY + 0.02 * u, px = axisX ? xs : c.x, pz = axisX ? c.z : xs;
      add(part('cyl', 'steel', 'armature-post'), px, supportY + h / 2, pz, r, h, r);
      add(part('box', 'steel', 'armature-foot'), px, supportY + 0.01 * u, pz, r * 7, 0.02 * u, r * 7);
    }
  } else if (rs.mount === 'cradle') {
    // Đế mica trong ôm đáy: khối thấp 2 cm theo dấu chân mẫu.
    add(part('box', 'acrylic', 'cradle'), c.x, supportY + lift / 2, c.z, s.x * 0.78, lift, s.z * 0.78);
  } else if (rs.mount === 'twin-cradle') {
    // Hai giá chữ U đỡ ở 25 % và 75 % chiều dài.
    for (const f of [0.25, 0.75]) {
      const xs = (axisX ? b.min.x : b.min.z) + L * f, px = axisX ? xs : c.x, pz = axisX ? c.z : xs;
      add(part('box', 'brass', 'twin-cradle-foot'), px, supportY + 0.01 * u, pz, axisX ? 0.05 * u : W * 0.7, 0.02 * u, axisX ? W * 0.7 : 0.05 * u);
      const arc = add(part('arc', 'brass', 'twin-cradle-u'), px, supportY + lift + W * 0.28, pz, W * 0.3, W * 0.3, W * 0.3, axisX ? Math.PI / 2 : 0);
      arc.rotation.x = Math.PI; // chữ U mở lên trên
    }
  } else if (rs.mount === 'pin') {
    // Chốt đồng: đế tròn + thanh mảnh tới đáy mẫu.
    const r = 0.004 * u;
    add(part('cyl', 'brass', 'pin-base'), c.x, supportY + 0.006 * u, c.z, Math.max(0.05 * u, W * 0.3), 0.012 * u, Math.max(0.05 * u, W * 0.3));
    add(part('cyl', 'brass', 'pin-rod'), c.x, supportY + lift / 2, c.z, r, lift + 0.01 * u, r);
  } else if (rs.mount === 'easel') {
    // Giá nghiêng: tấm lưng song song mặt phiến, ngay sau phiến; gờ đỡ ở mép dưới; thanh chống từ lưng xuống mặt đỡ.
    // Trục của phiến sau orientForPose + tiltForEasel: chỉ còn phép nghiêng quanh X (KHÔNG dùng obj.quaternion: nó gồm cả phép xoay PCA).
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -(displayConfig.easelAngleDeg || 22) * Math.PI / 180), nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const pts = samplePoints(obj, 6000), ctr = new THREE.Vector3(); for (const p of pts) ctr.add(p); ctr.multiplyScalar(1 / pts.length);
    const ext = (ax) => { let lo = Infinity, hi = -Infinity; for (const p of pts) { const t = tmpV.copy(p).sub(ctr).dot(ax); if (t < lo) lo = t; if (t > hi) hi = t; } return [lo, hi]; };
    const [n0] = ext(nrm), [u0, u1] = ext(up), [r0, r1] = ext(rt), th = 0.012 * u;
    const mid = ctr.clone().addScaledVector(up, (u0 + u1) / 2).addScaledVector(rt, (r0 + r1) / 2);
    const back = mid.clone().addScaledVector(nrm, n0 - th / 2);
    const board = add(part('box', 'steel', 'easel-board'), back.x, back.y, back.z, (r1 - r0) * 0.92, (u1 - u0) * 1.02, th); board.quaternion.copy(q);
    const lipC = ctr.clone().addScaledVector(up, u0 - lift / 2).addScaledVector(rt, (r0 + r1) / 2).addScaledVector(nrm, (n0 + th) / 2 + 0.01 * u);
    const lip = add(part('box', 'brass', 'easel-lip'), lipC.x, Math.max(supportY + lift / 2, lipC.y), lipC.z, (r1 - r0) * 0.92, lift, 0.03 * u); lip.quaternion.copy(q);
    const top = back.clone().addScaledVector(up, (u1 - u0) * 0.25).addScaledVector(nrm, -th);
    const legH = Math.max(0.02 * u, top.y - supportY), lb = top.clone().addScaledVector(nrm, -legH * 0.35);
    const leg = add(part('box', 'steel', 'easel-leg'), (top.x + lb.x) / 2, supportY + legH / 2, (top.z + lb.z) / 2, 0.018 * u, Math.hypot(legH, legH * 0.35), 0.018 * u);
    leg.lookAt(new THREE.Vector3(lb.x, supportY, lb.z)); leg.rotateX(Math.PI / 2);
  }
  return g;
}

/** Bóng tiếp xúc (decal mềm) dưới hiện vật, nằm trên mặt đỡ. */
export function contactShadow(obj, supportY) {
  const b = new THREE.Box3().setFromObject(obj, true), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const o = new THREE.Mesh(GEO.plane, mat('shadow')); o.name = 'contact-shadow'; o.raycast = () => {};
  o.position.set(c.x, supportY + 0.003, c.z); o.scale.set(s.x * 1.15, 1, s.z * 1.15); o.renderOrder = 1;
  return o;
}

/** Tâm XZ của "bàn chân" (đỉnh sát đáy) — bộ xương căn theo chân, không theo chóp đuôi. */
export function feetCenter(obj, baseY, band) {
  const pts = samplePoints(obj, 20000);
  let n = 0, mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
  for (const p of pts) { if (p.y > baseY + band) continue; n++; mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mnz = Math.min(mnz, p.z); mxz = Math.max(mxz, p.z); }
  return n >= 8 ? { x: (mnx + mxx) / 2, z: (mnz + mxz) / 2 } : null;
}
