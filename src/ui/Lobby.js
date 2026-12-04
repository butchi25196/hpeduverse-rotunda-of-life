// Sảnh chờ khởi động (Final Delta, mục 3).
// Trạng thái 1 — ĐANG TẢI: logo HPEduVerse + "Đang tải và cập nhật tài nguyên…" + thanh tiến độ theo các bước THẬT
//   (ảnh nhận diện, manifest tài nguyên, phông chữ, bộ dựng Three.js, GLB kiến trúc sảnh). Không có tiến độ giả:
//   mỗi bước chỉ hoàn tất khi Promise/trạng thái tương ứng hoàn tất; bước lỗi được ghi rõ và vẫn cho đi tiếp.
// Trạng thái sách (02/12, sửa lỗi trang trái hiện sớm) — MỘT nguồn trạng thái `phase`:
//   BOOT → LOADING → BOOK_CLOSED → BOOK_OPENING → BOOK_OPEN (ERROR nếu không dựng được sách).
//   • BOOK_CLOSED: bìa da T. rex (assets/ui/book-cover.webp, giữ tỉ lệ, không cắt) ở CHÍNH GIỮA, cỡ = một trang khi mở.
//   • BOOK_OPENING: CENTER-OUT SYMMETRIC — một tiến trình duy nhất p ∈ [0,1] (custom property --p, Web Animations API):
//     bìa lật −180° quanh gáy sang trái, đồng thời khối sách dịch phải w/2 -> sách nở đều từ tâm ra hai bên, tâm đứng yên.
//     Hai trang chỉ là giấy trơn (mặt trong bìa + ruột sách); nội dung sổ tay (#mainMenu) vẫn ẩn và `inert`.
//   • BOOK_OPEN: chỉ khi animation.finished (hoặc bị huỷ -> hoàn tất ngay) -> hiện #mainMenu bên dưới, sách giấy trơn mờ dần
//     -> nội dung HAI trang hiện cùng lúc; tương tác bật sau transitionend.
//   Nguyên nhân lỗi cũ: setTimeout(320 ms) thêm `booted` khi bìa mới lật ~1/4 -> #mainMenu (cả trang trái có nội dung)
//   hiện ra sau bìa đang quét; trang phải bị sách đóng che lâu hơn -> trang trái lộ trước.
import { assets } from '../core/AssetManager.js';

const LOGO = 'brand/01_Logo_PNG_Trong_Suot/HPEduVerse_Horizontal_White_Coral_Transparent.png';
const HALL_CAP_MS = 30000;   // trần chờ GLB sảnh (máy yếu vẫn vào được menu; màn hình tải khi vào sảnh tiếp tục theo dõi)
const CONTINUE_AFTER_MS = 8000;

const COVER = 'assets/ui/book-cover.webp'; // bìa da chạm khắc hộp sọ T. rex (người dùng cung cấp, 1086×1448)
const OPEN_MS = 1500;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const timeout = (p, ms, label) => Promise.race([p, sleep(ms).then(() => { throw new Error(`${label}: quá ${Math.round(ms / 1000)} s`); })]);

function decode(src) {
  const im = new Image(); im.src = src;
  return (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => im);
}

function markup() {
  const el = document.createElement('div');
  el.id = 'lobby'; el.className = 'lobby open'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Đang khởi động The Rotunda of Life');
  el.innerHTML = `
  <div class="lobby-stage" data-state="loading">
    <div class="lobby-loading">
      <img class="lobby-logo" src="${LOGO}" alt="HPEduVerse" width="320" height="80">
      <div class="lobby-kicker">THE ROTUNDA OF LIFE · BẢO TÀNG SỰ SỐNG TIỀN SỬ</div>
      <p class="lobby-msg" role="status" aria-live="polite">Đang tải và cập nhật tài nguyên…</p>
      <div class="lobby-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
      <ol class="lobby-steps"></ol>
      <button type="button" class="lobby-skip" hidden>Tiếp tục với tài nguyên đã có →</button>
    </div>
    <div class="lobby-book" aria-hidden="true">
      <div class="lb-pages"></div>
      <div class="lb-cover">
        <div class="lb-front"><img class="lb-cover-img" src="${COVER}" alt="" decoding="async"></div>
        <div class="lb-inside"></div>
      </div>
      <div class="lb-spine"></div>
    </div>
  </div>`;
  return el;
}

export function initLobby() {
  if (document.getElementById('lobby')) return;
  const el = markup();
  document.body.append(el);
  document.getElementById('bootCover')?.remove(); // màn tải tĩnh trong index.html (frame đầu) -> nhường cho sảnh chờ cùng giao diện
  const stage = el.querySelector('.lobby-stage'), bar = el.querySelector('.lobby-bar'), fill = bar.querySelector('i');
  const msg = el.querySelector('.lobby-msg'), list = el.querySelector('.lobby-steps'), skip = el.querySelector('.lobby-skip');
  const t0 = performance.now();
  let registered = false;
  try { CSS.registerProperty({ name: '--p', syntax: '<number>', inherits: true, initialValue: '0' }); registered = true; }
  catch (e) { registered = /already/i.test(e?.message || '') || e?.name === 'InvalidModificationError'; }
  const coverReady = decode(COVER).catch(() => { el.querySelector('.lobby-book').classList.add('no-cover'); });
  const state = { state: 'loading', phase: 'LOADING', history: [{ state: 'loading', t: 0 }], phases: [{ phase: 'BOOT', t: 0 }, { phase: 'LOADING', t: 0 }], steps: [], startedAt: Date.now(), ms: 0, skipped: false };
  // `state` giữ tên cũ (loading/book/opening/done) cho test cũ; `phase` là nguồn trạng thái mới của cuốn sách.
  const LEGACY = { LOADING: 'loading', BOOK_CLOSED: 'book', BOOK_OPENING: 'opening' }; // 'done' chỉ khi tương tác đã bật (finishOpen)
  const setPhase = (ph, extra) => {
    const t = Math.round(performance.now() - t0);
    state.phase = ph; state.phases.push({ phase: ph, t, ...(extra || {}) });
    const legacy = LEGACY[ph];
    if (legacy && legacy !== state.state) { state.state = legacy; state.history.push({ state: legacy, t }); }
    stage.dataset.phase = ph; if (legacy) stage.dataset.state = legacy;
  };
  const menu = document.getElementById('mainMenu');
  if (menu) menu.inert = true; // nội dung sổ tay không nhận focus/click cho tới BOOK_OPEN
  window.rotundaLobby = () => JSON.parse(JSON.stringify(state));

  const steps = [
    { key: 'brand', label: 'Nhận diện HPEduVerse', w: 1, run: () => Promise.all([decode(LOGO), decode('brand/01_Logo_PNG_Trong_Suot/HPEduVerse_Horizontal_Navy_Transparent.png')]).then(() => '2 ảnh') },
    { key: 'manifest', label: 'Danh mục tài nguyên', w: 1, run: () => assets.ready.then(() => { if (!assets.byId.size) throw new Error('không đọc được manifest'); return `${assets.byId.size} mục · ${assets.derived.size} bản tối ưu`; }) },
    { key: 'fonts', label: 'Phông chữ', w: 0.5, run: () => (document.fonts?.ready || Promise.resolve()).then(() => 'sẵn sàng') },
    { key: 'engine', label: 'Bộ dựng 3D', w: 1.5, run: () => waitFor(() => typeof window.rotundaPerf === 'function' || /Không có renderer|CPU|raw/i.test(document.getElementById('engineStatus')?.textContent || ''), 25000, 'Bộ dựng 3D').then(() => (typeof window.rotundaPerf === 'function' ? 'Three.js WebGL2' : 'chế độ dự phòng')) },
    { key: 'hall', label: 'Kiến trúc sảnh (GLB)', w: 4, run: (progress) => hallProgress(progress) },
  ];
  const total = steps.reduce((n, s) => n + s.w, 0);
  const frac = new Map(steps.map((s) => [s.key, 0]));
  const render = () => {
    const p = steps.reduce((n, s) => n + s.w * frac.get(s.key), 0) / total;
    fill.style.width = `${(p * 100).toFixed(1)}%`; bar.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  };
  for (const s of steps) {
    const li = document.createElement('li'); li.dataset.key = s.key; li.innerHTML = `<span>${s.label}</span><em>đang tải</em>`; list.append(li); s.li = li;
  }

  const runStep = async (s) => {
    const rec = { key: s.key, label: s.label, ok: false, detail: '', ms: 0 }; state.steps.push(rec);
    const a = performance.now();
    try {
      rec.detail = await s.run((f, text) => { frac.set(s.key, Math.max(0, Math.min(1, f))); if (text) s.li.querySelector('em').textContent = text; render(); }) || '';
      rec.ok = true; s.li.classList.add('ok');
    } catch (e) { rec.detail = e.message; s.li.classList.add('warn'); }
    rec.ms = Math.round(performance.now() - a);
    frac.set(s.key, 1); s.li.querySelector('em').textContent = rec.detail || (rec.ok ? 'xong' : 'lỗi'); render();
  };

  let skipped = false;
  const skipTimer = setTimeout(() => { skip.hidden = false; }, CONTINUE_AFTER_MS);
  const skipped$ = new Promise((r) => { skip.onclick = () => { skipped = true; state.skipped = true; r(); }; });
  // Các bước độc lập chạy song song; tiến độ chỉ tăng khi bước thật sự hoàn tất.
  Promise.race([Promise.all(steps.map(runStep)), skipped$]).then(async () => {
    clearTimeout(skipTimer);
    state.ms = Math.round(performance.now() - t0);
    msg.textContent = skipped ? 'Tiếp tục — tài nguyên còn lại sẽ nạp khi vào sảnh.' : 'Đã sẵn sàng.';
    await openBook();
  });

  /** Hình học: trải sách mở = khung #mainMenu .fieldBook; sách đóng = MỘT trang (w = nửa trải, cao bằng nhau), tâm ở tâm trải. */
  const book = el.querySelector('.lobby-book');
  function fitBook() {
    const fb = document.querySelector('#mainMenu .fieldBook');
    if (!fb) return null;
    const r = fb.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return null;
    const one = getComputedStyle(fb).gridTemplateColumns.split(' ').length < 2; // màn hẹp: sổ 1 cột
    const w = one ? r.width : r.width / 2, cx = r.left + r.width / 2;
    const sr = stage.getBoundingClientRect(); // .lobby-stage có perspective -> toạ độ theo stage
    Object.assign(book.style, { position: 'absolute', left: `${cx - w / 2 - sr.left}px`, top: `${r.top - sr.top}px`, width: `${w}px`, height: `${r.height}px`, aspectRatio: 'auto', gridArea: 'auto' });
    book.style.setProperty('--w', `${w}px`);
    book.classList.add('fitted'); book.classList.toggle('single', one);
    state.bookRect = { closed: [Math.round(cx - w / 2), Math.round(r.top), Math.round(w), Math.round(r.height)], openPage: [Math.round(one ? r.left : cx), Math.round(r.top), Math.round(w), Math.round(r.height)], spread: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], single: one };
    return state.bookRect;
  }
  const onResize = () => { if (state.phase === 'BOOK_CLOSED' || state.phase === 'BOOK_OPENING') fitBook(); };
  addEventListener('resize', onResize);

  /** Một tiến trình p cho toàn bộ cuốn sách (không có bộ đếm riêng cho từng trang). */
  function runOpening(reduce) {
    book.style.setProperty('--p', '0');
    if (reduce) { book.style.setProperty('--p', '1'); return Promise.resolve('reduced-motion'); }
    if (registered && book.animate) {
      const anim = book.animate([{ '--p': 0 }, { '--p': 1 }], { duration: OPEN_MS, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'forwards' });
      state.animation = 'waapi';
      window.rotundaLobbyAnim = anim; // cho kiểm thử từng frame (pause/currentTime)
      return anim.finished.then(() => { book.style.setProperty('--p', '1'); anim.cancel(); return 'finished'; }, () => { book.style.setProperty('--p', '1'); return 'cancelled'; });
    }
    // Trình duyệt chưa hỗ trợ @property: cùng một đồng hồ rAF.
    state.animation = 'raf';
    return new Promise((ok) => {
      const a = performance.now(), ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      const tick = (now) => { const t = Math.min(1, (now - a) / OPEN_MS); book.style.setProperty('--p', ease(t).toFixed(4)); if (t < 1) requestAnimationFrame(tick); else ok('finished'); };
      requestAnimationFrame(tick);
    });
  }

  async function openBook() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fit = fitBook();
    if (!fit) { // ERROR: không có sổ tay để khớp -> vào thẳng sổ tay, không khoá giao diện
      setPhase('ERROR', { reason: 'không đo được #mainMenu .fieldBook' });
      return finishOpen(true);
    }
    await coverReady;
    setPhase('BOOK_CLOSED');
    await sleep(reduce ? 200 : 850); // thời gian NGẮM bìa đóng (không dùng để che lỗi hiển thị)
    setPhase('BOOK_OPENING');
    // Lưới an toàn: tab bị ẩn/throttle -> vẫn kết thúc (không khoá vĩnh viễn); kết quả ghi rõ.
    const how = await Promise.race([runOpening(reduce), sleep(OPEN_MS + 4000).then(() => 'watchdog')]);
    book.style.setProperty('--p', '1');
    setPhase('BOOK_OPEN', { by: how });
    return finishOpen(false);
  }

  /** BOOK_OPEN: sổ tay thật hiện bên dưới trải giấy trơn; trải giấy mờ dần -> nội dung hai trang hiện ĐỒNG THỜI. */
  function finishOpen(error) {
    document.documentElement.classList.add('booted');
    el.classList.add('reveal');
    return new Promise((ok) => {
      let done = false;
      const end = () => {
        if (done) return; done = true;
        removeEventListener('resize', onResize);
        el.classList.remove('open'); el.hidden = true;
        if (menu) menu.inert = false; // tương tác chỉ bật khi nội dung đã hiện đủ
        if (state.state !== 'done') { state.state = 'done'; state.history.push({ state: 'done', t: Math.round(performance.now() - t0) }); }
        state.interactiveAt = Math.round(performance.now() - t0);
        document.getElementById('enterBtn')?.focus({ preventScroll: true });
        ok();
      };
      el.addEventListener('transitionend', (e) => { if (e.target === el && e.propertyName === 'opacity') end(); });
      requestAnimationFrame(() => el.classList.add('leaving'));
      setTimeout(end, error ? 50 : 1200); // lưới an toàn nếu transitionend không tới (reduced-motion: .01s)
    });
  }
}

function waitFor(test, ms, label) {
  return timeout(new Promise((ok) => { const iv = setInterval(() => { if (test()) { clearInterval(iv); ok(); } }, 100); if (test()) { clearInterval(iv); ok(); } }), ms, label);
}

/** Theo dõi job GLB thật của RotundaHall (đã khởi chạy khi V5 dựng sảnh lúc khởi động). */
function hallProgress(progress) {
  return new Promise((ok, fail) => {
    const start = performance.now();
    const iv = setInterval(() => {
      const fn = window.rotundaHall;
      if (!fn) { if (/Không có renderer|CPU|raw/i.test(document.getElementById('engineStatus')?.textContent || '')) { clearInterval(iv); ok('sảnh procedural (không WebGL)'); } }
      else {
        const h = fn();
        if (h && h.jobs) {
          const done = h.loaded.length + h.failed.length;
          progress(done / h.jobs, `${done}/${h.jobs}`);
          if (done >= h.jobs) { clearInterval(iv); ok(h.failed.length ? `${h.loaded.length}/${h.jobs} · ${h.failed.length} lỗi` : `${h.loaded.length}/${h.jobs}`); }
        }
      }
      if (performance.now() - start > HALL_CAP_MS) { clearInterval(iv); fail(new Error('chưa xong, nạp tiếp khi vào sảnh')); }
    }, 150);
  });
}
