// AssetManager dùng chung: nạp tài nguyên theo config/assets-manifest.json qua HTTP (đường dẫn tương đối),
// cache Promise theo URL (mỗi GLB/texture chỉ tải và giải mã một lần), trạng thái từng mục, fallback an toàn.
// Không nhúng Base64, không ghi file; bản dẫn xuất (assets-derived/<tier>/...) chỉ là lựa chọn ưu tiên khi tồn tại.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const MANIFEST_URL = 'config/assets-manifest.json';

/**
 * 08/12 (Nghia: "megalodon bị quá tối màu"): sửa vật liệu lỗi xuất tệp ngay khi nạp, không đụng tệp GLB gốc.
 * megalodon.glb ghi metallic = 1, roughness = 1 và không có bản đồ kim loại -> three.js coi da cá mập là KIM LOẠI thô:
 * không còn ánh sáng khuếch tán, chỉ phản xạ môi trường mờ nên gần như đen. Trả về da sinh vật (phi kim, hơi ướt bóng),
 * lọc texture sắc hơn khi nhìn xiên, nâng nhẹ vùng lưng sẫm để không bị "đen đặc" dưới đèn phòng biển.
 */
const MATERIAL_FIX = {
  'assets/exhibits/08/megalodon.glb': (m) => {
    m.metalness = 0; m.roughness = 0.46; m.envMapIntensity = 0.9;
    if (m.map) { m.map.anisotropy = 8; m.emissiveMap = m.map; m.emissive = new THREE.Color(0x2a2e33); m.emissiveIntensity = 1; }
    m.needsUpdate = true;
  },
};
const DERIVED_REPORT_URL = 'assets-derived/derive-report.json';

export class AssetManager {
  constructor() {
    this.renderer = null;
    this.byId = new Map();
    this.byPath = new Map();
    this.derived = new Set(); // "low:assets/..." có bản dẫn xuất
    this.status = new Map(); // key -> {state, url, detail}
    this.cache = new Map(); // url -> Promise
    this.listeners = new Set();
    this.ready = this.#init();
    const draco = new DRACOLoader().setDecoderPath('./vendor/draco/');
    this.gltfLoader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder); // EXT_meshopt_compression (cột modular)
    this.textureLoader = new THREE.TextureLoader();
    this.rgbeLoader = new RGBELoader();
  }

  async #init() {
    try {
      const m = await this.#json(MANIFEST_URL);
      for (const a of m.assets) { this.byId.set(a.id, a); this.byPath.set(a.path, a); }
    } catch (e) { console.warn('[AssetManager] Không đọc được manifest:', e.message); }
    try {
      const d = await this.#json(DERIVED_REPORT_URL);
      for (const k of Object.keys(d.assets || {})) this.derived.add(k);
    } catch { /* không có bản dẫn xuất: dùng nguồn */ }
  }

  async #json(url) {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok || (r.headers.get('content-type') || '').includes('text/html')) throw new Error(`HTTP ${r.status} ${url}`);
    return r.json();
  }

  setRenderer(renderer) { this.renderer = renderer; }
  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  #set(key, state, url, detail = '') {
    this.status.set(key, { state, url, detail });
    for (const fn of this.listeners) { try { fn(key, state, detail); } catch { /* bỏ qua */ } }
  }

  /** Đường dẫn theo manifest (id hoặc path). Không đoán theo basename. */
  resolve(idOrPath) {
    const e = this.byId.get(idOrPath) || this.byPath.get(idOrPath);
    if (e) return e.path;
    if (/^assets\//.test(idOrPath)) return idOrPath; // tài nguyên trên đĩa ngoài manifest (vd. assets/hdri) — vẫn kiểm tra HTTP
    return null;
  }

  /** URL ưu tiên bản dẫn xuất theo tier nếu có, ngược lại nguồn gốc. */
  variantUrl(path, tier) {
    if (tier && this.derived.has(`${tier}:${path}`)) return path.replace(/^assets\//, `assets-derived/${tier}/`);
    return path;
  }

  #once(url, factory) {
    if (!this.cache.has(url)) {
      const p = factory().catch((e) => { this.cache.delete(url); throw e; });
      this.cache.set(url, p);
    }
    return this.cache.get(url);
  }

  /** Nạp GLB. Trả về gltf (dùng chung, KHÔNG sửa trực tiếp — clone hoặc instance). */
  async gltf(idOrPath, { tier = null } = {}) {
    await this.ready;
    const path = this.resolve(idOrPath);
    const key = idOrPath;
    if (!path) { this.#set(key, 'missing', null, 'Không có trong manifest'); throw new Error(`Không có trong manifest: ${idOrPath}`); }
    const tryLoad = (url) => this.#once(url, async () => {
      this.#set(key, 'loading', url);
      const g = await this.gltfLoader.loadAsync(url);
      const box = new THREE.Box3().setFromObject(g.scene);
      if (box.isEmpty() || ![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)) throw new Error('Bounds không hữu hạn');
      let tris = 0;
      g.scene.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      g.userData.triangles = Math.round(tris);
      g.userData.url = url;
      const fix = MATERIAL_FIX[path];
      if (fix) { const done = new Set(); g.scene.traverse((o) => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !done.has(m)) { done.add(m); fix(m); } }); g.userData.materialFix = true; }
      this.#set(key, 'loaded', url, `${Math.round(tris).toLocaleString('vi-VN')} △`);
      return g;
    });
    const url = this.variantUrl(path, tier);
    try { return await tryLoad(url); }
    catch (e) {
      if (url !== path) { console.warn(`[AssetManager] Bản dẫn xuất lỗi (${url}), thử nguồn gốc`, e.message); return tryLoad(path).catch((e2) => this.#fail(key, path, e2)); }
      return this.#fail(key, path, e);
    }
  }

  /**
   * Giải phóng một GLB đã nạp (geometry/material/texture trên GPU + bản trong cache) khi cảnh hiện hành không dùng nữa.
   * Chỉ gọi cho tài nguyên theo từng phòng (hiện vật); kiến trúc dùng chung không giải phóng.
   */
  async release(url) {
    const p = this.cache.get(url);
    if (!p) return false;
    this.cache.delete(url);
    try {
      const g = await p;
      const seen = new Set();
      g.scene?.traverse((o) => {
        if (!o.isMesh) return;
        seen.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m) continue;
          seen.add(m);
          for (const k in m) if (m[k]?.isTexture) seen.add(m[k]);
        }
      });
      for (const x of seen) x.dispose?.();
      return true;
    } catch { return false; }
  }

  #fail(key, url, e) {
    this.#set(key, 'failed', url, e.message);
    console.warn(`[AssetManager] Không nạp được ${key} (${url}):`, e.message);
    throw e;
  }

  /** Texture dùng chung. color=true -> sRGB; còn lại NoColorSpace. Thuộc tính lặp do MaterialLibrary đặt trên bản clone. */
  async texture(idOrPath, { color = true } = {}) {
    await this.ready;
    const path = this.resolve(idOrPath) || idOrPath;
    return this.#once(`tex:${path}:${color}`, async () => {
      this.#set(idOrPath, 'loading', path);
      const t = await this.textureLoader.loadAsync(path).catch((e) => this.#fail(idOrPath, path, new Error(e?.message || 'Không đọc được ảnh')));
      t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = Math.min(4, this.renderer?.capabilities.getMaxAnisotropy() || 1);
      this.#set(idOrPath, 'loaded', path, `${t.image?.width}×${t.image?.height}`);
      return t;
    });
  }

  /** HDRI -> PMREM env map (không dùng làm background). */
  async environment(idOrPath) {
    await this.ready;
    const path = this.resolve(idOrPath) || idOrPath;
    return this.#once(`env:${path}`, async () => {
      if (!this.renderer) throw new Error('Chưa có renderer');
      this.#set(idOrPath, 'loading', path);
      const hdr = await this.rgbeLoader.loadAsync(path).catch((e) => this.#fail(idOrPath, path, new Error(e?.message || 'HDR lỗi')));
      const pm = new THREE.PMREMGenerator(this.renderer);
      const env = pm.fromEquirectangular(hdr).texture;
      hdr.dispose(); pm.dispose();
      this.#set(idOrPath, 'loaded', path);
      return env;
    });
  }

  report() {
    return [...this.status.entries()].map(([key, s]) => ({ key, ...s }));
  }
}

export const assets = new AssetManager();
if (typeof window !== 'undefined') window.rotundaAssets = () => assets.report();
