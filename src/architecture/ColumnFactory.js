// ColumnFactory — cột Corinthian MODULAR dùng chung toàn bảo tàng (sảnh, 11 phòng ở Phase 2).
// Nguồn: column-base / column-shaft / column-capital.glb (cùng hệ toạ độ với arch.glb, trục cột tại x ≈ −0.277).
// Bản dẫn xuất: assets-derived/<tier>/architecture/column-modular.glb (1 file, 3 mesh, Meshopt + WebP) — tools/derive-column-modular.mjs.
//
// Quy tắc lắp ráp:
//  • Chuẩn hoá: chuyển thuộc tính lượng tử hoá sang Float32, áp ma trận node, dời trục cột về (0, y, 0), đáy chân cột tại y = 0.
//  • Scale ĐỒNG NHẤT `scale` cho cả 3 bộ phận. Chỉ THÂN cột được kéo theo trục Y để đạt chiều cao yêu cầu;
//    chân và đầu cột giữ nguyên tỉ lệ (không kéo méo hoa văn acanthus/volute, không kéo đường gờ chân cột).
//  • Mặt cắt nối (đáy/đỉnh từng bộ phận) được khoá khi simplify nên chân–thân–đầu đồng trục, khít, không hở/chồng.
//  • Thân cột: bỏ UV atlas (sẽ bị kéo giãn), sinh UV TRỤ theo MÉT (u = góc·bán kính, v = cao độ) + texture đá lặp liền mạch,
//    pháp tuyến tính lại SAU khi kéo dài (rãnh khía flute giữ đúng hướng sáng).
//  • Hình học theo chiều cao được cache: mọi cột cùng chiều cao dùng chung một BufferGeometry (một lần upload GPU).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { assets } from '../core/AssetManager.js';

export const COLUMN_SOURCES = {
  modular: 'assets/architecture/column-modular.glb', // chỉ tồn tại dạng dẫn xuất (assets-derived/<tier>/...)
  base: 'AR-01B',
  shaft: 'AR-01C',
  capital: 'AR-01D',
  reference: 'AR-01F', // column-full.glb: chỉ dùng đối chiếu hình dáng, không đặt vào cảnh
};

const PARTS = ['base', 'shaft', 'capital'];
const SHAFT_TILE_METERS = 2.0;
// Tỉ lệ (theo chiều dài thân gốc) của vành chân thân và cụm astragal đỉnh thân — không bị kéo dãn.
const SHAFT_END_ZONES = [0.03, 0.075]; // (lịch sử: kéo từng đoạn thân GLB; nay thân là procedural, xem shaftLathe)

/** Thuộc tính glTF lượng tử hoá (Int16/Int8 normalized) -> Float32 để biến đổi không mất chính xác. */
function toFloat(attr) {
  if (!attr || (attr.array instanceof Float32Array && !attr.isInterleavedBufferAttribute)) return attr;
  const n = attr.count, k = attr.itemSize, out = new Float32Array(n * k);
  const get = [attr.getX, attr.getY, attr.getZ, attr.getW].map((f) => f.bind(attr)); // getX… tự giải chuẩn hoá (normalized)
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = get[j](i);
  return new THREE.BufferAttribute(out, k);
}

/** Bán kính lớn nhất của các đỉnh nằm trong dải [y, y+dy] (dy âm: dải phía dưới y). */
function ringRadius(g, y, dy) {
  const p = g.attributes.position, lo = Math.min(y, y + dy), hi = Math.max(y, y + dy);
  let r = 0;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i); if (v >= lo && v <= hi) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); }
  return r;
}

/**
 * Thân cột tiện procedural (mét). Hệ toạ độ: trục Y, đáy thân tại y0, đỉnh (mặt nối đầu cột) tại y1.
 * Hồ sơ: gờ chân (fillet + cavetto) -> thân có entasis (1/3 dưới thẳng, thu còn 92 %) -> cổ cột -> astragal tròn -> cavetto
 * loe khớp rCap. 24 rãnh khía bán nguyệt, vuốt mờ ở hai đầu. Trả geometry có chỉ số (pháp tuyến tính sau).
 */
export function shaftLathe({ y0, y1, rBottom, rCap, segments = 144, flutes = 24 }) {
  const H = y1 - y0, r0 = rBottom * 0.985, rT = r0 * 0.92;
  const a = Math.min(0.055, H * 0.008 + 0.02); // bán kính bead astragal
  const rows = [];
  const push = (y, r, w = 0) => rows.push([y, r, w]);
  // Chân: fillet thẳng + cavetto (cung 1/4) về r0.
  push(y0, rBottom); push(y0 + 0.035, rBottom);
  for (let i = 1; i <= 6; i++) { const t = i / 6, ang = t * Math.PI / 2; push(y0 + 0.035 + 0.11 * Math.sin(ang), r0 + (rBottom - r0) * Math.cos(ang)); }
  // Thân: entasis; rãnh khía vuốt vào trong 0.22 m đầu và cuối.
  const yb = y0 + 0.145, yNeck = y1 - (0.12 + 2 * a + 0.05), yt = yNeck - 0.06;
  const body = segments > 160 ? 28 : 16;
  for (let i = 0; i <= body; i++) {
    const t = i / body, y = yb + (yt - yb) * t, u = (y - yb) / (yt - yb);
    const r = u < 1 / 3 ? r0 : r0 - (r0 - rT) * ((u - 1 / 3) / (2 / 3)) ** 1.6;
    const fade = Math.min(1, (y - yb) / 0.22, (yt - y) / 0.22);
    push(y, r, Math.max(0, fade) ** 0.7);
  }
  // Cổ cột trơn, rồi astragal (bán nguyệt) + fillet.
  push(yNeck, rT);
  const yA = yNeck + 0.02;
  push(yA, rT);
  for (let i = 0; i <= 10; i++) { const ang = -Math.PI / 2 + (i / 10) * Math.PI; push(yA + a + a * Math.sin(ang), rT + a * Math.cos(ang) * 0.85); }
  const yF = yA + 2 * a;
  push(yF + 0.012, rT + 0.006);
  // Cavetto loe từ cổ lên đúng bán kính đáy đầu cột.
  const yc = yF + 0.012, hc = y1 - yc;
  for (let i = 1; i <= 8; i++) { const t = i / 8; push(yc + hc * t, rT + 0.006 + (rCap - rT - 0.006) * (1 - Math.cos(t * Math.PI / 2))); }
  const n = segments, P = [], idx = [];
  const fl = (th) => { const ph = ((th / (2 * Math.PI)) * flutes) % 1, u = (ph - 0.5) / 0.41; return Math.abs(u) >= 1 ? 0 : Math.sqrt(1 - u * u); };
  const depth = r0 * 0.05;
  for (const [y, r, w] of rows) for (let j = 0; j < n; j++) { const th = (j / n) * 2 * Math.PI, rr = r - w * depth * fl(th); P.push(Math.cos(th) * rr, y, Math.sin(th) * rr); }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
    const A = i * n + j, B = i * n + (j + 1) % n, C = A + n, D = B + n;
    idx.push(A, C, B, B, C, D);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData.profile = { r0: +r0.toFixed(3), rTop: +rT.toFixed(3), astragalOuter: +(rT + a * 0.85).toFixed(3), rCap: +rCap.toFixed(3), rBottom: +rBottom.toFixed(3), flutes };
  return g;
}

function bakedGeometry(mesh) {
  const g = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(mesh.geometry.attributes)) g.setAttribute(name, toFloat(attr));
  if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
  mesh.updateWorldMatrix(true, false);
  g.applyMatrix4(mesh.matrixWorld);
  return g;
}

export class ColumnFactory {
  /** @param {{tier?: 'low'|'high', scale?: number}} opts scale: hệ số đồng nhất (7 = khớp cột liền của arch.glb). */
  constructor({ tier = 'low', scale = 7 } = {}) {
    this.tier = tier;
    this.scale = scale;
    this.parts = null; // {base, shaft, capital} BufferGeometry chuẩn hoá (đơn vị gốc, trục tại 0)
    this.dims = null;
    this.cache = new Map();
    this.materials = null;
    this.source = null;
    this.loading = null;
  }

  /** Nạp một lần: ưu tiên bản dẫn xuất gộp; nếu thiếu dùng 3 file nguồn theo manifest. */
  load() {
    if (!this.loading) this.loading = this.#load();
    return this.loading;
  }

  async #load() {
    let meshes = null;
    try {
      const g = await assets.gltf(COLUMN_SOURCES.modular, { tier: this.tier });
      meshes = this.#findParts(g.scene);
      this.source = { kind: 'derived', url: g.userData.url, triangles: g.userData.triangles };
    } catch (e) {
      console.warn('[ColumnFactory] Không có bản dẫn xuất column-modular, dùng 3 GLB nguồn:', e.message);
      const loaded = await Promise.all(PARTS.map((p) => assets.gltf(COLUMN_SOURCES[p])));
      meshes = {};
      PARTS.forEach((p, i) => { meshes[p] = this.#firstMesh(loaded[i].scene); });
      this.source = { kind: 'source', url: loaded.map((g) => g.userData.url), triangles: loaded.reduce((n, g) => n + g.userData.triangles, 0) };
    }
    const geo = {};
    for (const p of PARTS) geo[p] = bakedGeometry(meshes[p]);
    // Trục cột = tâm hộp bao thân cột (thân tròn, đối xứng). Đáy chân cột -> y = 0.
    const sb = new THREE.Box3().setFromBufferAttribute(geo.shaft.attributes.position);
    const bb = new THREE.Box3().setFromBufferAttribute(geo.base.attributes.position);
    const cb = new THREE.Box3().setFromBufferAttribute(geo.capital.attributes.position);
    const ax = (sb.min.x + sb.max.x) / 2, az = (sb.min.z + sb.max.z) / 2, y0 = bb.min.y;
    for (const p of PARTS) geo[p].translate(-ax, -y0, -az);
    this.parts = geo;
    this.dims = {
      axis: [+ax.toFixed(4), +az.toFixed(4)],
      base: [bb.min.y - y0, bb.max.y - y0],
      shaft: [sb.min.y - y0, sb.max.y - y0],
      capital: [cb.min.y - y0, cb.max.y - y0],
      shaftRadius: Math.max(sb.max.x - sb.min.x, sb.max.z - sb.min.z) / 2,
      baseHalf: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2,
      capitalHalf: Math.max(cb.max.x - cb.min.x, cb.max.z - cb.min.z) / 2,
      // Bán kính mặt nối (đo trên hình học gốc): đáy đầu cột và đỉnh chân cột -> thân procedural khớp đúng hai mặt này.
      capitalBottomR: ringRadius(geo.capital, cb.min.y - y0, 0.02 * (cb.max.y - cb.min.y)),
      baseTopR: ringRadius(geo.base, bb.max.y - y0, -0.02 * (bb.max.y - bb.min.y)),
      shaftBottomR: ringRadius(geo.shaft, sb.min.y - y0, 0.01 * (sb.max.y - sb.min.y)),
      // Khe/chồng giữa các bộ phận theo trục Y (đơn vị gốc): > 0 là hở, < 0 là chồng.
      joints: { baseShaft: +(sb.min.y - bb.max.y).toFixed(5), shaftCapital: +(cb.min.y - sb.max.y).toFixed(5) },
    };
    this.materials = this.#makeMaterials(meshes.capital.material);
    return this;
  }

  #firstMesh(root) { let m = null; root.traverse((o) => { if (!m && o.isMesh) m = o; }); if (!m) throw new Error('GLB không có mesh'); return m; }

  #findParts(root) {
    const out = {};
    root.traverse((o) => { if (o.isMesh) for (const p of PARTS) if (!out[p] && (o.name === p || o.parent?.name === p || o.name.startsWith(p))) out[p] = o; });
    for (const p of PARTS) if (!out[p]) throw new Error(`column-modular thiếu bộ phận ${p}`);
    return out;
  }

  #makeMaterials(tripo) {
    // 02/12 đợt 2: TOÀN BỘ trụ lớn màu TRẮNG SỨ — bỏ basecolor ngà/đá, giữ normal map (chi tiết acanthus) của GLB;
    // bề mặt men bóng (roughness thấp, phản xạ môi trường rõ) cho cả chân, thân, đầu cột -> một khối đồng nhất.
    const PORCELAIN = 0xf8f7f3;
    const ornament = tripo.clone();
    ornament.name = 'column:porcelain-ornament';
    ornament.map = null;
    ornament.color.set(PORCELAIN);
    ornament.roughness = 1.5; // nhân với kênh G của MR map (~0.16) -> ≈ 0.24
    ornament.metalness = 0;
    ornament.envMapIntensity = 1.0;
    const shaft = new THREE.MeshStandardMaterial({ name: 'column:porcelain-shaft', color: PORCELAIN, roughness: 0.22, metalness: 0, envMapIntensity: 1.0 });
    return { ornament, shaft };
  }

  /** Chiều cao các bộ phận (mét) theo scale hiện tại. */
  metrics(height) {
    const s = this.scale, d = this.dims;
    const baseH = d.base[1] * s;
    const capH = (d.capital[1] - d.capital[0]) * s;
    const shaftNatural = (d.shaft[1] - d.shaft[0]) * s;
    const shaftH = height - (d.shaft[0] * s) - capH;
    return {
      height, baseHeight: +baseH.toFixed(3), capitalHeight: +capH.toFixed(3), shaftHeight: +shaftH.toFixed(3),
      shaftStretch: +(shaftH / shaftNatural).toFixed(3), shaftEndZonesRigid: SHAFT_END_ZONES, shaftDiameter: +(2 * d.shaftRadius * s).toFixed(3),
      baseWidth: +(2 * d.baseHalf * s).toFixed(3), capitalWidth: +(2 * d.capitalHalf * s).toFixed(3),
    };
  }

  /** Hình học cho một chiều cao tổng (mét, đáy chân cột → đỉnh abacus). Cache theo chiều cao. */
  geometry(height) {
    const key = height.toFixed(3);
    if (this.cache.has(key)) return this.cache.get(key);
    const s = this.scale, d = this.dims, m = this.metrics(height);
    if (m.shaftHeight <= 0) throw new Error(`Cột quá thấp (${height} m) cho scale ${s}`);
    const k = m.shaftStretch;
    // Chân + đầu cột: scale đồng nhất; đầu cột đặt sao cho đáy đầu cột trùng đỉnh thân cột (giữ đúng khe nối gốc).
    const base = this.parts.base.clone().scale(s, s, s);
    const cap = this.parts.capital.clone();
    cap.translate(0, -d.capital[0], 0).scale(s, s, s).translate(0, height - m.capitalHeight, 0);
    const ornament = mergeGeometries([base, cap].map((g) => this.#strip(g, ['position', 'normal', 'uv'])));
    base.dispose(); cap.dispose();
    // Thân cột PROCEDURAL (02/12 đợt 2): thân GLB nguồn có vòng cổ (astragal) méo, lồi lõm và loe RỘNG HƠN đáy đầu cột
    // (0.48 m so với 0.45 m) -> nhìn gần thấy chỗ tiếp giáp thân–đầu cột bị biến dạng. Thay bằng thân tiện tròn sạch:
    // đáy khớp đúng đỉnh chân cột, entasis thu nhẹ, 24 rãnh khía (flute), cổ cột + astragal tròn, loe cavetto khớp ĐÚNG
    // bán kính đáy đầu cột. Chân/đầu cột GLB giữ nguyên (scale đồng nhất).
    let shaft = shaftLathe({
      y0: d.shaft[0] * s, y1: height - m.capitalHeight, rBottom: d.baseTopR * s, rCap: d.capitalBottomR * s,
      segments: this.tier === 'high' ? 240 : 120,
    });
    const profile = shaft.userData.profile;
    shaft = shaft.toNonIndexed();
    const pos = shaft.attributes.position, uv = new Float32Array(pos.count * 2);
    const R = d.shaftRadius * s, C = 2 * Math.PI * R;
    for (let t = 0; t < pos.count; t += 3) {
      const us = [0, 1, 2].map((j) => (Math.atan2(pos.getZ(t + j), pos.getX(t + j)) / (2 * Math.PI) + 0.5) * C);
      const umax = Math.max(...us);
      for (let j = 0; j < 3; j++) {
        const u = umax - us[j] > C / 2 ? us[j] + C : us[j]; // tam giác vắt qua đường nối 0/2π
        uv[(t + j) * 2] = u / SHAFT_TILE_METERS;
        uv[(t + j) * 2 + 1] = pos.getY(t + j) / SHAFT_TILE_METERS;
      }
    }
    shaft.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    for (const g of [ornament, shaft]) { g.computeBoundingBox(); g.computeBoundingSphere(); }
    const out = { ornament, shaft, metrics: { ...m, shaftKind: 'procedural-lathe', shaftProfile: profile }, triangles: Math.round((ornament.index ? ornament.index.count : ornament.attributes.position.count) / 3 + shaft.attributes.position.count / 3) };
    this.cache.set(key, out);
    return out;
  }

  #strip(g, keep) {
    for (const name of Object.keys(g.attributes)) if (!keep.includes(name)) g.deleteAttribute(name);
    if (!g.index) return g;
    return g;
  }

  /**
   * Tạo nhóm cột tại các ma trận đặt (mỗi cột 2 mesh dùng chung geometry/material -> frustum culling từng cột).
   * @param {number} height chiều cao tổng (m)
   * @param {THREE.Matrix4[]} placements
   */
  create(height, placements, { castShadow = false, receiveShadow = true, name = 'columns' } = {}) {
    const geo = this.geometry(height);
    const group = new THREE.Group();
    group.name = name;
    placements.forEach((M, i) => {
      for (const [part, mat] of [['ornament', this.materials.ornament], ['shaft', this.materials.shaft]]) {
        const mesh = new THREE.Mesh(geo[part], mat);
        mesh.name = `${name}-${i}-${part}`;
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(M);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        group.add(mesh);
      }
    });
    group.updateMatrixWorld(true);
    group.userData.column = { ...geo.metrics, trianglesPerColumn: geo.triangles, count: placements.length };
    return group;
  }

  info() {
    return { tier: this.tier, scale: this.scale, source: this.source, dims: this.dims, cachedHeights: [...this.cache.keys()] };
  }

  dispose() {
    for (const g of this.cache.values()) { g.ornament.dispose(); g.shaft.dispose(); }
    this.cache.clear();
    if (this.parts) for (const g of Object.values(this.parts)) g.dispose();
    if (this.materials) { this.materials.ornament.dispose(); this.materials.shaft.dispose(); }
    this.parts = null; this.loading = null;
  }
}

const factories = new Map();
/** Một factory cho mỗi tier (dùng chung giữa sảnh và các phòng). */
export function columnFactory(tier = 'low') {
  if (!factories.has(tier)) factories.set(tier, new ColumnFactory({ tier }));
  return factories.get(tier);
}
export function disposeColumnFactories() { for (const f of factories.values()) f.dispose(); factories.clear(); }

/** Hồ sơ bán kính thân cột theo cao độ (đơn vị gốc, 0..1 dọc thân) — kiểm tra phình/thu (entasis). */
export function shaftProfile(f, bins = 20) {
  const p = f.parts.shaft.attributes.position, [y0, y1] = f.dims.shaft, out = Array.from({ length: bins }, () => 0);
  const rings = new Map();
  for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y0).toFixed(4); rings.set(k, Math.max(rings.get(k) || 0, Math.hypot(p.getX(i), p.getZ(i)) / f.dims.shaftRadius)); }
  f._rings = [...rings].sort((a, b) => a[0] - b[0]).map(([y, r]) => [+y, +r.toFixed(3)]);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(bins - 1, Math.floor(((p.getY(i) - y0) / (y1 - y0)) * bins));
    out[t] = Math.max(out[t], Math.hypot(p.getX(i), p.getZ(i)));
  }
  return out.map((r) => +(r / f.dims.shaftRadius).toFixed(3));
}
/** Chiều cao vòng astragal (phần loe > 95 % bán kính thân, gần đỉnh) đo trên hình học ĐÃ DỰNG — kiểm tra lỗi phình. */
export function astragalSpan(f, height) {
  const g = f.cache.get(height.toFixed(3)); if (!g) return null;
  const p = g.shaft.attributes.position, R = f.dims.shaftRadius * f.scale, mid = height * 0.5;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > mid && Math.hypot(p.getX(i), p.getZ(i)) > 0.95 * R) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
  return Number.isFinite(lo) ? +(hi - lo).toFixed(3) : 0;
}
if (typeof window !== 'undefined') window.rotundaColumnMaterials = (tier = 'low') => { const m = factories.get(tier)?.materials; return m && /porcelain/.test(m.ornament.name) && /porcelain/.test(m.shaft.name) && !m.ornament.map && !m.shaft.map ? 'porcelain' : null; };
if (typeof window !== 'undefined') window.rotundaColumns = (tier = 'low') => { const f = factories.get(tier); if (!f?.parts) return null; shaftProfile(f); return { ...f.info(), profile: shaftProfile(f), astragal: [...f.cache.keys()].map((h) => ({ height: +h, stretch: f.metrics(+h).shaftStretch, astragalSpan: astragalSpan(f, +h), natural: +(0.0176 * f.scale).toFixed(3) })) }; };
