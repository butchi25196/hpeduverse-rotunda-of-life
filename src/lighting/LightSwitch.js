// Công tắc ánh sáng toàn bảo tàng (02/12 đợt 2): một trạng thái dùng chung cho sảnh và phòng.
//  • spots: toàn bộ hệ đèn chiếu (đèn rọi ray, đèn hắt mái, đèn sàn quanh bệ, dải hắt cove, chùm sáng nhìn thấy, đèn phòng).
//  • skylight: giếng trời mở (ánh sáng ban ngày qua oculus / laylight) hoặc đóng (nắp che, ánh sáng trời gần như tắt).
// Không phải "manager" mới: chỉ là trạng thái + sự kiện; LightingRig (sảnh) và V5 setLighting (phòng) tự áp dụng.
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
