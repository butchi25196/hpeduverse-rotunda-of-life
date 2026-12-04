// Màn hình tải DÙNG CHUNG (phong cách sổ khảo cổ, Brand HPEduVerse V1.3).
// Dùng khi: vào bảo tàng, sảnh -> phòng, phòng -> sảnh, My Museum, studio sinh vật.
// Nguyên tắc: chỉ hiển thị trạng thái THẬT (từng bước + sự kiện AssetManager), không phần trăm giả;
// khoá điều khiển trong lúc chuyển cảnh; lỗi tài nguyên không chặn; quá thời gian -> nút tiếp tục, không treo vô hạn.
// AssetManager (kéo theo three.js) được import ĐỘNG để menu sách không phải tải three ngay từ đầu.
const assetsModule = () => import('../core/AssetManager.js').then((m) => m.assets).catch(() => null);

const LOGO = 'brand/01_Logo_PNG_Trong_Suot/HPEduVerse_Horizontal_Navy_Transparent.png';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let el = null;
let active = null;

function ensure() {
  if (el) return el;
  el = document.createElement('div');
  el.className = 'loading-screen';
  el.id = 'loadingScreen';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'loadingTitle');
  el.hidden = true;
  el.innerHTML = `<div class="loading-book">
    <section class="loading-page">
      <img class="loading-brand" src="${LOGO}" alt="HPEduVerse">
      <div class="loading-kicker" data-k="kicker"></div>
      <h1 class="loading-title" id="loadingTitle" data-k="title"></h1>
      <p class="loading-sub" data-k="sub"></p>
      <figure class="loading-plate"><div data-k="image"></div><figcaption data-k="caption"></figcaption></figure>
    </section>
    <section class="loading-page">
      <div class="loading-kicker">Nhật ký nạp tài nguyên</div>
      <p class="loading-status" data-k="status" aria-live="polite"></p>
      <ul class="loading-steps" data-k="steps"></ul>
      <div class="loading-count" data-k="count"></div>
      <div class="loading-bar" aria-hidden="true"><i data-k="bar"></i></div>
      <div class="loading-feed" data-k="feed"></div>
      <p class="loading-note" data-k="note" hidden></p>
      <div class="loading-actions" data-k="actions" hidden><button type="button" data-k="continue">Tiếp tục tham quan →</button></div>
    </section>
  </div>`;
  document.body.append(el);
  return el;
}
const q = (k) => el.querySelector(`[data-k="${k}"]`);

/**
 * Chạy một lần chuyển cảnh có màn hình tải.
 * @param {object} o
 * @param {string} o.kicker  nhãn nhỏ (vd. "GALLERY 06")
 * @param {string} o.title   tên không gian
 * @param {string} [o.subtitle]
 * @param {string} [o.image] ảnh minh hoạ (đường dẫn tương đối)
 * @param {string} [o.imageId] id manifest của ảnh minh hoạ (vd. MU-06), ưu tiên hơn image
 * @param {string} [o.caption]
 * @param {Array<{label:string, run:() => (Promise|any), optional?:boolean}>} o.steps chạy tuần tự
 * @param {() => void} [o.lock]   khoá điều khiển (gọi trước bước đầu)
 * @param {() => void} [o.unlock] mở khoá (luôn được gọi đúng một lần)
 * @param {number} [o.timeoutMs=45000]
 * @returns {Promise<{ok:boolean, failed:string[], timedOut:boolean, ms:number}>}
 */
export async function runLoading(o) {
  ensure();
  if (active) active.cancel();
  const t0 = performance.now();
  const state = { failed: [], timedOut: false, done: false };
  let resolveSkip; const skip = new Promise((r) => { resolveSkip = r; });
  active = { cancel: () => resolveSkip('cancel') };
  q('kicker').textContent = o.kicker || 'HPEDUVERSE · THE ROTUNDA OF LIFE';
  q('title').textContent = o.title || '';
  q('sub').textContent = o.subtitle || '';
  q('caption').textContent = o.caption || '';
  q('image').style.backgroundImage = o.image ? `url("${o.image}")` : 'url("assets/ui/fossil-engraving.webp")';
  q('note').hidden = true; q('actions').hidden = true; q('feed').textContent = '';
  const steps = o.steps || [];
  q('steps').innerHTML = steps.map((s, i) => `<li data-i="${i}"><i></i><span>${esc(s.label)}</span><small>chờ</small></li>`).join('');
  const row = (i) => q('steps').querySelector(`li[data-i="${i}"]`);
  const count = () => {
    const n = steps.filter((_, i) => /ok|fail/.test(row(i)?.className || '')).length;
    q('count').textContent = `${n}/${steps.length} bước hoàn tất`;
    q('bar').style.width = `${steps.length ? (100 * n) / steps.length : 100}%`; // tỉ lệ BƯỚC đã xong (thật), không nội suy giả
  };
  count();
  q('status').textContent = 'Đang chuẩn bị không gian…';
  el.hidden = false;
  el.classList.add('open'); // mở tức thì (CSS: không transition khi mở) -> che cảnh cũ ngay
  try { o.lock?.(); } catch { /* bỏ qua */ } // khoá điều khiển NGAY khi lớp phủ hiện
  const assets = await assetsModule();
  if (assets && o.imageId) { await assets.ready; const pth = assets.resolve(o.imageId); if (pth) q('image').style.backgroundImage = `url("${pth}")`; }

  const off = !assets ? () => {} : assets.onChange((key, st, detail) => {
    if (state.done) return;
    const s = assets.status.get(key);
    const label = { loading: 'đang nạp', loaded: 'đã nạp', failed: 'lỗi', missing: 'thiếu' }[st] || st;
    q('feed').textContent = `${label} · ${s?.url || key}${detail ? ' · ' + detail : ''}`;
  });
  const timeoutMs = o.timeoutMs ?? 45000;
  const timer = setTimeout(() => {
    if (state.done) return;
    state.timedOut = true;
    q('note').hidden = false;
    q('note').textContent = 'Một số tài nguyên phản hồi chậm. Bạn có thể tiếp tục: phần còn thiếu sẽ hiện chỗ giữ chỗ (placeholder) và tự nạp tiếp ở nền.';
    q('actions').hidden = false;
    q('continue').focus();
  }, timeoutMs);
  q('continue').onclick = () => resolveSkip('continue');
  // Nhường 2 khung hình để lớp phủ thực sự được vẽ trước các bước nặng.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const runAll = (async () => {
    for (let i = 0; i < steps.length; i++) {
      const r = row(i); r.className = 'run'; r.querySelector('small').textContent = 'đang chạy';
      q('status').textContent = steps[i].label + '…';
      const ts = performance.now();
      try {
        const res = await steps[i].run();
        r.className = 'ok';
        r.querySelector('small').textContent = (res && typeof res === 'string') ? res : `${Math.round(performance.now() - ts)} ms`;
      } catch (e) {
        r.className = 'fail';
        r.querySelector('small').textContent = steps[i].optional ? 'bỏ qua' : 'lỗi';
        state.failed.push(`${steps[i].label}: ${e?.message || e}`);
      }
      count();
    }
  })();
  const how = await Promise.race([runAll.then(() => 'done'), skip]);
  state.done = true;
  clearTimeout(timer); off();
  if (how === 'done' && state.failed.length) {
    // Lỗi không chặn: báo rõ rồi tự vào sau 2.5 s (hoặc bấm tiếp tục).
    q('status').textContent = 'Đã dựng không gian, một số tài nguyên lỗi (dùng placeholder có nhãn).';
    q('note').hidden = false; q('note').textContent = state.failed.join(' · ');
    q('actions').hidden = false;
    await Promise.race([new Promise((r) => setTimeout(r, 2500)), skip]);
  } else if (how === 'done') {
    q('status').textContent = 'Sẵn sàng.';
  }
  if (how !== 'cancel') {
    el.classList.remove('open');
    setTimeout(() => { if (!el.classList.contains('open')) el.hidden = true; }, 300);
    try { o.unlock?.(); } catch { /* bỏ qua */ }
  }
  active = null;
  const result = { ok: !state.failed.length && !state.timedOut, failed: state.failed, timedOut: state.timedOut, ms: Math.round(performance.now() - t0), outcome: how };
  window.__rotundaLastLoading = result;
  return result;
}

export function loadingActive() { return !!active; }
