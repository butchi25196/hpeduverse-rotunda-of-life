// Công tắc ánh sáng toàn bảo tàng (02/12 đợt 2): một trạng thái dùng chung cho sảnh và phòng.
//  • spots: toàn bộ hệ đèn chiếu (đèn rọi ray, đèn hắt mái, đèn sàn quanh bệ, dải hắt cove, chùm sáng nhìn thấy, đèn phòng).
//  • skylight: giếng trời mở (ánh sáng ban ngày qua oculus / laylight) hoặc đóng (nắp che, ánh sáng trời gần như tắt).
// Không phải "manager" mới: chỉ là trạng thái + sự kiện; LightingRig (sảnh) và V5 setLighting (phòng) tự áp dụng.
import * as THREE from 'three';
const KEY = 'rotunda-lights-v1';
const DEFAULT = { spots: true, skylight: true };
const listeners = new Set();
let state = { ...DEFAULT };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') state = { ...DEFAULT, ...s }; } catch { /* bỏ qua */ }

export const lightSwitch = {
  get state() { return { ...state }; },
  set(patch) {
    const next = { ...state, ...patch };
    if (next.spots === state.spots && next.skylight === state.skylight) return state;
    state = { spots: !!next.spots, skylight: !!next.skylight };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bỏ qua */ }
    for (const fn of listeners) { try { fn({ ...state }); } catch (e) { console.warn('[LightSwitch]', e); } }
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('rotunda:lights', { detail: { ...state } }));
    return state;
  },
  toggle(key) { return this.set({ [key]: !state[key] }); },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
if (typeof window !== 'undefined') window.rotundaLights = () => lightSwitch.state;

/** Giếng trời đóng: giảm phản xạ/ánh sáng môi trường (env map) của mọi vật liệu trong `root` — phần lớn ánh sáng nền
 *  của cảnh đến từ env map nên chỉ tắt đèn trời thì khác biệt không rõ. Lưu giá trị gốc trong userData để bật lại chính xác. */
export const SKYLIGHT_CLOSED_ENV = 0.28;
export function scaleEnvironment(root, sw = state) {
  const f = sw.skylight ? 1 : SKYLIGHT_CLOSED_ENV;
  root?.traverse?.((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !('envMapIntensity' in m)) continue;
      if (m.userData.envBase === undefined) m.userData.envBase = m.envMapIntensity;
      m.envMapIntensity = m.userData.envBase * f;
    }
  });
}

/**
 * Kiểm tra toàn bộ nguồn sáng trong cảnh (V2.0 mục 20/23) — chỉ đọc, không đổi gì.
 * Với mỗi đèn có định danh bộ đèn (userData.fixture): còn trong cảnh, nhìn thấy, target nằm trong cảnh, cường độ theo công tắc,
 * độ rọi trên trục tại điểm mục tiêu E = I / d² (candela, decay 2; 0 nếu vượt `distance`). Đèn bật: E ≥ minLux mới tính là chiếu
 * sáng hiệu quả; đèn tắt: cường độ phải bằng 0.
 */
export function auditLights(scene, extra = {}, { minLux = 0.5 } = {}) {
  const out = [], sw = state;
  const inScene = (o) => { for (let q = o; q; q = q.parent) if (q === scene) return true; return false; };
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  scene.updateMatrixWorld(true);
  scene.traverse((l) => {
    if (!l.isLight) return;
    const f = l.userData.fixture || null;
    const row = { id: f?.id || l.name || `${l.type}`, room: f?.room ?? null, kind: f?.kind || (l.isHemisphereLight ? 'nền (hemisphere)' : l.isDirectionalLight ? 'giếng trời / ánh sáng trời' : 'không định danh'), target: f?.target || null, type: l.type, intensity: +l.intensity.toFixed(3), visible: shown(l), inScene: inScene(l) };
    if (l.isSpotLight || l.isPointLight || l.isRectAreaLight) {
      const p = l.getWorldPosition(new THREE.Vector3());
      const t = l.isSpotLight || (l.isRectAreaLight && l.target) ? l.target.getWorldPosition(new THREE.Vector3()) : p.clone().add(new THREE.Vector3(0, -1, 0));
      const d = p.distanceTo(t);
      row.targetInScene = l.isSpotLight || (l.isRectAreaLight && l.target) ? inScene(l.target) : true;
      row.distance = +d.toFixed(2); row.range = l.distance || null; row.angleDeg = l.isSpotLight ? +(l.angle * 180 / Math.PI).toFixed(1) : null; row.penumbra = l.isSpotLight ? l.penumbra : null;
      // Đèn dải (RectAreaLight): intensity là độ chói (nit) -> rọi ≈ L·diện tích/d² theo hướng chiếu.
      row.lux = +(l.isRectAreaLight ? (l.intensity * l.width * l.height) / Math.max(0.01, d * d) : (l.distance && d > l.distance) ? 0 : l.intensity / Math.max(0.01, d * d)).toFixed(2);
      row.castShadow = l.castShadow;
      row.switchable = !!f;
      row.ok = !f ? null : sw.spots ? row.inScene && row.visible && row.targetInScene && row.lux >= minLux : l.intensity === 0;
    }
    out.push(row);
  });
  const fx = out.filter((r) => r.switchable);
  return { switch: { ...sw }, ...extra, total: out.length, fixtures: fx.length, ok: fx.filter((r) => r.ok).length, failing: fx.filter((r) => !r.ok).map((r) => r.id), lights: out };
}
