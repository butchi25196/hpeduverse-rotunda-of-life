import { assets } from '../core/AssetManager.js';
import { audio, AUDIO_DEFAULTS, UI_SFX_ENABLED, officialSfx } from '../audio/AudioManager.js';
import { lightSwitch } from '../lighting/LightSwitch.js';
import { LEARNING_TABS, MUSEUM_TABS, openLearning, openMuseum, openPlan, openRecords, confirmReset } from './LearningHub.js';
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
  spot: '<path d="M8 4h8l-2 7h-4z"/><path d="M10 11l-4 9M14 11l4 9M12 11v9"/>',
  // V2.0 mục 14: giếng trời = mái vòm có ô mở và tia sáng rọi xuống (khác hẳn biểu tượng "về vị trí ban đầu").
  sky: '<path d="M4 20v-6.5a8 8 0 016.1-7.8M20 20v-6.5a8 8 0 00-6.1-7.8"/><path d="M2.5 20h19"/><path d="M10.6 9.2l-1.8 8.3M13.4 9.2l1.8 8.3" stroke-dasharray="1.7 1.6"/><path d="M12 2.5v1.6M8.6 3.4l.8 1.3M15.4 3.4l-.8 1.3"/>',
  skyClosed: '<path d="M4 20v-6.5a8 8 0 0116 0V20"/><path d="M2.5 20h19"/><path d="M9.2 5.9h5.6"/><path d="M8.5 13.5h7" opacity=".55"/>',
  rooms: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  // Bộ biểu tượng HUD (Master Directive mục 8): nét 1,6 px, màu theo currentColor (kem trên nền navy, viền đồng), không emoji.
  home: '<path d="M4 11.5L12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/><path d="M10 19v-5h4v5"/>',
  walk: '<circle cx="12" cy="12" r="2.2"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="M10 5l2-2 2 2M10 19l2 2 2-2M5 10l-2 2 2 2M19 10l2 2-2 2"/>',
  mouse: '<rect x="7" y="3.5" width="10" height="17" rx="5"/><path d="M12 3.5v6M7 9.5h10"/>',
  // Về vị trí ban đầu = ghim vị trí kèm ngôi nhà nhỏ (điểm xuất phát của không gian).
  recenter: '<path d="M8.5 21s-5-4.7-5-9.2a5 5 0 0110 0c0 1.1-.3 2.2-.8 3.2"/><circle cx="8.5" cy="11.8" r="1.7"/><path d="M14 17.6l3.6-3.1 3.6 3.1M15 16.9V21h5.2v-4.1"/>',
  spotOff: '<path d="M8 4h8l-2 7h-4z"/><path d="M10 11l-1.6 3.6M14 11l1.6 3.6"/><path d="M4 4l16 16"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.2 8.8l-1.9 4.5-4.5 1.9 1.9-4.5z"/>',
  // Bảo tàng của tôi = mặt tiền bảo tàng (trán tường + hàng cột), V2.0 mục 14/30.
  landmark: '<path d="M3 9.2L12 4l9 5.2z"/><path d="M5.5 11.5v6.8M9.8 11.5v6.8M14.2 11.5v6.8M18.5 11.5v6.8"/><path d="M4 20.2h16M3 22h18"/>',
  narrate: '<path d="M5 5.5h9.5a3 3 0 013 3V19l-3.2-2.4H5z"/><path d="M9 9.5l3.5 2.2L9 13.9z"/>',
  prev: '<path d="M14.5 6l-6 6 6 6"/>',
  next: '<path d="M9.5 6l6 6-6 6"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
  notebook: '<path d="M6 3.5h11a1.5 1.5 0 011.5 1.5v14a1.5 1.5 0 01-1.5 1.5H6z"/><path d="M6 3.5v17M9.5 8h6M9.5 11.5h6M9.5 15h3.5"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 114.2 1.8c-.9.7-1.8 1.2-1.8 2.6M12 16.8v.01"/>',
  exit: '<path d="M14 4.5h4.5v15H14"/><path d="M10.5 8l-4 4 4 4M6.5 12h9"/>',
  rail: '<path d="M14.5 6l-6 6 6 6"/><path d="M19 5v14"/>',
  bone: '<path d="M7.5 6.2a2 2 0 10-2.9 2.6 2 2 0 102.2 2.6l5.8 5.8a2 2 0 102.6 2.2 2 2 0 102.6-2.9 2 2 0 10-2.2-2.6l-5.8-5.8a2 2 0 10-2.3-1.9z"/>',
};
const svg = (name) => `<svg class="hp-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

function loadPrefs() {
  const def = { metric: false, labels: false, map: window.matchMedia('(min-width: 1100px)').matches };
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
  h.innerHTML = `<div>${kicker ? `<div class="hp-kicker">${kicker}</div>` : ''}<h2 class="hp-drawer-title">${title}</h2></div>`;
  const label = closeId === 'navClose' ? 'Đóng menu' : `Đóng ${title.toLowerCase()}`;
  const b = el('button', { type: 'button', class: 'hp-icon-btn', id: closeId, 'aria-label': label, title: label }, svg('close'));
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
  navHead.h.insertAdjacentHTML('afterbegin', '<a class="hp-home-link" href="https://hpeduverse.io.vn/" title="Về trang chủ HPEduVerse" aria-label="Về trang chủ HPEduVerse"><img class="hp-drawer-logo" src="brand/01_Logo_PNG_Trong_Suot/HP_Symbol_White_Coral_Transparent.png" alt="" aria-hidden="true"></a>'); // 07/12: bấm logo -> trang chủ HPEduVerse
  nav.prepend(navHead.h);
  // Nhóm "Học tập" và "Tài nguyên" (gom các nút trước đây rải trên thanh tiêu đề).
  // V2.0 mục 13: mỗi nhóm là một chương của "mục lục sổ nghiên cứu" — có biểu tượng riêng, thu gọn/mở rộng được (nhớ trạng thái).
  const NAV_ICON = { 'Khám phá': 'compass', 'Học tập': 'notebook', 'Bảo tàng của tôi': 'landmark', 'Thiết lập': 'settings' };
  prefs.navOpen ||= { 'Khám phá': true, 'Học tập': true, 'Bảo tàng của tôi': true, 'Thiết lập': true }; // mặc định mở cả bốn nhóm (ngăn điều hướng đã ẩn mặc định); người học thu gọn nhóm nào thì nhớ nhóm đó
  const group = (title, ids) => {
    const g = el('details', { class: 'hp-nav-group', 'aria-label': title }, `<summary class="hp-group-title">${svg(NAV_ICON[title] || 'info')}<span>${title}</span>${svg('chevron').replace('hp-icon', 'hp-icon hp-chev')}</summary>`);
    g.open = !!prefs.navOpen[title];
    g.addEventListener('toggle', () => { prefs.navOpen[title] = g.open; savePrefs(prefs); });
    for (const id of ids) { const b = $(id); if (b) { b.classList.add('hp-nav-action'); g.append(b); } }
    return g;
  };
  // Bốn nhóm cấp cao (02/12 đợt 3): Khám phá · Học tập · Bảo tàng của tôi · Thiết lập. Nút V5 giữ id + handler.
  const act = (id, text, extra = {}) => el('button', { type: 'button', id, class: 'hp-nav-action', ...extra }, text);
  const relabel = (id, text) => { const b = $(id); if (b) { const keepCount = b.querySelector('#count'); b.textContent = text; if (keepCount) { b.append(' '); keepCount.classList.add('hp-count'); b.append(keepCount); } } return b; };
  relabel('dexBtn', 'PaleoDex: hồ sơ sự sống'); relabel('collectionBtn', 'Kỷ vật và mảnh xương T. rex'); relabel('assetsBtn', 'Kho tài nguyên');
  const exploreG = group('Khám phá', []);
  exploreG.append(act('navRooms', 'Chọn phòng', { 'data-drawer': 'rooms', 'aria-keyshortcuts': 'M' }), act('navPlan', 'Bản đồ bảo tàng'), act('navRoomInfo', 'Hồ sơ phòng hiện tại', { 'data-drawer': 'room' }), act('navRecords', 'Hồ sơ hiện vật'));
  const dexB = $('dexBtn'); if (dexB) { dexB.classList.add('hp-nav-action'); exploreG.append(dexB); }
  exploreG.append(act('navHall', 'Về sảnh trung tâm'));
  // Danh sách 12 không gian của V5 (#roomList) thu vào một mục mở rộng để menu ngắn gọn.
  const roomsList = el('details', { class: 'hp-nav-rooms' }, '<summary>Danh sách 12 không gian</summary>');
  for (const n of [...nav.children]) if (n.id === 'roomList' || (n.tagName === 'H2' || (n.classList.contains('eyebrow') && !n.closest('.hp-drawer-head')))) roomsList.append(n);
  exploreG.append(roomsList);
  const learnG = group('Học tập', []);
  for (const [k, t] of LEARNING_TABS) learnG.append(act(`navLearn-${k}`, t));
  for (const n of [...nav.children]) if (n.classList.contains('sectionlabel') || n.classList.contains('progress') || n.id === 'progressLabel') { n.classList.add('hp-nav-progress'); learnG.append(n); }
  const myG = group('Bảo tàng của tôi', []);
  for (const [k, t] of MUSEUM_TABS) { if (k === 'legacy') { const c = $('collectionBtn'); if (c) { c.classList.add('hp-nav-action'); myG.append(c); continue; } } myG.append(act(`navMy-${k}`, t)); }
  const setG = group('Thiết lập', []);
  setG.append(act('navSettings', 'Âm thanh, ánh sáng, hiển thị', { 'data-drawer': 'settings' }));
  const assetsB = $('assetsBtn'); if (assetsB) { assetsB.classList.add('hp-nav-action'); setG.append(assetsB); }
  setG.append(act('navReset', 'Đặt lại tiến độ'));
  nav.append(exploreG, learnG, myG, setG);
  for (const [k] of LEARNING_TABS) $(`navLearn-${k}`).onclick = () => openLearning(k);
  for (const [k] of MUSEUM_TABS) { const b = $(`navMy-${k}`); if (b) b.onclick = () => openMuseum(k); }
  $('navPlan').onclick = openPlan; $('navRecords').onclick = openRecords; $('navReset').onclick = confirmReset;
  $('navHall').onclick = () => $('homeBtn')?.click();
  const foot = el('footer', { class: 'hp-nav-foot' });
  const exit = $('exitBtn'); if (exit) { exit.classList.add('hp-nav-exit'); foot.append(exit); }
  nav.append(foot);

  // ---------- Hồ sơ phòng (ngăn phải) — bọc #panel, V5 vẫn ghi nội dung vào #panel như cũ ----------
  const room = el('aside', { id: 'roomDrawer', class: 'hp-drawer hp-drawer-right', 'aria-label': 'Hồ sơ phòng' });
  const roomHead = drawerHead('Hồ sơ phòng', '', 'roomClose');
  room.append(roomHead.h);
  panel.parentNode.insertBefore(room, panel);
  room.append(panel);

  // ---------- Thiết lập (ngăn phải) ----------
  const set = el('aside', { id: 'settingsDrawer', class: 'hp-drawer hp-drawer-right', 'aria-label': 'Thiết lập' });
  const setHead = drawerHead('Thiết lập', '', 'settingsClose');
  set.append(setHead.h);
  const body = el('div', { class: 'hp-settings' });
  const row = (label, hint, control) => { const r = el('div', { class: 'hp-set-row' }, `<div><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</div>`); r.append(control); return r; };
  const quality = $('quality');
  if (quality) {
    quality.classList.add('hp-select'); body.append(row('Chất lượng đồ hoạ', 'Thấp cho máy UHD 620; Vừa/Cao khi máy còn dư FPS.', quality));
    const syncTier = () => document.body.classList.toggle('hp-tier-low', +quality.value <= 0.7); // Low: tắt blur HUD
    quality.addEventListener('change', syncTier); syncTier();
  }
  const light = $('lightBtn');
  if (light) body.append(row('Ánh sáng', 'Giếng trời + đèn, hoặc đèn trưng bày.', light));
  const check = (id, on) => { const c = el('input', { type: 'checkbox', id, class: 'hp-switch', role: 'switch' }); c.checked = !!on; return c; };
  const metricChk = check('prefMetric', prefs.metric), mapChk = check('prefMap', prefs.map), labelChk = check('prefLabels', prefs.labels);
  const spotChk = check('prefSpots', lightSwitch.state.spots), skyChk = check('prefSkylight', lightSwitch.state.skylight);
  spotChk.onchange = () => lightSwitch.set({ spots: spotChk.checked });
  skyChk.onchange = () => lightSwitch.set({ skylight: skyChk.checked });
  body.append(row('Đèn chiếu', 'Bật/tắt toàn bộ đèn rọi, đèn sàn, dải hắt và chùm sáng (phím L).', spotChk));
  body.append(row('Giếng trời', 'Mở để ánh sáng trời chiếu qua oculus / trần kính; đóng để che (phím O).', skyChk));
  const syncLights = (sw) => {
    spotChk.checked = sw.spots; skyChk.checked = sw.skylight;
    spotBtn.setAttribute('aria-pressed', String(sw.spots)); skyBtn.setAttribute('aria-pressed', String(sw.skylight));
    spotBtn.dataset.tip = `Đèn chiếu: ${sw.spots ? 'đang bật' : 'đang tắt'} (L)`; skyBtn.dataset.tip = `Giếng trời: ${sw.skylight ? 'đang mở' : 'đang đóng'} (O)`;
    spotBtn.classList.toggle('is-off', !sw.spots); skyBtn.classList.toggle('is-off', !sw.skylight);
    // Trạng thái thể hiện bằng HÌNH biểu tượng (đèn có chùm / đèn gạch chéo; mái vòm mở có tia sáng / nắp đóng), không chỉ bằng màu.
    const ico = (b, name) => { const i = b.querySelector('svg.hp-icon'); if (i && i.dataset.ico !== name) { i.innerHTML = ICON[name]; i.dataset.ico = name; } };
    ico(spotBtn, sw.spots ? 'spot' : 'spotOff'); ico(skyBtn, sw.skylight ? 'sky' : 'skyClosed');
  };
  body.append(row('Bản đồ bảo tàng', 'Hiện bản đồ thu nhỏ ở góc màn hình.', mapChk));
  body.append(row('Nhãn trong không gian', 'Hiện lại toàn bộ nhãn nổi (mặc định tắt; dùng thẻ ngữ cảnh ở cuối màn hình).', labelChk));
  // ---------- Âm thanh (10.4): một AudioManager, 5 bus; lưu 'rotunda-audio-v1' ----------
  const aud = el('section', { class: 'hp-audio', 'aria-label': 'Âm thanh' }, '<h3 class="hp-group-title">Âm thanh</h3>');
  const slider = (key, label) => {
    const id = `vol-${key}`, r = el('div', { class: 'hp-vol' });
    r.innerHTML = `<label for="${id}">${label}</label><input type="range" id="${id}" min="0" max="100" step="5" class="hp-range"><output for="${id}"></output>`;
    const inp = r.querySelector('input'), out = r.querySelector('output');
    const sync = () => { const v = Math.round(audio.prefs[key] * 100); inp.value = String(v); out.textContent = `${v}%`; inp.setAttribute('aria-valuetext', `${v}%`); };
    inp.oninput = () => { audio.set(key, Number(inp.value) / 100); sync(); };
    r.sync = sync; sync(); return r;
  };
  const sliders = [['master', 'Tổng'], ['bgm', 'Nhạc nền'], ['ui', 'Hiệu ứng giao diện'], ['narration', 'Thuyết minh'], ['env', 'Môi trường']].filter(([k]) => k !== 'ui' || UI_SFX_ENABLED).map(([k, l]) => slider(k, l));
  aud.append(...sliders);
  const muteChk = check('prefMute', audio.prefs.muted), hoverChk = check('prefHoverSfx', audio.prefs.hover);
  aud.append(row('Tắt toàn bộ âm thanh', 'Giữ nguyên mức âm lượng đã chỉnh.', muteChk));
  if (officialSfx('hover')) aud.append(row('Âm thanh khi rê chuột', 'Tiếng gõ nhẹ khi rê lên nút (có giãn cách).', hoverChk)); // bộ 10 SFX chính thức không có âm rê chuột -> ẩn tuỳ chọn
  const resetAud = el('button', { type: 'button', class: 'hp-btn-ghost', id: 'audioReset' }, 'Khôi phục mặc định');
  const syncAudio = () => { sliders.forEach((s) => s.sync()); muteChk.checked = !!audio.prefs.muted; hoverChk.checked = !!audio.prefs.hover; };
  muteChk.onchange = () => audio.set('muted', muteChk.checked); hoverChk.onchange = () => audio.set('hover', hoverChk.checked);
  resetAud.onclick = () => { audio.reset(); syncAudio(); };
  aud.append(resetAud, el('p', { class: 'hp-audio-note' }, `Mặc định: Tổng ${AUDIO_DEFAULTS.master * 100}% · Nhạc nền ${AUDIO_DEFAULTS.bgm * 100}% · Giao diện ${AUDIO_DEFAULTS.ui * 100}% · Thuyết minh ${AUDIO_DEFAULTS.narration * 100}% · Môi trường ${AUDIO_DEFAULTS.env * 100}%. Âm thanh bắt đầu sau thao tác đầu tiên của bạn (chính sách trình duyệt).`));
  body.append(aud);
  body.append(row('Thông số hiệu năng', 'FPS và số tam giác (dành cho giáo viên/kỹ thuật).', metricChk));
  const engine = $('engineStatus');
  const sys = el('div', { class: 'hp-set-row hp-set-sys' }, '<div><b>Trạng thái đồ hoạ</b></div>');
  if (engine) { engine.classList.add('hp-engine'); sys.append(engine); }
  body.append(sys);
  body.append(el('div', { class: 'hp-keys' }, '<h3 class="hp-group-title">Điều khiển</h3><dl><dt>Click sàn</dt><dd>Đi đến điểm đã chọn</dd><dt>W A S D · mũi tên</dt><dd>Di chuyển</dd><dt>Kéo chuột</dt><dd>Nhìn quanh</dd><dt>E</dt><dd>Tương tác với điểm đang nhìn</dd><dt>M</dt><dd>Mở menu chọn phòng</dd><dt>L</dt><dd>Bật/tắt đèn chiếu</dd><dt>O</dt><dd>Mở/đóng giếng trời</dd><dt>F3</dt><dd>Thông số kỹ thuật</dd><dt>Esc</dt><dd>Đóng bảng đang mở</dd></dl>'));
  set.append(body);
  // Ngăn Thiết lập nằm ở <body> (không trong .layout cố định) để mở được cả trên sổ tay (#mainMenu z 45).
  document.body.append(set);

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
  const nativeFs = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen); // không hỗ trợ -> chế độ toàn khung nhìn (ẩn HUD)
  const roomsBtn = el('button', { type: 'button', id: 'roomsToggle', class: 'hp-icon-btn', 'aria-controls': 'roomMenu', 'aria-expanded': 'false', title: 'Chọn phòng (M)', 'aria-label': 'Chọn phòng', 'aria-keyshortcuts': 'M' }, svg('rooms'));
  // Công tắc ánh sáng (02/12 đợt 2): đèn chiếu (L) và giếng trời (O) — trạng thái dùng chung sảnh + phòng.
  const spotBtn = el('button', { type: 'button', id: 'spotsToggle', class: 'hp-icon-btn hp-light-btn', title: 'Đèn chiếu (L)', 'aria-label': 'Đèn chiếu', 'aria-keyshortcuts': 'L' }, svg('spot'));
  const skyBtn = el('button', { type: 'button', id: 'skylightToggle', class: 'hp-icon-btn hp-light-btn', title: 'Giếng trời (O)', 'aria-label': 'Giếng trời', 'aria-keyshortcuts': 'O' }, svg('sky'));
  spotBtn.onclick = () => lightSwitch.toggle('spots');
  skyBtn.onclick = () => lightSwitch.toggle('skylight');
  syncLights(lightSwitch.state); lightSwitch.on(syncLights);
  if (metric) right.append(metric);
  top.prepend(left); top.append(right);
  // ---------- Thanh công cụ trái (Master Directive mục 9): biểu tượng + tên truy cập + tooltip, thu gọn được ----------
  const rail = buildRail(stage, prefs, { roomsBtn, roomBtn, spotBtn, skyBtn, setBtn, fsBtn }, tools);
  header.hidden = true; header.classList.add('hp-legacy-header');

  // ---------- Bản đồ bảo tàng: thu gọn được ----------
  const map = stage.querySelector('.map');
  if (map) {
    map.id = 'museumMap';
    const eb = map.querySelector('.eyebrow'); if (eb) eb.remove();
    const mh = el('button', { type: 'button', class: 'hp-map-head', id: 'mapToggle', 'aria-controls': 'mapSvg', 'aria-expanded': String(prefs.map), title: 'Bản đồ bảo tàng' }, `${svg('map')}<span class="hp-map-full">Bản đồ bảo tàng</span><span class="hp-map-short">Bản đồ</span>${svg('chevron')}`);
    map.prepend(mh);
    // Chú giải bản vẽ: hình dạng + chữ, không chỉ màu (WP-G §12).
    map.append(el('ul', { class: 'hp-map-legend', 'aria-label': 'Chú giải bản đồ' },
      '<li><i class="lg-you" aria-hidden="true"></i>Bạn</li><li><i class="lg-door" aria-hidden="true"></i>Cổng</li>'
      + '<li><i class="lg-visited" aria-hidden="true"></i>Đã ghé</li><li><i class="lg-done" aria-hidden="true">✓</i>Đã đạt</li>'));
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
    rail.add('Không gian', [[$('homeBtn'), 'home', 'Về sảnh trung tâm']], 0);
    rail.add('Di chuyển', [[$('freeBtn'), 'walk', 'Khám phá tự do'], [$('lockBtn'), 'mouse', 'Điều khiển chuột FPS (Esc để trả chuột)'], [$('resetBtn'), 'recenter', 'Về vị trí đứng ban đầu']], 1);
    rail.add('Thuyết minh', [[$('guideBtn'), 'narrate', 'Tham quan có thuyết minh'], [prev, 'prev', 'Điểm dừng trước'], [next, 'next', 'Điểm dừng tiếp theo'], [listen, 'speaker', 'Đọc to lời thuyết minh']], 2);
    const sx = $('scaleExit'); if (sx) { sx.classList.add('hp-scale-exit'); stage.append(sx); } // lối thoát so sánh tỉ lệ = hành động ngữ cảnh duy nhất khi hiện
    ctl.classList.add('hp-ctl-empty'); void grp;
  }
  buildCorners(stage);

  // ---------- Hành vi mở/đóng ----------
  const scrim = el('div', { class: 'hp-scrim', hidden: true });
  // Lớp mờ phải nằm CÙNG ngữ cảnh xếp lớp với ngăn trái (.layout là position:fixed) — nếu ở <body> nó che mất menu.
  (nav.parentElement || document.body).append(scrim);
  // ---------- Menu chọn phòng (5.3): lớp phủ lưới 12 không gian, mở được ở sảnh và trong phòng (nút ▦ hoặc phím M) ----------
  const rooms = buildRoomMenu();
  document.body.append(rooms.el);
  const drawers = { nav: [nav, navBtn], room: [room, roomBtn], settings: [set, setBtn], rooms: [rooms.el, roomsBtn] };
  let open = null, lastOpen = null;
  const focusView = () => { const c = $('threeview') || $('view'); try { c?.focus({ preventScroll: true }); } catch { /* bỏ qua */ } };
  const apply = () => {
    for (const [k, [d, b]] of Object.entries(drawers)) {
      const on = open === k;
      d.classList.toggle('open', on); d.inert = !on; d.setAttribute('aria-hidden', String(!on));
      b.setAttribute('aria-expanded', String(on)); b.classList.toggle('active', on);
    }
    scrim.hidden = open !== 'nav' && open !== 'rooms';
    if (open !== lastOpen) { dispatchEvent(new CustomEvent('rotunda:panel', { detail: { open: !!open, which: open || lastOpen } })); lastOpen = open; }
    if (open === 'rooms') rooms.refresh();
    document.body.dataset.drawer = open || '';
  };
  const show = (k) => { open = open === k ? null : k; apply(); if (open === 'rooms') rooms.focusCurrent(); else if (open) drawers[open][0].querySelector('.hp-drawer-head button')?.focus({ preventScroll: true }); else focusView(); };
  const close = (refocus = true) => { if (!open) return false; open = null; apply(); if (refocus && !$('dialog')?.classList.contains('open')) focusView(); return true; };
  roomsBtn.onclick = () => show('rooms'); rooms.onClose = () => close(); rooms.onPick = () => close(false);
  navBtn.onclick = () => show('nav'); roomBtn.onclick = () => show('room'); setBtn.onclick = () => show('settings');
  navHead.b.onclick = () => close(); roomHead.b.onclick = () => close(); setHead.b.onclick = () => close(); scrim.onclick = () => close();
  // Chọn phòng / mở PaleoDex / Di sản từ menu -> tự đóng menu để trả không gian 3D.
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.hp-drawer-head')) return;
    if (b.dataset.drawer) { setTimeout(() => show(b.dataset.drawer), 0); return; } // chuyển thẳng sang ngăn/lớp phủ khác
    setTimeout(() => close(), 0);
  });
  // Bấm vào không gian 3D đóng ngăn kéo (không chặn thao tác).
  stage.addEventListener('pointerdown', (e) => { if (open && e.target.tagName === 'CANVAS') close(false); }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('dialog')?.classList.contains('open') || document.querySelector('#loadingScreen.open')) return;
    if (close()) { e.stopPropagation(); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    if ((e.key === 'm' || e.key === 'M') && !blockedUi()) { e.preventDefault(); show('rooms'); }
    if (e.key === 'F3') { e.preventDefault(); debug.toggle(); }
    if ((e.key === 'l' || e.key === 'L') && !blockedUi()) { e.preventDefault(); lightSwitch.toggle('spots'); }
    if ((e.key === 'o' || e.key === 'O') && !blockedUi()) { e.preventDefault(); lightSwitch.toggle('skylight'); }
  });
  const blockedUi = () => $('dialog')?.classList.contains('open') || document.querySelector('#loadingScreen.open, #lobby.open') || ($('mainMenu') && !$('mainMenu').hidden);
  const debug = buildDebugPanel(stage);
  apply();

  // Tuỳ chọn hiển thị
  const applyPrefs = () => {
    document.body.classList.toggle('hp-show-metric', !!prefs.metric);
    map?.classList.toggle('collapsed', !prefs.map);
    $('mapToggle')?.setAttribute('aria-expanded', String(!!prefs.map));
    metricChk.checked = !!prefs.metric; mapChk.checked = !!prefs.map; labelChk.checked = !!prefs.labels;
    document.body.classList.toggle('hp-show-labels', !!prefs.labels);
  };
  metricChk.onchange = () => { prefs.metric = metricChk.checked; savePrefs(prefs); applyPrefs(); };
  mapChk.onchange = () => { prefs.map = mapChk.checked; savePrefs(prefs); applyPrefs(); };
  labelChk.onchange = () => { prefs.labels = labelChk.checked; savePrefs(prefs); applyPrefs(); };
  $('mapToggle')?.addEventListener('click', () => { prefs.map = !prefs.map; savePrefs(prefs); applyPrefs(); });
  applyPrefs();

  // Toàn màn hình (chỉ một vị trí: thanh công cụ trên phải)
  // Native Fullscreen API trên <html>: không reload cảnh, không đổi camera, không chạm nhạc nền; khung 3D tự đổi cỡ
  // theo clientWidth/Height ở vòng render V5 (không cần dựng lại). Không hỗ trợ/bị từ chối -> toàn khung nhìn (ẩn HUD, Esc để thoát).
  let pseudoFs = false;
  const setPseudo = (on) => { pseudoFs = on; document.body.classList.toggle('hp-viewport-fs', on); syncFs(); dispatchEvent(new Event('resize')); };
  fsBtn.onclick = async () => {
    if (pseudoFs) return setPseudo(false);
    if (!nativeFs) return setPseudo(true);
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); }
    catch { setPseudo(true); }
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pseudoFs) { setPseudo(false); e.stopPropagation(); } }, true);
  const syncFs = () => {
    const on = !!document.fullscreenElement || pseudoFs;
    fsBtn.innerHTML = svg(on ? 'shrink' : 'expand'); fsBtn.setAttribute('aria-pressed', String(on));
    fsBtn.dataset.tip = on ? 'Thoát toàn màn hình' : 'Toàn màn hình'; fsBtn.setAttribute('aria-label', fsBtn.dataset.tip);
    fsState.changes++;
  };
  const fsState = { changes: 0, native: nativeFs };
  document.addEventListener('fullscreenchange', syncFs);

  // Final Delta (mục 12): không còn nhãn nổi trong cảnh 3D. Một THẺ NGỮ CẢNH duy nhất cho điểm tương tác gần tâm nhìn
  // (trong tầm vài mét) — giữ nguyên hành động của hotspot V5 (mở hiện vật, vào/ra phòng, thước phim, sổ giám định).
  const ctx = el('div', { class: 'hp-context', role: 'status', 'aria-live': 'polite', hidden: true });
  ctx.innerHTML = '<span class="hp-context-kind"></span><b class="hp-context-title"></b><button type="button" class="hp-context-go"><span>Xem</span><kbd>E</kbd></button>';
  stage.append(ctx);
  const kindOf = (t) => (/^→/.test(t) ? ['Cổng phòng', 'Vào phòng'] : /^←/.test(t) ? ['Lối ra', 'Về sảnh'] : /^⎋/.test(t) ? ['Cổng chính', 'Mở'] : /^▶/.test(t) ? ['Thước phim', 'Xem'] : /^✎/.test(t) ? ['Sổ giám định', 'Mở sổ']
    : /^Xương/.test(t) ? ['Bộ xương', 'Xem'] : /^Phục dựng/.test(t) ? ['Phục dựng', 'Xem'] : /^Mẫu/.test(t) ? ['Mẫu vật', 'Xem'] : ['Hiện vật', 'Xem']);
  const clean = (t) => t.replace(/^[→←⎋▶✎◇\s]+/, '').replace(/^(Xương|Phục dựng|Mẫu)\s*·\s*/, '').replace(/^\d{2}\s+/, (m) => m.trim() + ' · ');
  let target = null;
  const blocked = () => $('dialog')?.classList.contains('open') || document.querySelector('#loadingScreen.open, #lobby.open') || !document.querySelector('#mainMenu')?.hidden && document.querySelector('#mainMenu')?.offsetParent;
  const pick = () => {
    if (blocked()) return null;
    const r = stage.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.55;
    let best = null, bestScore = Infinity;
    const maxD = (window.rotundaDiagnostics?.().zone ?? 0) === 0 ? 12.5 : 9.5; // sảnh rộng hơn phòng
    for (const h of document.querySelectorAll('#hotspots .hotspot')) {
      if (h.style.display === 'none') continue;
      const d = parseFloat(h.dataset.d || '99'), x = parseFloat(h.style.left), y = parseFloat(h.style.top);
      if (!(d <= maxD) || !Number.isFinite(x)) continue;
      const off = Math.hypot(r.left + x - cx, r.top + y - cy) / r.width;
      if (off > 0.36) continue;
      const score = off + d / 30;
      if (score < bestScore) { bestScore = score; best = h; }
    }
    return best;
  };
  const tick = () => {
    const h = pick();
    if (h !== target) {
      target = h;
      if (h) {
        const [kind, verb] = kindOf(h.textContent);
        ctx.querySelector('.hp-context-kind').textContent = kind;
        ctx.querySelector('.hp-context-title').textContent = clean(h.textContent);
        ctx.querySelector('.hp-context-go span').textContent = verb;
      }
      ctx.hidden = !h;
    }
  };
  setInterval(tick, 160);
  const activate = () => { if (target && document.body.contains(target)) { target.click(); target = null; ctx.hidden = true; } };
  ctx.querySelector('.hp-context-go').addEventListener('click', activate);
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey && !e.altKey && !ctx.hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { e.preventDefault(); activate(); }
  });

  window.rotundaHud = () => ({ debug: debug.visible(), roomMenu: rooms.info(), open, prefs: { ...prefs }, fullscreen: !!document.fullscreenElement, viewportFs: pseudoFs, fsNative: nativeFs, fsChanges: fsState.changes, context: ctx.hidden ? null : { kind: ctx.querySelector('.hp-context-kind').textContent, title: ctx.querySelector('.hp-context-title').textContent } });
}

/**
 * Thanh công cụ trái (mục 9). Nút V5 giữ nguyên id + handler; chỉ đổi hình thức sang biểu tượng. Chữ V5 gốc vẫn nằm trong
 * <span class="hp-vh"> (đọc được, kiểm thử tìm được); tên truy cập = aria-label mô tả; tooltip = data-tip (hover + focus).
 */
function buildRail(stage, prefs, b, oldToolbar) {
  const rail = el('nav', { id: 'hudRail', class: 'hp-rail', 'aria-label': 'Thanh công cụ' });
  const toggle = el('button', { type: 'button', id: 'railToggle', class: 'hp-icon-btn hp-rail-toggle', 'aria-controls': 'hudRailItems', 'aria-label': 'Thu gọn thanh công cụ', 'data-tip': 'Thu gọn thanh công cụ' }, svg('rail'));
  const items = el('div', { id: 'hudRailItems', class: 'hp-rail-items', role: 'toolbar', 'aria-orientation': 'vertical', 'aria-label': 'Công cụ tham quan' });
  rail.append(toggle, items); stage.append(rail);
  oldToolbar?.remove();
  const sections = [];
  const section = (i, name) => {
    if (!sections[i]) { sections[i] = el('div', { class: 'hp-rail-group', role: 'group', 'aria-label': name }); }
    items.replaceChildren(...sections.filter(Boolean)); return sections[i];
  };
  const iconify = (btn, icon, label) => {
    if (!btn) return;
    btn.classList.add('hp-icon-btn', 'hp-rail-btn');
    if (btn.title && !btn.dataset.tip) btn.dataset.tip = btn.title;
    if (!btn.dataset.tip) btn.dataset.tip = label;
    btn.removeAttribute('title');
    btn.setAttribute('aria-label', label);
    if (btn.querySelector('svg.hp-icon')) return;
    const render = () => {
      const raw = btn.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim();
      btn.innerHTML = `${svg(icon)}<span class="hp-vh">${raw || label}</span>`;
    };
    render();
    // V5 có thể ghi lại textContent (vd. nút chuột FPS) -> vẽ lại biểu tượng, giữ chữ mới trong nhãn ẩn.
    new MutationObserver(() => { if (!btn.querySelector('svg.hp-icon')) render(); }).observe(btn, { childList: true, characterData: true, subtree: true });
  };
  const add = (name, list, i) => {
    const g = section(i, name);
    for (const [btn, icon, label] of list) {
      if (!btn) continue;
      iconify(btn, icon, label);
      if (icon === 'prev' || icon === 'next') { // điểm dừng trước/sau: bay ra cạnh nút thuyết minh, chỉ hiện khi đang thuyết minh
        let fly = g.querySelector('.hp-rail-fly');
        if (!fly) { fly = el('div', { class: 'hp-rail-fly', role: 'group', 'aria-label': 'Điểm dừng thuyết minh' }); const gb = g.querySelector('#guideBtn'); if (gb) gb.after(fly); else g.append(fly); }
        fly.append(btn); continue;
      }
      g.append(btn);
    }
  };
  add('Không gian', [[b.roomsBtn, 'rooms', 'Chọn phòng'], [b.roomBtn, 'info', 'Hồ sơ phòng']], 0);
  add('Hiển thị', [[b.spotBtn, 'spot', 'Đèn chiếu'], [b.skyBtn, 'sky', 'Giếng trời'], [b.setBtn, 'settings', 'Thiết lập'], [b.fsBtn, 'expand', 'Toàn màn hình']], 3);
  const apply = () => {
    const c = !!prefs.railCollapsed;
    rail.classList.toggle('collapsed', c); items.inert = c;
    toggle.setAttribute('aria-expanded', String(!c));
    const t = c ? 'Mở thanh công cụ' : 'Thu gọn thanh công cụ'; toggle.setAttribute('aria-label', t); toggle.dataset.tip = t;
  };
  if (prefs.railCollapsed === undefined) prefs.railCollapsed = innerWidth < 760;
  toggle.onclick = () => { prefs.railCollapsed = !prefs.railCollapsed; savePrefs(prefs); apply(); };
  apply();
  // Đang thuyết minh -> hiện nút điểm dừng trước/sau (theo lớp .active mà V5 đặt cho #guideBtn).
  const gb = $('guideBtn');
  if (gb) new MutationObserver(() => document.body.classList.toggle('hp-guiding', gb.classList.contains('active'))).observe(gb, { attributes: true, attributeFilter: ['class'] });
  return { el: rail, add };
}

/**
 * Góc dưới trái: lối tắt Bảo tàng của tôi (V2.0 mục 30) — THAY chip tiến độ Legacy cũ, không thêm thanh tiến độ thứ hai.
 * n/12 = số hồ sơ giám định đã đạt (cùng nguồn `saved` với kỷ vật và mảnh xương), không tính phòng đã ghé.
 * Góc dưới phải: sổ tay + trợ giúp. Lời nhắc "khám phá tự do" tự ẩn sau vài giây.
 */
const SEEN_KEY = 'rotunda-hud-museum-seen'; // số hồ sơ đạt lúc học sinh mở My Museum gần nhất (chỉ để đánh dấu "có thành quả mới")
function buildCorners(stage) {
  const prog = el('button', { type: 'button', id: 'hudMuseum', class: 'hp-progress-chip hp-museum-chip', 'aria-label': 'Bảo tàng của tôi — My Museum: 0/12 hồ sơ giám định đạt', 'data-tip': 'Bảo tàng của tôi — My Museum' },
    `${svg('landmark')}<span class="hp-progress-text"><b>Bảo tàng của tôi</b><small id="hudMuseumText">0/12 hồ sơ đạt</small></span><span class="hp-progress-bar" aria-hidden="true"><i></i></span><span class="hp-new-dot" aria-hidden="true"></span>`);
  const seenCount = () => { try { return Number(localStorage.getItem(SEEN_KEY)) || 0; } catch { return 0; } };
  prog.onclick = () => {
    const n = window.rotundaLearning?.data?.().completed ?? 0;
    try { localStorage.setItem(SEEN_KEY, String(n)); } catch { /* bỏ qua */ }
    prog.classList.remove('has-new');
    openMuseum('overview');
  };
  const help = el('div', { class: 'hp-corner-right', role: 'group', 'aria-label': 'Sổ tay và trợ giúp' });
  const book = el('button', { type: 'button', id: 'hudNotebook', class: 'hp-icon-btn hp-corner-btn', 'aria-label': 'Sổ giám định cổ sinh', 'data-tip': 'Sổ giám định cổ sinh' }, `${svg('notebook')}<span>Sổ tay</span>`);
  const hlp = el('button', { type: 'button', id: 'hudHelp', class: 'hp-icon-btn', 'aria-label': 'Trợ giúp điều khiển', 'data-tip': 'Trợ giúp điều khiển', 'aria-keyshortcuts': 'H' }, svg('help'));
  book.onclick = () => openLearning('fieldbook');
  hlp.onclick = () => window.rotundaLearning?.dialog('Trợ giúp điều khiển', document.querySelector('.hp-keys')?.outerHTML || '');
  help.append(book, hlp);
  stage.append(prog, help);
  const sub = stage.querySelector('.subtitle');
  let key = '', at = 0;
  const tick = () => {
    const d = window.rotundaLearning?.data?.();
    if (d) {
      const n = d.completed ?? Object.values(d.saved || {}).filter(Boolean).length;
      const t = `${n}/12 hồ sơ đạt`, fresh = n > seenCount();
      const txt = $('hudMuseumText'); if (txt && txt.textContent !== t) { txt.textContent = t; prog.querySelector('.hp-progress-bar i').style.width = `${(n / 12) * 100}%`; }
      // Đánh dấu nhẹ khi vừa đạt hồ sơ mới (chấm tĩnh, không nhấp nháy, không âm thanh); mất khi mở My Museum.
      if (prog.classList.contains('has-new') !== fresh) prog.classList.toggle('has-new', fresh);
      const al = `Bảo tàng của tôi — My Museum: ${t}${fresh ? ', có thành quả mới' : ''}`; if (prog.getAttribute('aria-label') !== al) prog.setAttribute('aria-label', al);
    }
    if (sub) {
      const k = sub.textContent + '|' + (window.rotundaDiagnostics?.().zone ?? '');
      const hidden = document.querySelector('#loadingScreen.open, #lobby.open') || ($('mainMenu') && !$('mainMenu').hidden);
      if (k !== key || hidden) { key = k; at = performance.now(); } // đếm lại khi vào cảnh / đổi lời nhắc
      const guiding = document.body.classList.contains('hp-guiding');
      sub.classList.toggle('hp-faded', !guiding && performance.now() - at > 7000);
    }
  };
  setInterval(tick, 600); tick();
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')
      && !$('dialog')?.classList.contains('open') && !document.querySelector('#loadingScreen.open, #lobby.open')) { e.preventDefault(); hlp.click(); }
  });
}

/** Lưới 12 không gian (sảnh + 11 phòng). Dữ liệu đọc từ danh sách phòng V5 (#roomList [data-room]) — cùng nguồn, cùng handler. */
function buildRoomMenu() {
  const wrap = el('section', { id: 'roomMenu', class: 'hp-roommenu', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'roomMenuTitle' });
  wrap.innerHTML = `<header class="hp-roommenu-head"><div><div class="hp-kicker">Mục lục hành trình</div><h2 id="roomMenuTitle" class="hp-drawer-title">Chọn không gian</h2></div>
    <p class="hp-roommenu-hint"><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> chọn · <kbd>Enter</kbd> đi tới · <kbd>Esc</kbd> đóng</p>
    <button type="button" class="hp-icon-btn" aria-label="Đóng">${svg('close')}</button></header><ol class="hp-roommenu-grid" role="list"></ol>`;
  const grid = wrap.querySelector('ol');
  const api = { el: wrap, onClose: null, onPick: null };
  wrap.querySelector('.hp-roommenu-head button').onclick = () => api.onClose?.();
  const thumb = (n) => {
    if (!n) return new URL('./img/menu-hall.jpg', import.meta.url).href;
    const id = String(n).padStart(2, '0'), rec = assets.byId?.get(`MU-${id}`);
    return rec?.path || '';
  };
  const cards = () => [...grid.querySelectorAll('button')];
  api.refresh = () => {
    const src = [...document.querySelectorAll('#roomList [data-room]')];
    grid.innerHTML = '';
    for (const b of src) {
      const n = Number(b.dataset.room), title = b.querySelector('b')?.textContent || '', sub = b.querySelector('small')?.textContent || '';
      const cur = b.classList.contains('active'), done = /✓/.test(b.textContent);
      const li = el('li');
      const c = el('button', { type: 'button', class: `hp-room-card${cur ? ' current' : ''}${done ? ' done' : ''}`, 'data-go': String(n), 'aria-current': cur ? 'location' : 'false' });
      const url = thumb(n);
      c.innerHTML = `<span class="hp-room-thumb"${url ? ` style="background-image:url('${url}')"` : ''}></span><span class="hp-room-num">${n ? String(n).padStart(2, '0') : 'Sảnh'}</span>
        <span class="hp-room-text"><b>${title}</b><small>${sub}</small></span>${cur ? '<em class="hp-room-badge">Đang ở đây</em>' : done ? '<em class="hp-room-badge ok">✓ Đã giám định</em>' : ''}`;
      c.setAttribute('aria-label', `${n ? 'Phòng ' + String(n).padStart(2, '0') : 'Sảnh'}: ${title}${cur ? ' (đang ở đây)' : ''}${done ? ', đã giám định' : ''}`);
      c.onclick = () => { api.onPick?.(); if (!cur) document.querySelector(`#roomList [data-room="${n}"]`)?.click(); };
      li.append(c); grid.append(li);
    }
  };
  api.focusCurrent = () => { (grid.querySelector('.current') || cards()[0])?.focus({ preventScroll: true }); };
  // Bắt ở pha capture trên document: phím mũi tên/Enter thuộc menu khi menu mở (không để điều khiển đi bộ V5 nuốt mất).
  document.addEventListener('keydown', (e) => {
    if (!wrap.classList.contains('open')) return;
    if (/^(Arrow|Home$|End$|Enter$| $)/.test(e.key) || /^[wasdWASD]$/.test(e.key)) e.stopImmediatePropagation();
    if (e.key === 'Enter' || e.key === ' ') { if (document.activeElement?.closest?.('.hp-room-card')) { e.preventDefault(); document.activeElement.click(); } return; }
    const list = cards(), i = list.indexOf(document.activeElement); if (i < 0) return;
    const cols = Math.max(1, Math.round(grid.clientWidth / (list[0].getBoundingClientRect().width || 1)));
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: list.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault(); list[Math.max(0, Math.min(list.length - 1, to))].focus();
  }, true);
  api.info = () => ({ open: wrap.classList.contains('open'), cards: cards().length, current: grid.querySelector('.current')?.dataset.go ?? null });
  return api;
}

/** Bảng gỡ lỗi F3 (12): FPS, thời gian khung hình, draw call, tam giác, DPR, độ phân giải render, render scale, preset, số đèn. */
function buildDebugPanel(stage) {
  const box = el('aside', { id: 'hpDebug', class: 'hp-debug', 'aria-label': 'Thông số kỹ thuật (F3)', hidden: true });
  stage.append(box);
  let on = false, last = performance.now(), frames = 0, fps = 0, ft = 0, raf = 0, iv = 0;
  const loop = (t) => { frames++; const dt = t - last; if (dt >= 500) { fps = (frames * 1000) / dt; ft = dt / frames; frames = 0; last = t; } raf = requestAnimationFrame(loop); };
  const draw = () => {
    const p = window.rotundaPerf?.() || {};
    const rows = [['FPS', fps.toFixed(1)], ['Khung hình', `${ft.toFixed(1)} ms`], ['Draw call', p.calls ?? '–'], ['Tam giác', p.triangles != null ? p.triangles.toLocaleString('vi-VN') : '–'],
      ['Texture / geometry', p.textures != null ? `${p.textures} / ${p.geometries}` : '–'], ['Shader program', p.programs ?? '–'], ['Bộ nhớ JS', performance.memory ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : '–'],
      ['DPR thiết bị', p.dpr ?? window.devicePixelRatio], ['Render scale', p.renderScale ?? p.pixelRatio ?? '–'], ['Độ phân giải 3D', p.size ? `${p.size[0]}×${p.size[1]}` : '–'], ['Khung CSS', p.cssSize ? `${p.cssSize[0]}×${p.cssSize[1]}` : '–'],
      ['Preset đồ hoạ', p.tier ?? '–'], ['Nguồn sáng', p.lights ?? '–'], ['Không gian', p.zone === 0 ? 'Sảnh' : p.zone != null ? `Phòng ${String(p.zone).padStart(2, '0')}` : '–']];
    box.innerHTML = `<h3>Thông số · F3</h3><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    box.dataset.fps = fps.toFixed(1);
  };
  return {
    toggle() { on = !on; box.hidden = !on; if (on) { last = performance.now(); frames = 0; raf = requestAnimationFrame(loop); iv = setInterval(draw, 500); draw(); } else { cancelAnimationFrame(raf); clearInterval(iv); } },
    visible: () => on,
  };
}
