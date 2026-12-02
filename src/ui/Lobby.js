// Sảnh chờ khởi động (Final Delta, mục 3).
// Trạng thái 1 — ĐANG TẢI: logo HPEduVerse + "Đang tải và cập nhật tài nguyên…" + thanh tiến độ theo các bước THẬT
//   (ảnh nhận diện, manifest tài nguyên, phông chữ, bộ dựng Three.js, GLB kiến trúc sảnh). Không có tiến độ giả:
//   mỗi bước chỉ hoàn tất khi Promise/trạng thái tương ứng hoàn tất; bước lỗi được ghi rõ và vẫn cho đi tiếp.
// Trạng thái 2 — ĐÃ TẢI: cuốn sách da đóng, bìa dập nổi khủng long chân thằn lằn, tự mở bìa (CSS 3D, một transform)
//   rồi nhường chỗ cho sổ tay khảo cổ đang mở (#mainMenu của V5). prefers-reduced-motion: chỉ chuyển mờ.
import { assets } from '../core/AssetManager.js';

const LOGO = 'brand/01_Logo_PNG_Trong_Suot/HPEduVerse_Horizontal_White_Coral_Transparent.png';
const HALL_CAP_MS = 30000;   // trần chờ GLB sảnh (máy yếu vẫn vào được menu; màn hình tải khi vào sảnh tiếp tục theo dõi)
const CONTINUE_AFTER_MS = 8000;

// Brachiosaurus nhìn nghiêng (đường bao đơn giản hoá cho dập nổi; không phải dữ liệu khoa học).
const DINO = 'M6 94C28 90 50 84 66 78C74 66 92 58 112 56C120 54 126 50 132 44C138 34 142 22 148 14C151 10 158 8 164 11C167 13 166 17 161 18C156 19 153 20 151 24C147 34 144 46 142 60C141 66 140 70 140 76L142 116L132 116L129 86C120 88 108 89 98 88L97 116L87 116L84 90C78 90 72 90 66 89C46 92 26 95 6 94Z';

const sfx = (id) => dispatchEvent(new CustomEvent('rotunda:sfx', { detail: { id } }));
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
      <div class="lb-pages"><div class="lb-page-in"><img src="brand/01_Logo_PNG_Trong_Suot/HPEduVerse_Horizontal_Navy_Transparent.png" alt=""><span>EX LIBRIS · NHẬT KÝ KHẢO CỔ</span><b>The Rotunda of Life</b><i>Mười một cánh cổng thời gian</i></div></div>
      <div class="lb-cover">
        <div class="lb-front">
          <div class="lb-frame"></div>
          <div class="lb-title-top">HPEDUVERSE · NHẬT KÝ KHẢO CỔ</div>
          <svg class="lb-dino" viewBox="0 0 172 124" role="img" aria-label="Khủng long dập nổi">
            <circle cx="86" cy="66" r="60" class="lb-ring-hi"/><circle cx="86" cy="66" r="60" class="lb-ring"/>
            <path d="${DINO}" transform="translate(-0.9,-0.9)" class="lb-hi"/>
            <path d="${DINO}" transform="translate(1.3,1.4)" class="lb-lo"/>
            <path d="${DINO}" class="lb-face"/>
          </svg>
          <div class="lb-title">The Rotunda<br>of Life</div>
          <div class="lb-sub">Bảo tàng Sự sống Tiền sử</div>
        </div>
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
  const state = { state: 'loading', history: [{ state: 'loading', t: 0 }], steps: [], startedAt: Date.now(), ms: 0, skipped: false };
  const setState = (v) => { state.state = v; state.history.push({ state: v, t: Math.round(performance.now() - t0) }); if (v !== 'done') stage.dataset.state = v; };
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
    if (!skipped) sfx('loading-ready'); // chỉ khi tải xong THẬT (phát được nếu người dùng đã thao tác — autoplay policy)
    await openBook();
  });

  /** 7.2: sách đóng lấy ĐÚNG khung trang phải của sổ tay mở (#mainMenu .fieldBook) — bìa lật quanh gáy sang trang trái,
   *  rồi sổ tay thật hiện ra tại cùng vị trí, cùng kích thước: không nhảy scale. */
  function fitBookToFieldBook() {
    const fb = document.querySelector('#mainMenu .fieldBook'), book = el.querySelector('.lobby-book');
    if (!fb || !book) return null;
    const r = fb.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return null;
    const one = getComputedStyle(fb).gridTemplateColumns.split(' ').length < 2; // màn hẹp: sổ 1 cột
    const w = one ? r.width : r.width / 2, x = one ? r.left : r.left + r.width / 2;
    // .lobby-stage có perspective -> là khối chứa của phần tử con: quy toạ độ màn hình về toạ độ stage.
    const sr = stage.getBoundingClientRect();
    Object.assign(book.style, { position: 'absolute', left: `${x - sr.left}px`, top: `${r.top - sr.top}px`, width: `${w}px`, height: `${r.height}px`, aspectRatio: 'auto', gridArea: 'auto' });
    book.classList.add('fitted');
    state.bookRect = { closed: [Math.round(x), Math.round(r.top), Math.round(w), Math.round(r.height)], openPage: [Math.round(r.left + (one ? 0 : r.width / 2)), Math.round(r.top), Math.round(one ? r.width : r.width / 2), Math.round(r.height)] };
    return state.bookRect;
  }

  async function openBook() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    fitBookToFieldBook();
    setState('book');
    await sleep(reduce ? 250 : 900);
    setState('opening'); sfx('book-open');
    // sổ tay thật hiện dần phía sau bìa đang lật (bắt đầu khi bìa đã rời mép, ~1/4 hành trình)
    setTimeout(() => { document.documentElement.classList.add('booted'); el.classList.add('reveal'); }, reduce ? 0 : 320);
    await sleep(reduce ? 150 : 1250);
    el.classList.add('leaving');
    await sleep(reduce ? 200 : 450);
    el.classList.remove('open'); el.hidden = true; setState('done'); sfx('page-turn');
    document.getElementById('enterBtn')?.focus({ preventScroll: true });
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
