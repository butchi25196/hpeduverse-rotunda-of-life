// Kiến trúc procedural của sảnh Rotunda (Phase 1): tường tròn liền khối có khoảng mở khớp vòm, entablature tròn nhiều tầng,
// mái vòm coffer + oculus, rào chắn đồng thau dây nhung. Một ngôn ngữ kiến trúc: đá ngà/thạch cao, đường gờ đồng tâm.
//
// Quy ước "uốn cong" (bend): hình học dựng phẳng trong hệ cục bộ của phân khu (x = độ dài cung trên mặt tường trong,
// y = cao độ, z = khoảng cách từ mặt tường hướng vào tâm), sau đó uốn lên trụ bán kính R = HALL.wallInner:
//   φ = x / R,  r = R − z  ->  (r·sinφ, y, R − r·cosφ)   ; pháp tuyến quay cùng góc φ.
// Hai phân khu kề nhau gặp nhau đúng tại φ = ±15° -> tường liền, không khe, không góc vuông thừa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HALL, BAY, TAU } from './hallConfig.js';

/** Uốn hình học phẳng (hệ phân khu) lên mặt trụ tường. Hình học cần chia đủ mịn theo x. */
export function bend(geo, R = HALL.wallInner) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), phi = x / R, r = R - z, c = Math.cos(phi), s = Math.sin(phi);
    p.setXYZ(i, r * s, p.getY(i), R - r * c);
    if (n) { const nx = n.getX(i), nz = n.getZ(i); n.setXYZ(i, nx * c - nz * s, n.getY(i), nx * s + nz * c); }
  }
  p.needsUpdate = true; if (n) n.needsUpdate = true;
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}

/** Ma trận đặt một vật thể nhỏ (đèn tường, biển…) lên mặt tường cong tại độ dài cung x, cao y, cách tường z. */
export function bendMatrix(x, y, z = 0, R = HALL.wallInner) {
  const phi = x / R, r = R - z;
  return new THREE.Matrix4().makeRotationY(-phi).setPosition(r * Math.sin(phi), y, R - r * Math.cos(phi));
}

/** Bộ dựng lưới tam giác nhỏ gọn: thêm quad/tri và tự quay mặt về phía điểm tham chiếu. */
class MeshBuilder {
  constructor({ colors = false } = {}) { this.pos = []; this.uv = []; this.col = colors ? [] : null; }
  tri(a, b, c, ref, uvs = null, shade = 1) {
    const ab = new THREE.Vector3().subVectors(b, a), ac = new THREE.Vector3().subVectors(c, a);
    const nrm = ab.cross(ac);
    if (ref && nrm.dot(new THREE.Vector3().subVectors(ref, a)) < 0) { [b, c] = [c, b]; if (uvs) uvs = [uvs[0], uvs[2], uvs[1]]; }
    for (const v of [a, b, c]) this.pos.push(v.x, v.y, v.z);
    for (let k = 0; k < 3; k++) { const t = uvs ? uvs[k] : [0, 0]; this.uv.push(t[0], t[1]); if (this.col) this.col.push(shade, shade, shade); }
  }
  quad(a, b, c, d, ref, uvs = null, shade = 1) { // a-b-c-d theo vòng
    this.tri(a, b, c, ref, uvs && [uvs[0], uvs[1], uvs[2]], shade);
    this.tri(a, c, d, ref, uvs && [uvs[0], uvs[2], uvs[3]], shade);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals(); // không chỉ mục -> pháp tuyến phẳng theo mặt (gờ bậc sắc nét)
    return g;
  }
}

// ---------------------------------------------------------------------------------------------
// TƯỜNG TRÒN
// ---------------------------------------------------------------------------------------------
/**
 * Một phân khu tường (phẳng, chưa uốn): mặt trong có khoảng mở cuốn vòm (rộng 2·openHalf, chân vòm spring),
 * má cửa + mặt dưới cuốn (reveal) xuyên hết bề dày tường. UV theo mét.
 */
export function wallBayGeometry({ top = HALL.wallTop, oh = HALL.openHalf, sp = HALL.spring } = {}) {
  const R = HALL.wallInner, hw = (R * BAY) / 2, t = HALL.wallThick;
  const pos = [], uv = [], idx = [];
  const strip = (xa, xb, n, bottom) => {
    const base = pos.length / 3;
    for (let k = 0; k <= n; k++) {
      const x = xa + ((xb - xa) * k) / n, yb = bottom(x);
      pos.push(x, yb, 0, x, top, 0); uv.push(x, yb, x, top);
    }
    for (let k = 0; k < n; k++) { const a = base + 2 * k; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); } // mặt nhìn +Z (vào tâm)
  };
  const seg = (len, step) => Math.max(2, Math.ceil(len / step));
  strip(-hw, -oh, seg(hw - oh, 0.25), () => 0);
  strip(-oh, oh, 32, (x) => sp + Math.sqrt(Math.max(0, oh * oh - x * x)));
  strip(oh, hw, seg(hw - oh, 0.25), () => 0);
  const inner = new THREE.BufferGeometry();
  inner.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  inner.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  inner.setIndex(idx); inner.computeVertexNormals();
  // Reveal: má cửa hai bên + mặt dưới cuốn vòm, từ z = 0 tới z = −t.
  const mb = new MeshBuilder();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const side of [-1, 1]) {
    const x = side * oh;
    mb.quad(V(x, 0, 0), V(x, sp, 0), V(x, sp, -t), V(x, 0, -t), V(0, sp / 2, -t / 2), [[0, 0], [0, sp], [t, sp], [t, 0]]);
  }
  const N = 24;
  for (let k = 0; k < N; k++) {
    const a0 = Math.PI - (Math.PI * k) / N, a1 = Math.PI - (Math.PI * (k + 1)) / N;
    const p0 = [oh * Math.cos(a0), sp + oh * Math.sin(a0)], p1 = [oh * Math.cos(a1), sp + oh * Math.sin(a1)];
    const s0 = oh * (Math.PI - a0), s1 = oh * (Math.PI - a1);
    mb.quad(V(p0[0], p0[1], 0), V(p1[0], p1[1], 0), V(p1[0], p1[1], -t), V(p0[0], p0[1], -t), V(0, sp, -t / 2), [[s0, 0], [s1, 0], [s1, t], [s0, t]]);
  }
  const reveal = mb.geometry();
  const innerFlat = inner.toNonIndexed();
  const g = mergeGeometries([innerFlat, reveal]);
  inner.dispose(); innerFlat.dispose(); reveal.dispose();
  return bend(g);
}

/** Dải phẳng chia mịn theo x (để uốn), mặt trước nhìn +Z, đặt ở độ sâu z (cách tường). */
export function flatStrip(x0, x1, y0, y1, z = 0, step = 0.2) {
  const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / step));
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, n, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  return g;
}

/** Hộp chia mịn theo x (để uốn): gờ chân tường, khung tranh. */
export function flatBox(x0, x1, y0, y1, z0, z1, step = 0.2) {
  const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / step));
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, n, 1, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

// ---------------------------------------------------------------------------------------------
// ENTABLATURE TRÒN (architrave – frieze – cornice) quanh toàn chu vi, không đoạn thẳng, không gãy góc
// ---------------------------------------------------------------------------------------------
/** Profile (y, d): d = độ nhô vào tâm tính từ mặt tường trong. Mỗi phần tử là một polyline (gờ sắc giữa các polyline). */
export function entablatureProfile() {
  const y0 = HALL.entablature.base;
  const P = (y, d) => [y0 + y, d];
  // Ovolo LỒI (tâm cong tại (yb, da)): bầu gờ hướng xuống và ra phía người xem — đỡ hàng trứng-mũi tên.
  const ovolo = (ya, yb, da, db, n = 7) => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * Math.PI / 2; return P(yb - (yb - ya) * Math.cos(a), da + (db - da) * Math.sin(a)); });
  const cyma = (ya, yb, da, db, n = 8) => Array.from({ length: n + 1 }, (_, k) => { const s = k / n; const w = 0.5 - 0.5 * Math.cos(Math.PI * s); return P(ya + (yb - ya) * s, da + (db - da) * w); });
  return {
    // architrave: hai fascia + gờ nhỏ
    architrave: [
      [P(0, 0), P(0, 0.10)], [P(0, 0.10), P(0.17, 0.10)], [P(0.17, 0.10), P(0.17, 0.14)], [P(0.17, 0.14), P(0.33, 0.14)],
      ovolo(0.33, 0.39, 0.14, 0.20), [P(0.39, 0.20), P(0.39, 0.12)],
    ],
    // frieze: băng phù điêu (texture TX-08)
    frieze: [[P(0.39, 0.12), P(0.67, 0.12)]],
    // cornice: gờ đỡ, băng răng cưa (dentil), mặt dưới corona, corona, cyma recta, mặt trên về chân vòm
    cornice: [
      ovolo(0.67, 0.73, 0.12, 0.24), [P(0.73, 0.24), P(0.83, 0.24)], [P(0.83, 0.24), P(0.83, 0.80)],
      [P(0.83, 0.80), P(0.97, 0.80)], [P(0.97, 0.80), P(0.97, 0.84)], cyma(0.97, 1.05, 0.84, 0.62),
      [P(1.05, 0.62), P(1.05, HALL.wallInner - HALL.dome.radius)],
    ],
    dentil: { y: y0 + 0.73, h: 0.10, d0: 0.24, d1: 0.34, w: 0.085, pitch: 0.17 },
    // Trứng-mũi tên trên ovolo dưới hàng răng cưa: tâm cong (y0+.73, .12), bán trục (.06, .12), đặt ở góc 45°.
    egg: { y: y0 + 0.73 - 0.06 * Math.SQRT1_2, d: 0.12 + 0.12 * Math.SQRT1_2, tilt: Math.atan2(Math.SQRT1_2 / 0.06, Math.SQRT1_2 / 0.12), pitch: 0.1 },
    friezeFace: 0.12,
  };
}

/** Gờ chỉ (string course) liên tục ngay trên đỉnh các vòm cổng (y 7.0): fascia + cyma + gờ phẳng, đỡ chân khung tranh. */
export function stringCourseProfile(y0 = HALL.archH) {
  const P = (y, d) => [y0 + y, d];
  const cyma = Array.from({ length: 9 }, (_, k) => { const s = k / 8, w = 0.5 - 0.5 * Math.cos(Math.PI * s); return P(0.1 + 0.09 * s, 0.05 + 0.08 * w); });
  return [[P(0.005, 0), P(0.005, 0.05)], [P(0.005, 0.05), P(0.1, 0.05)], cyma, [P(0.19, 0.13), P(0.21, 0.13)], [P(0.21, 0.13), P(0.21, 0)]];
}

/** Quay profile (y, d) quanh trục Y với bán kính r = R − d. Pháp tuyến hướng vào tâm (FrontSide). */
export function latheRing(polylines, segments = 192, R = HALL.wallInner, gap = 0) {
  const parts = polylines.map((pl) => {
    const pts = pl.map(([y, d]) => new THREE.Vector2(R - d, y));
    // LatheGeometry hướng mặt ra ngoài khi profile đi lên -> đảo thứ tự để mặt nhìn vào tâm sảnh.
    // gap (rad): chừa khoảng hở đối xứng quanh +Z (phân khu 0 — cổng chính phóng to cắt ngang gờ).
    const geo = new THREE.LatheGeometry(pts.slice().reverse(), segments, gap, TAU - 2 * gap);
    // UV: u theo mét chu vi (bán kính trong), v theo mét dọc profile.
    const uv = geo.attributes.uv;
    let len = 0; const acc = [0];
    for (let k = 1; k < pts.length; k++) { len += pts[k].distanceTo(pts[k - 1]); acc.push(len); }
    const accRev = acc.map((a) => len - a).reverse();
    for (let i = 0; i < uv.count; i++) {
      const col = i % pts.length;
      uv.setXY(i, uv.getX(i) * TAU * R, accRev[col]);
    }
    return geo;
  });
  const g = mergeGeometries(parts);
  parts.forEach((x) => x.dispose());
  return g;
}

// ---------------------------------------------------------------------------------------------
// MÁI VÒM COFFER + OCULUS
// ---------------------------------------------------------------------------------------------
/**
 * Bán cầu tâm (0, base, 0) bán kính Rd. Ô coffer theo hàng (φ = góc ngẩng) × cột (θ), 3 bậc lõm, sâu dần và nhỏ dần lên đỉnh.
 * Trả {coffers (vertex color AO), bands (vành trơn trên/dưới), rings (gờ tròn đồng tâm), oculusRim}.
 */
export function cofferedDome(spec = HALL.dome) {
  const { radius: Rd, base, oculus, rows, columns, insets, depths, rib } = spec;
  const C = new THREE.Vector3(0, base, 0);
  const at = (theta, phi, depth = 0) => { const r = Rd + depth; return new THREE.Vector3(r * Math.cos(phi) * Math.sin(theta), base + r * Math.sin(phi), r * Math.cos(phi) * Math.cos(theta)); };
  const uvAt = (theta, phi) => [theta * Rd * Math.cos(phi), phi * Rd];
  const mb = new MeshBuilder({ colors: true });
  const dT = TAU / columns;
  const AO = [1, 0.9, 0.8, 0.7, 0.62];
  for (let r = 0; r < rows.length - 1; r++) {
    const p0 = rows[r], p1 = rows[r + 1];
    // Tỉ lệ độ sâu giảm dần lên đỉnh (ô nhỏ hơn -> lõm nông hơn, giữ tỉ lệ hình học).
    const scale = 1 - 0.45 * (r / (rows.length - 2));
    for (let c = 0; c < columns; c++) {
      const t0 = c * dT, t1 = (c + 1) * dT, tc = (t0 + t1) / 2, pc = (p0 + p1) / 2;
      // Khung sườn: phần trong mỗi ô sau khi trừ nửa sườn (theo mét -> đổi ra góc tại vĩ độ tương ứng).
      const ribT = (phi) => rib / (Rd * Math.cos(phi)), ribP = rib / Rd;
      const rect = (f) => { // f: tỉ lệ co vào trong (0 = mép sườn)
        const a0 = p0 + ribP + f * (p1 - p0 - 2 * ribP) / 2, a1 = p1 - ribP - f * (p1 - p0 - 2 * ribP) / 2;
        const w0 = ribT(a0) + f * (dT - 2 * ribT(a0)) / 2, w1 = ribT(a1) + f * (dT - 2 * ribT(a1)) / 2;
        return [[t0 + w0, a0], [t1 - w0, a0], [t1 - w1, a1], [t0 + w1, a1]];
      };
      const ring = (A, B, dA, dB, shade, ref) => {
        for (let k = 0; k < 4; k++) {
          const a = A[k], b = A[(k + 1) % 4], b2 = B[(k + 1) % 4], a2 = B[k];
          mb.quad(at(a[0], a[1], dA), at(b[0], b[1], dA), at(b2[0], b2[1], dB), at(a2[0], a2[1], dB), ref,
            [uvAt(...a), uvAt(...b), uvAt(...b2), uvAt(...a2)], shade);
        }
      };
      const cell = [[t0, p0], [t1, p0], [t1, p1], [t0, p1]];
      let prev = cell, prevD = 0;
      // Sườn (mặt vòm gốc) từ mép ô tới khung bậc 1
      const steps = insets.map((f, k) => ({ rect: rect(f), d: depths[k] * scale }));
      ring(cell, rect(0), 0, 0, AO[0], C);
      prev = rect(0); prevD = 0;
      steps.forEach((s, k) => {
        const axis = at(tc, pc, (prevD + s.d) / 2); // tham chiếu cho thành bậc: trục giữa ô
        // Thành bậc (lõm ra ngoài bán kính)
        ring(prev, prev, prevD, s.d, AO[k + 1], axis);
        // Mặt bậc
        ring(prev, s.rect, s.d, s.d, AO[k + 1], C);
        prev = s.rect; prevD = s.d;
      });
      // Đáy ô
      mb.quad(...prev.map(([t, p]) => at(t, p, prevD)), C, prev.map(([t, p]) => uvAt(t, p)), AO[insets.length + 1]);
    }
  }
  const coffers = mb.geometry();
  // Vành trơn: dưới (chân vòm -> hàng 1) và trên (hàng cuối -> oculus).
  const phiOc = Math.acos(oculus / Rd);
  const band = (pa, pb, hs) => {
    const g = new THREE.SphereGeometry(Rd, 224, hs, 0, TAU, Math.PI / 2 - pb, pb - pa);
    // SphereGeometry: φ tính từ cực -> mặt hướng ra ngoài; lật chỉ số để nhìn từ trong.
    const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) { const phi = Math.asin(Math.min(1, p.getY(i) / Rd)); uv.setXY(i, uv.getX(i) * TAU * Rd * Math.cos(phi), phi * Rd); }
    return g.translate(0, base, 0);
  };
  const bands = mergeGeometries([band(0, rows[0], 6), band(rows[rows.length - 1], phiOc, 10)]);
  // Gờ tròn đồng tâm: chân vòm, mép dưới/trên vùng coffer, quanh oculus.
  const torus = (phi, tube, inset = 0) => new THREE.TorusGeometry(Rd * Math.cos(phi) - inset, tube, 10, 224).rotateX(Math.PI / 2).translate(0, base + Rd * Math.sin(phi), 0);
  const rings = mergeGeometries([
    torus(0.012, 0.11, 0.05), torus(rows[0] - 0.004, 0.07, 0.03), torus(rows[rows.length - 1] + 0.004, 0.07, 0.03),
    torus(phiOc - 0.02, 0.09, 0.05),
  ]);
  // Mép oculus: ống trụ ngắn xuyên bề dày vỏ vòm + gờ.
  const yOc = base + Rd * Math.sin(phiOc);
  const rim = new THREE.CylinderGeometry(oculus, oculus, 0.9, 96, 1, true).translate(0, yOc + 0.45, 0);
  // Cylinder mở hướng mặt ra ngoài -> lật để nhìn từ trong lòng oculus.
  const rix = rim.index.array; for (let i = 0; i < rix.length; i += 3) { const t = rix[i + 1]; rix[i + 1] = rix[i + 2]; rix[i + 2] = t; }
  const rn = rim.attributes.normal; for (let i = 0; i < rn.count; i++) rn.setXYZ(i, -rn.getX(i), -rn.getY(i), -rn.getZ(i));
  const lip = new THREE.TorusGeometry(oculus + 0.06, 0.12, 10, 96).rotateX(Math.PI / 2).translate(0, yOc + 0.02, 0);
  const oculusRim = mergeGeometries([rim, lip]);
  rim.dispose(); lip.dispose();
  return { coffers, bands, rings, oculusRim, info: { radius: Rd, base, top: +(base + Rd).toFixed(2), oculusRadius: oculus, oculusY: +yOc.toFixed(2), rows: rows.length - 1, columns, coffers: (rows.length - 1) * columns, triangles: coffers.attributes.position.count / 3 } };
}

// ---------------------------------------------------------------------------------------------
// RÀO CHẮN: trụ đồng thau + dây nhung đỏ đô võng (catenary)
// ---------------------------------------------------------------------------------------------
export function stanchionGeometry(h) {
  // Profile tiện (r, y): đế tròn bậc, thân trụ, cổ, chóp cầu + vòng móc dây.
  const pts = [
    [0.001, 0], [0.17, 0], [0.17, 0.018], [0.155, 0.03], [0.12, 0.045], [0.085, 0.06], [0.05, 0.078], [0.032, 0.1],
    [0.028, 0.13], [0.026, h - 0.16], [0.034, h - 0.14], [0.034, h - 0.12], [0.026, h - 0.105], [0.03, h - 0.07],
    [0.042, h - 0.045], [0.044, h - 0.02], [0.036, h + 0.01], [0.02, h + 0.03], [0.001, h + 0.035],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const post = new THREE.LatheGeometry(pts, 24);
  return post;
}

/** Ống dây nhung võng giữa các trụ trên elip (rx, rz), mỗi nhịp một đường catenary gần đúng (parabol). */
export function ropeGeometry(rx, rz, posts, y, sag = 0.13, radius = 0.022) {
  const parts = [];
  for (let k = 0; k < posts; k++) {
    const t0 = (k / posts) * TAU, t1 = ((k + 1) / posts) * TAU;
    const a = new THREE.Vector3(rx * Math.cos(t0), y, rz * Math.sin(t0)), b = new THREE.Vector3(rx * Math.cos(t1), y, rz * Math.sin(t1));
    const pts = Array.from({ length: 11 }, (_, i) => { const s = i / 10; const p = a.clone().lerp(b, s); p.y -= sag * 4 * s * (1 - s); return p; });
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, radius, 8, false));
  }
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

/** Bóng tiếp xúc giả (blob) dưới bộ xương: texture gradient trên mặt bệ, không tốn bóng động. */
export function contactShadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.28)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
