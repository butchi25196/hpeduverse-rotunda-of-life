// Khung giao diện "3D FIRST – UI ON DEMAND" (Phase 1, Immersive Heritage Editorial UI).
// Không gian 3D chiếm toàn viewport; Navigation Menu, Hồ sơ phòng và Thiết lập là ngăn kéo phủ lên (overlay) — mở khi cần,
// không đổi kích thước khung 3D. Chỉ DI CHUYỂN và NHÓM LẠI các phần tử V5 sẵn có (giữ nguyên id, handler, dữ liệu, key lưu),
// không tạo hệ thống giao diện thứ hai: mọi kiểu dùng design tokens trong theme.css.
const $ = (id) => document.getElementById(id);
const PREF_KEY = 'rotunda-ui-v1'; // chỉ lưu tuỳ chọn hiển thị; không đụng key học tập rotunda-learning-*

const ICON = {
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
  settings: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  map: '<path d="M4 6.5l5-2 6 2 5-2v13l-5 2-6-2-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
};
const svg = (name) => `<svg class="hp-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

function loadPrefs() {
  const def = { metric: false, map: window.matchMedia('(min-width: 1100px)').matches };
  try { return { ...def, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; } catch { return def; }
}
function savePrefs(p) { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch { /* bỏ qua */ } }

function el(tag, attrs = {}, html = '') {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v === false || v == null) continue; e.setAttribute(k, v === true ? '' : v); }
  if (html) e.innerHTML = html;
  return e;
}

function drawerHead(title, kicker, closeId) {
  const h = el('header', { class: 'hp-drawer-head' });
  h.innerHTML = `<div><div class="hp-kicker">${kicker}</div><h2 class="hp-drawer-title">${title}</h2></div>`;
  const b = el('button', { type: 'button', class: 'hp-icon-btn', id: closeId, 'aria-label': `Đóng ${title.toLowerCase()}` }, svg('close'));
  h.append(b);
  return { h, b };
}

export function initHud() {
  if (document.body.classList.contains('hp-immersive')) return;
  const header = document.querySelector('.header');
  const sidebar = document.querySelector('.sidebar');
  const panel = $('panel');
  const stage = $('stage');
  const top = stage?.querySelector('.top');
  if (!header || !sidebar || !panel || !stage || !top) return; // cấu trúc V5 khác dự kiến -> giữ nguyên giao diện cũ
  document.body.classList.add('hp-immersive');
  const prefs = loadPrefs();

  // ---------- Navigation Menu (ngăn trái, ẩn mặc định) ----------
  const nav = sidebar;
  nav.id = 'navDrawer';
  nav.classList.add('hp-drawer', 'hp-drawer-left');
  nav.setAttribute('aria-label', 'Điều hướng bảo tàng');
  const navHead = drawerHead('The Rotunda of Life', 'HPEduVerse', 'navClose');
  navHead.h.insertAdjacentHTML('afterbegin', '<img class="hp-drawer-logo" src="brand/01_Logo_PNG_Trong_Suot/HP_Symbol_White_Coral_Transparent.png" alt="" aria-hidden="true">');
  nav.prepend(navHead.h);
  // Nhóm "Học tập" và "Tài nguyên" (gom các nút trước đây rải trên thanh tiêu đề).
  const group = (title, ids) => {
    const g = el('section', { class: 'hp-nav-group', 'aria-label': title }, `<div class="sectionlabel">${title}</div>`);
    for (const id of ids) { const b = $(id); if (b) { b.classList.add('hp-nav-action'); g.append(b); } }
    return g;
  };
  nav.append(group('Học tập & di sản', ['dexBtn', 'collectionBtn']), group('Tài nguyên', ['assetsBtn']));
  const foot = el('footer', { class: 'hp-nav-foot' });
  const exit = $('exitBtn'); if (exit) { exit.classList.add('hp-nav-exit'); foot.append(exit); }
  nav.append(foot);

  // ---------- Hồ sơ phòng (ngăn phải) — bọc #panel, V5 vẫn ghi nội dung vào #panel như cũ ----------
  const room = el('aside', { id: 'roomDrawer', class: 'hp-drawer hp-drawer-right', 'aria-label': 'Hồ sơ phòng' });
  const roomHead = drawerHead('Hồ sơ phòng', 'Nhiệm vụ · hiện vật · tiến độ', 'roomClose');
  room.append(roomHead.h);
  panel.parentNode.insertBefore(room, panel);
  room.append(panel);

  // ---------- Thiết lập (ngăn phải) ----------
  const set = el('aside', { id: 'settingsDrawer', class: 'hp-drawer hp-drawer-right', 'aria-label': 'Thiết lập' });
  const setHead = drawerHead('Thiết lập', 'Đồ hoạ · ánh sáng · hiển thị', 'settingsClose');
  set.append(setHead.h);
  const body = el('div', { class: 'hp-settings' });
  const row = (label, hint, control) => { const r = el('div', { class: 'hp-set-row' }, `<div><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</div>`); r.append(control); return r; };
  const quality = $('quality');
  if (quality) { quality.classList.add('hp-select'); body.append(row('Chất lượng đồ hoạ', 'Thấp cho máy UHD 620; Vừa/Cao khi máy còn dư FPS.', quality)); }
  const light = $('lightBtn');
  if (light) body.append(row('Ánh sáng', 'Giếng trời + đèn, hoặc đèn trưng bày.', light));
  const check = (id, on) => { const c = el('input', { type: 'checkbox', id, class: 'hp-switch', role: 'switch' }); c.checked = !!on; return c; };
  const metricChk = check('prefMetric', prefs.metric), mapChk = check('prefMap', prefs.map);
  body.append(row('Bản đồ bảo tàng', 'Hiện bản đồ thu nhỏ ở góc màn hình.', mapChk));
  body.append(row('Thông số hiệu năng', 'FPS và số tam giác (dành cho giáo viên/kỹ thuật).', metricChk));
  const engine = $('engineStatus');
  const sys = el('div', { class: 'hp-set-row hp-set-sys' }, '<div><b>Trạng thái đồ hoạ</b></div>');
  if (engine) { engine.classList.add('hp-engine'); sys.append(engine); }
  body.append(sys);
  body.append(el('div', { class: 'hp-keys' }, '<div class="sectionlabel">Điều khiển</div><dl><dt>Click sàn</dt><dd>Đi đến điểm đã chọn</dd><dt>W A S D · mũi tên</dt><dd>Di chuyển</dd><dt>Kéo chuột</dt><dd>Nhìn quanh</dd><dt>Esc</dt><dd>Đóng bảng đang mở</dd></dl>'));
  set.append(body);
  room.after(set);

  // ---------- HUD trên cùng: trái = menu + vị trí; phải = hồ sơ phòng, thiết lập, toàn màn hình ----------
  const label = top.querySelector('.label:not(.metric)');
  const metric = $('metric');
  const left = el('div', { class: 'hp-top-left' });
  const navBtn = el('button', { type: 'button', id: 'navToggle', class: 'hp-menu-btn', 'aria-controls': 'navDrawer', 'aria-expanded': 'false', title: 'Mở Navigation Menu' }, `${svg('menu')}<span>Menu</span>`);
  left.append(navBtn); if (label) left.append(label);
  const right = el('div', { class: 'hp-top-right' });
  const tools = el('div', { class: 'hp-toolbar', role: 'toolbar', 'aria-label': 'Công cụ' });
  const roomBtn = el('button', { type: 'button', id: 'roomToggle', class: 'hp-icon-btn', 'aria-controls': 'roomDrawer', 'aria-expanded': 'false', title: 'Hồ sơ phòng', 'aria-label': 'Hồ sơ phòng' }, svg('info'));
  const setBtn = el('button', { type: 'button', id: 'settingsToggle', class: 'hp-icon-btn', 'aria-controls': 'settingsDrawer', 'aria-expanded': 'false', title: 'Thiết lập', 'aria-label': 'Thiết lập' }, svg('settings'));
  const fsBtn = el('button', { type: 'button', id: 'fullscreenToggle', class: 'hp-icon-btn', title: 'Toàn màn hình', 'aria-label': 'Toàn màn hình', 'aria-pressed': 'false' }, svg('expand'));
  if (!document.fullscreenEnabled) fsBtn.hidden = true;
  tools.append(roomBtn, setBtn, fsBtn);
  right.append(tools); if (metric) right.append(metric);
  top.prepend(left); top.append(right);
  header.hidden = true; header.classList.add('hp-legacy-header');

  // ---------- Bản đồ bảo tàng: thu gọn được ----------
  const map = stage.querySelector('.map');
  if (map) {
    map.id = 'museumMap';
    const eb = map.querySelector('.eyebrow'); if (eb) eb.remove();
    const mh = el('button', { type: 'button', class: 'hp-map-head', id: 'mapToggle', 'aria-controls': 'mapSvg', 'aria-expanded': String(prefs.map), title: 'Bản đồ bảo tàng' }, `${svg('map')}<span class="hp-map-full">Bản đồ bảo tàng</span><span class="hp-map-short">Bản đồ</span>${svg('chevron')}`);
    map.prepend(mh);
    const s = $('mapSvg'); if (s) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Bản đồ bảo tàng: sảnh tròn và 11 cổng phòng; bấm số cổng để đi tới'); }
  }

  // ---------- Thanh điều khiển dưới: nhóm theo chức năng ----------
  const ctl = stage.querySelector('.controls');
  if (ctl) {
    ctl.setAttribute('role', 'toolbar'); ctl.setAttribute('aria-label', 'Điều khiển tham quan');
    const listen = [...ctl.querySelectorAll('button')].find((b) => !b.id && /Đọc/.test(b.textContent));
    if (listen) { listen.id = 'readBtn'; listen.title = 'Đọc to lời thuyết minh'; }
    const grp = (name, ids) => { const g = el('div', { class: 'hp-ctl-group', role: 'group', 'aria-label': name }); ids.map($).filter(Boolean).forEach((b) => g.append(b)); return g; };
    const prev = $('prevBtn'), next = $('nextBtn');
    if (prev) { prev.setAttribute('aria-label', 'Điểm dừng trước'); prev.title = 'Điểm dừng trước'; }
    if (next) { next.setAttribute('aria-label', 'Điểm dừng tiếp theo'); next.title = 'Điểm dừng tiếp theo'; }
    const reset = $('resetBtn'); if (reset) reset.title = 'Về vị trí đứng ban đầu của không gian';
    ctl.append(grp('Không gian', ['homeBtn', 'scaleExit']), grp('Di chuyển', ['freeBtn', 'lockBtn', 'resetBtn']), grp('Thuyết minh', ['prevBtn', 'guideBtn', 'nextBtn', 'readBtn']));
  }

  // ---------- Hành vi mở/đóng ----------
  const scrim = el('div', { class: 'hp-scrim', hidden: true });
  document.body.append(scrim);
  const drawers = { nav: [nav, navBtn], room: [room, roomBtn], settings: [set, setBtn] };
  let open = null;
  const focusView = () => { const c = $('threeview') || $('view'); try { c?.focus({ preventScroll: true }); } catch { /* bỏ qua */ } };
  const apply = () => {
    for (const [k, [d, b]] of Object.entries(drawers)) {
      const on = open === k;
      d.classList.toggle('open', on); d.inert = !on; d.setAttribute('aria-hidden', String(!on));
      b.setAttribute('aria-expanded', String(on)); b.classList.toggle('active', on);
    }
    scrim.hidden = open !== 'nav';
    document.body.dataset.drawer = open || '';
  };
  const show = (k) => { open = open === k ? null : k; apply(); if (open) drawers[open][0].querySelector('.hp-drawer-head button')?.focus({ preventScroll: true }); else focusView(); };
  const close = (refocus = true) => { if (!open) return false; open = null; apply(); if (refocus && !$('dialog')?.classList.contains('open')) focusView(); return true; };
  navBtn.onclick = () => show('nav'); roomBtn.onclick = () => show('room'); setBtn.onclick = () => show('settings');
  navHead.b.onclick = () => close(); roomHead.b.onclick = () => close(); setHead.b.onclick = () => close(); scrim.onclick = () => close();
  // Chọn phòng / mở PaleoDex / Di sản từ menu -> tự đóng menu để trả không gian 3D.
  nav.addEventListener('click', (e) => { if (e.target.closest('button') && !e.target.closest('.hp-drawer-head')) setTimeout(() => close(), 0); });
  // Bấm vào không gian 3D đóng ngăn kéo (không chặn thao tác).
  stage.addEventListener('pointerdown', (e) => { if (open && e.target.tagName === 'CANVAS') close(false); }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('dialog')?.classList.contains('open') || document.querySelector('#loadingScreen.open')) return;
    if (close()) { e.stopPropagation(); }
  }, true);
  apply();

  // Tuỳ chọn hiển thị
  const applyPrefs = () => {
    document.body.classList.toggle('hp-show-metric', !!prefs.metric);
    map?.classList.toggle('collapsed', !prefs.map);
    $('mapToggle')?.setAttribute('aria-expanded', String(!!prefs.map));
    metricChk.checked = !!prefs.metric; mapChk.checked = !!prefs.map;
  };
  metricChk.onchange = () => { prefs.metric = metricChk.checked; savePrefs(prefs); applyPrefs(); };
  mapChk.onchange = () => { prefs.map = mapChk.checked; savePrefs(prefs); applyPrefs(); };
  $('mapToggle')?.addEventListener('click', () => { prefs.map = !prefs.map; savePrefs(prefs); applyPrefs(); });
  applyPrefs();

  // Toàn màn hình (chỉ một vị trí: thanh công cụ trên phải)
  fsBtn.onclick = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* trình duyệt từ chối */ }
  };
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    fsBtn.innerHTML = svg(on ? 'shrink' : 'expand'); fsBtn.setAttribute('aria-pressed', String(on));
    fsBtn.title = on ? 'Thoát toàn màn hình' : 'Toàn màn hình'; fsBtn.setAttribute('aria-label', fsBtn.title);
  });

  window.rotundaHud = () => ({ open, prefs: { ...prefs }, fullscreen: !!document.fullscreenElement });
}
