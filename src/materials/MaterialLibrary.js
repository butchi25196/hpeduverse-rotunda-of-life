// Thư viện vật liệu PBR dùng chung cho kiến trúc procedural.
// Thực tế đĩa hiện chỉ có basecolor.webp cho mỗi bộ texture (không có normal/roughness/ao/metallic),
// nên roughness/metalness dùng thông số hằng hợp lý; KHÔNG dùng ảnh albedo làm normal map.
import * as THREE from 'three';
import { assets } from '../core/AssetManager.js';

// tileMeters: kích thước thực (m) mà 1 lần lặp texture phủ. color: hệ số nhân (tint) giữ texture trung tính.
export const MATERIAL_SPECS = {
  'floor-ivory': { tex: 'TX-01', tileMeters: 2.4, roughness: 0.38, metalness: 0 },
  'floor-burgundy': { tex: 'TX-02', tileMeters: 1.6, roughness: 0.34, metalness: 0 },
  'floor-limestone': { tex: 'TX-05', tileMeters: 2.4, roughness: 0.42, metalness: 0 },
  medallion: { tex: 'TX-04', tileMeters: null, roughness: 0.36, metalness: 0 },
  'wall-stone': { tex: 'TX-05', tileMeters: 3.2, roughness: 0.78, metalness: 0, color: 0xe2e5ef }, // tint hơi lạnh: texture gốc ngả vàng (B/R ≈ 0.8)
  'column-stone': { tex: 'TX-06', tileMeters: 2.0, roughness: 0.6, metalness: 0, color: 0xefeff2 },
  'marble-black': { tex: 'TX-03', tileMeters: 1.6, roughness: 0.22, metalness: 0 },
  pedestal: { tex: 'TX-12', tileMeters: 1.6, roughness: 0.55, metalness: 0 },
  bronze: { tex: 'TX-10', tileMeters: 1.0, roughness: 0.38, metalness: 0.85 },
  walnut: { tex: 'TX-09', tileMeters: 1.2, roughness: 0.48, metalness: 0 },
  plaster: { tex: 'TX-07', tileMeters: 4.0, roughness: 0.86, metalness: 0, color: 0xe9e7e4 },
  vestibule: { tex: 'TX-05', tileMeters: 3.2, roughness: 0.9, metalness: 0, color: 0x6f675c },
};

const FALLBACK_COLORS = {
  'floor-ivory': 0xe3d6bd, 'floor-burgundy': 0x5a1a1c, 'floor-limestone': 0xd9cbb0, medallion: 0xd8c8aa,
  'wall-stone': 0xdccfb4, 'column-stone': 0xe6dac2, 'marble-black': 0x1d1d1f, pedestal: 0xb9b3a6,
  bronze: 0x8a6431, walnut: 0x4a2a1a, plaster: 0xe6dcc8, vestibule: 0x5d564c,
};

const cache = new Map();

/** Vật liệu dùng chung theo tên. Tạo ngay với màu fallback, gắn texture khi tải xong (lỗi texture vẫn hiển thị). */
export function material(name) {
  if (cache.has(name)) return cache.get(name);
  const spec = MATERIAL_SPECS[name];
  if (!spec) throw new Error(`Không có vật liệu ${name}`);
  const m = new THREE.MeshStandardMaterial({
    color: FALLBACK_COLORS[name] ?? 0xcccccc,
    roughness: spec.roughness,
    metalness: spec.metalness,
    envMapIntensity: 0.55,
  });
  m.name = `hall:${name}`;
  cache.set(name, m);
  assets.texture(spec.tex, { color: true }).then((shared) => {
    const t = shared.clone(); // dùng chung Source (một lần upload GPU), lặp riêng theo vật liệu
    t.wrapS = t.wrapT = spec.tileMeters ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.userData.tileMeters = spec.tileMeters;
    t.needsUpdate = true;
    m.map = t;
    m.color.set(spec.color ?? 0xffffff);
    m.needsUpdate = true;
  }).catch(() => { m.userData.missingTexture = spec.tex; });
  return m;
}

/**
 * Vật liệu có tỷ lệ lặp riêng cho một bề mặt có UV tính theo mét hoặc theo kích thước (uMeters × vMeters).
 * Trả về bản clone dùng chung theo khoá (tên + kích thước).
 */
export function scaledMaterial(name, uMeters, vMeters = uMeters) {
  const key = `${name}@${uMeters.toFixed(2)}x${vMeters.toFixed(2)}`;
  if (cache.has(key)) return cache.get(key);
  const base = material(name);
  const m = base.clone();
  m.name = `hall:${key}`;
  cache.set(key, m);
  const apply = () => {
    if (!base.map) return false;
    const t = base.map.clone();
    const tile = MATERIAL_SPECS[name].tileMeters || 1;
    t.repeat.set(uMeters / tile, vMeters / tile);
    t.needsUpdate = true;
    m.map = t; m.color.copy(base.color); m.needsUpdate = true;
    return true;
  };
  if (!apply()) assets.texture(MATERIAL_SPECS[name].tex).then(() => queueMicrotask(apply)).catch(() => {});
  return m;
}

export function disposeMaterials() {
  for (const m of cache.values()) { m.map?.dispose(); m.dispose(); }
  cache.clear();
}
