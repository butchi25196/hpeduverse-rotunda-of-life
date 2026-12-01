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
import { material } from '../materials/MaterialLibrary.js';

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
const SHAFT_END_ZONES = [0.03, 0.075];

/** Thuộc tính glTF lượng tử hoá (Int16/Int8 normalized) -> Float32 để biến đổi không mất chính xác. */
function toFloat(attr) {
  if (!attr || (attr.array instanceof Float32Array && !attr.isInterleavedBufferAttribute)) return attr;
  const n = attr.count, k = attr.itemSize, out = new Float32Array(n * k);
  const get = [attr.getX, attr.getY, attr.getZ, attr.getW].map((f) => f.bind(attr)); // getX… tự giải chuẩn hoá (normalized)
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = get[j](i);
  return new THREE.BufferAttribute(out, k);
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
    // Chân + đầu cột: giữ basecolor/normal/MR của GLB (chi tiết nổi), tint ngà ấm cho khớp đá sảnh; roughness đá mài (≈0.5).
    const ornament = tripo.clone();
    ornament.name = 'column:ornament';
    ornament.color.set(0xf4e5cc);
    ornament.roughness = 3.2; // nhân với kênh G của MR map (~0.16) -> ≈ 0.5
    ornament.metalness = 0;
    ornament.envMapIntensity = 0.6;
    // Thân cột: đá ngà lặp liền mạch (TX-06) trên UV trụ theo mét -> không kéo giãn khi đổi chiều cao.
    const shaft = material('column-stone').clone();
    shaft.name = 'column:shaft';
    shaft.roughness = 0.42; // phản xạ nhẹ làm nổi rãnh khía
    shaft.envMapIntensity = 0.6;
    const base = material('column-stone');
    const sync = () => { if (base.map && shaft.map !== base.map) { shaft.map = base.map; shaft.color.set(0xd6d9e2) /* khớp tông basecolor xám × tint ngà của chân/đầu cột */; shaft.needsUpdate = true; } };
    sync();
    if (!base.map) assets.texture('TX-06').then(() => queueMicrotask(sync)).catch(() => {});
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
    // Thân cột: hàn theo vị trí, kéo Y quanh đáy thân, tính lại pháp tuyến, sinh UV trụ theo mét.
    let shaft = this.#strip(this.parts.shaft.clone(), ['position']);
    shaft = mergeVertices(shaft, 1e-6);
    // Kéo TỪNG ĐOẠN (Final Delta, sửa lỗi phình gần đỉnh): vành chân thân (apophyge) và vòng astragal/cổ cột ở đỉnh
    // giữ nguyên tỉ lệ; chỉ đoạn thân trơn ở giữa được kéo dài. Trước đây kéo đều ×k làm vòng astragal (~0.2 m) phình thành ~0.5 m.
    const y0 = d.shaft[0], L = d.shaft[1] - d.shaft[0];
    const zb = SHAFT_END_ZONES[0] * L, zt = SHAFT_END_ZONES[1] * L, mid = L - zb - zt;
    const kMid = (L * k - zb - zt) / mid; // đoạn giữa hấp thụ toàn bộ phần kéo dài
    const remap = (t) => (t <= zb ? t : t >= L - zt ? t + (L * k - L) : zb + (t - zb) * kMid);
    const p = shaft.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * s, (y0 + remap(p.getY(i) - y0)) * s, p.getZ(i) * s);
    shaft.computeVertexNormals();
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
    const out = { ornament, shaft, metrics: m, triangles: Math.round((ornament.index ? ornament.index.count : ornament.attributes.position.count) / 3 + shaft.attributes.position.count / 3) };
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
if (typeof window !== 'undefined') window.rotundaColumns = (tier = 'low') => { const f = factories.get(tier); if (!f?.parts) return null; shaftProfile(f); return { ...f.info(), profile: shaftProfile(f), astragal: [...f.cache.keys()].map((h) => ({ height: +h, stretch: f.metrics(+h).shaftStretch, astragalSpan: astragalSpan(f, +h), natural: +(0.0176 * f.scale).toFixed(3) })) }; };
