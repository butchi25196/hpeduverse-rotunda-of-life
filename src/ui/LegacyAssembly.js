// Legacy of Life — phục dựng T. rex (Phase 2 · WP-D, Master Directive mục 11).
// 12 thẻ ảnh mảnh xương hội tụ 6–8 giây, phát SFX lắp ráp, rồi chuyển sang bộ xương hoàn chỉnh assets/exhibits/07/trex-skeleton.glb.
// Trạng thái "đã phục dựng" chỉ được lưu SAU KHI GLB tải thành công; lỗi tải -> giữ nguyên 12 mảnh, không lưu, có nút thử lại.
import { assets } from '../core/AssetManager.js';
import { TREX_PARTS, TREX_SKELETON } from '../data/rewards.js';

export const LEGACY_KEY = 'rotunda-legacy-v1';
export const ASSEMBLY_MS = 7000;

export function legacyState() {
  try { const s = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null'); return s && typeof s === 'object' ? s : { reconstructed: false }; }
  catch { return { reconstructed: false }; }
}
function saveLegacy(s) { try { localStorage.setItem(LEGACY_KEY, JSON.stringify(s)); } catch { /* bộ nhớ trình duyệt bị chặn: vẫn hiển thị trong phiên */ } }

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sfx = (id) => dispatchEvent(new CustomEvent('rotunda:sfx', { detail: { id } }));
const duck = (on) => dispatchEvent(new CustomEvent('rotunda:duck', { detail: { on, by: 'legacy' } })); // giảm BGM trong lúc phục dựng
let running = false;
/** Trạng thái "assembling" của luồng Collecting → Ready → Assembling → Complete (src/data/rewards.js legacyPhase). */
export const isAssembling = () => running;

/**
 * Chạy hiệu ứng hội tụ và tải GLB. `saved` là đối tượng tiến độ (khoá 0..11). Trả về Promise<boolean> (true = đã phục dựng).
 * @param {{saved:Record<number,boolean>, tier?:'low'|'high', onDone?:()=>void, loader?:()=>Promise<any>}} o
 */
export function runAssembly({ saved, tier = 'low', onDone = () => {}, loader } = {}) {
  const have = TREX_PARTS.filter((p) => saved[p.room]).length;
  if (have < 12 || running) return Promise.resolve(false); // nút chỉ bật khi đủ 12/12; không chạy chồng hai lần
  running = true; duck(true);
  const prevFocus = document.activeElement;
  const ov = document.createElement('div');
  ov.className = 'hp-assembly'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'hpAsmTitle');
  ov.innerHTML = `<div class="hp-assembly-stage" aria-hidden="true">${TREX_PARTS.map((p, i) => `<figure class="hp-asm-card" style="--i:${i};--a:${(i * 30) - 90}deg"><img src="${p.img}" alt=""><figcaption>${String(p.n).padStart(2, '0')} · ${p.label}</figcaption></figure>`).join('')}<div class="hp-asm-core"></div></div>
    <div class="hp-assembly-ui"><h2 id="hpAsmTitle">Phục dựng bộ xương T. rex</h2><p class="hp-asm-status" role="status" aria-live="polite">Đang ghép 12 mảnh xương…</p>
    <div class="hp-asm-actions"><button type="button" data-skip>Bỏ qua hiệu ứng</button></div>
    <p class="hp-asm-note">Ảnh mảnh xương là hình minh họa; bộ xương 3D là mô hình phục dựng, không phải mẫu vật thật.</p></div>`;
  document.body.append(ov);
  const status = ov.querySelector('.hp-asm-status'), actions = ov.querySelector('.hp-asm-actions');
  ov.querySelector('[data-skip]').focus();
  const dur = reduced() ? 600 : ASSEMBLY_MS;
  ov.style.setProperty('--asm-ms', `${dur}ms`);
  requestAnimationFrame(() => ov.classList.add('is-run'));
  sfx('trex-assembly');
  let skip; const waited = new Promise((r) => { const t = setTimeout(r, dur); skip = () => { clearTimeout(t); ov.classList.add('is-skip'); r(); }; });
  ov.querySelector('[data-skip]').onclick = () => skip();
  const close = () => { if (!ov.isConnected) return; ov.remove(); removeEventListener('keydown', onKey, true); running = false; duck(false); prevFocus?.focus?.(); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } else if (e.key === 'Tab') { const f = [...ov.querySelectorAll('button')]; if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } };
  addEventListener('keydown', onKey, true);
  const attempt = () => (loader ? loader() : assets.gltf(TREX_SKELETON, { tier }));
  return new Promise((resolve) => {
    let first = true;
    const go = () => {
      status.textContent = 'Đang ghép 12 mảnh xương và tải bộ xương hoàn chỉnh…';
      if (!first) actions.innerHTML = ''; // lần đầu giữ nút "Bỏ qua hiệu ứng" trong suốt hiệu ứng
      first = false;
      Promise.allSettled([attempt(), waited]).then(([res]) => {
        if (res.status === 'fulfilled') {
          saveLegacy({ reconstructed: true, at: new Date().toISOString(), model: TREX_SKELETON });
          ov.classList.add('is-done');
          status.textContent = 'Đã phục dựng bộ xương T. rex. Bạn có thể xoay, phóng to và quan sát mô hình.';
          actions.innerHTML = '<button type="button" class="primary" data-view>Quan sát bộ xương</button><button type="button" data-close>Đóng</button>';
          actions.querySelector('[data-view]').onclick = () => { close(); import('./ModelViewer.js').then((m) => m.openModelViewer({ title: 'Tyrannosaurus rex · bộ xương phục dựng', modes: [{ key: 'skeleton', label: 'Bộ xương', path: TREX_SKELETON, kind: 'Mô hình bộ xương phục dựng' }], returnTo: onDone })); };
          actions.querySelector('[data-close]').onclick = () => { close(); onDone(); };
          actions.querySelector('[data-view]').focus();
          sfx('achievement'); resolve(true);
        } else {
          ov.classList.add('is-fail');
          status.textContent = `Chưa tải được bộ xương (${res.reason?.message || 'lỗi không rõ'}). 12 mảnh của bạn vẫn được giữ nguyên.`;
          actions.innerHTML = '<button type="button" class="primary" data-retry>Thử lại</button><button type="button" data-close>Đóng</button>';
          actions.querySelector('[data-retry]').onclick = () => { ov.classList.remove('is-fail'); go(); };
          actions.querySelector('[data-close]').onclick = () => { close(); resolve(false); };
          actions.querySelector('[data-retry]').focus();
        }
      });
    };
    go();
  });
}
