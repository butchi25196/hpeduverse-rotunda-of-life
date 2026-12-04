// Thước phim quá khứ (Master Directive mục 13): phim nội bộ assets/videos/NN-film.mp4, nạp lười.
// Chỉ kiểm tra file bằng HEAD khi mở hộp thoại; chỉ tải dữ liệu phim khi người dùng bấm phát (preload="none").
// Không có file -> báo rõ "chưa có phim", KHÔNG dựng video giả. Lối nhúng YouTube của V5 vẫn giữ bên dưới.

export const FILM_TITLES = [
  '', 'Sự bùng nổ của sự sống', 'Sự sống chinh phục đất liền', 'Rừng Than Đá khổng lồ', 'Kỷ Permi', 'Bình minh của khủng long',
  'Kỷ Jura', 'Kỷ Phấn Trắng', 'Những bá chủ đại dương', 'Đại tuyệt chủng', 'Kỷ nguyên động vật có vú', 'Hành trình tiến hóa của con người',
];
export const filmPath = (zone) => `assets/videos/${String(zone).padStart(2, '0')}-film.mp4`;

const state = new Map(); // path -> 'present' | 'missing' (nhớ trong phiên, tránh HEAD lặp)

export function filmAvailability(zone) {
  const path = filmPath(zone);
  if (state.has(path)) return Promise.resolve(state.get(path));
  return fetch(path, { method: 'HEAD' })
    .then((r) => (r.ok && /video|octet-stream/.test(r.headers.get('content-type') || 'video') ? 'present' : 'missing'))
    .catch(() => 'missing')
    .then((s) => { state.set(path, s); return s; });
}

/** Gắn khối phim vào `host` (một phần tử trong hộp thoại). Trả Promise<'present'|'missing'>. */
export function mountFilm(host, zone) {
  if (!host || !zone) return Promise.resolve('missing');
  const path = filmPath(zone), title = `Thước phim quá khứ – ${FILM_TITLES[zone] || ''}`;
  host.className = 'hp-film is-checking';
  host.innerHTML = `<p class="hp-film-status" role="status">Đang kiểm tra thước phim của phòng…</p>`;
  return filmAvailability(zone).then((s) => {
    if (!host.isConnected) return s;
    if (s === 'missing') {
      host.className = 'hp-film is-missing';
      host.innerHTML = `<p class="hp-film-title">${title}</p><p class="hp-film-status">Phim của phòng này chưa có trong kho (<code>${path}</code>). Bạn vẫn có thể gắn video YouTube bên dưới.</p>`;
      return s;
    }
    host.className = 'hp-film is-ready';
    host.innerHTML = `<p class="hp-film-title">${title}</p><video controls preload="none" playsinline src="${path}" aria-label="${title}"></video><p class="hp-film-status" role="status">Bấm phát để tải phim.</p>`;
    const v = host.querySelector('video'), st = host.querySelector('.hp-film-status');
    v.addEventListener('play', () => { if (v.readyState < 3) { host.classList.add('is-loading'); st.textContent = 'Đang tải phim…'; } });
    v.addEventListener('waiting', () => { st.textContent = 'Đang tải thêm dữ liệu phim…'; });
    v.addEventListener('playing', () => { host.classList.remove('is-loading'); st.textContent = ''; });
    v.addEventListener('ended', () => { st.textContent = 'Phim đã kết thúc.'; });
    v.addEventListener('error', () => {
      host.className = 'hp-film is-error';
      st.textContent = `Không phát được phim (${v.error?.message || 'định dạng hoặc tệp lỗi'}). Thử lại hoặc dùng video YouTube bên dưới.`;
    });
    return s;
  });
}
