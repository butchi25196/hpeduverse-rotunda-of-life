// Phase 1 · Kiến trúc thông tin bốn nhóm (02/12 đợt 3): KHÁM PHÁ · HỌC TẬP · BẢO TÀNG CỦA TÔI · THIẾT LẬP.
// Đây chỉ là LỚP HIỂN THỊ: dữ liệu và hành động đều lấy từ cầu nối V5 `window.rotundaLearning` (tiến độ thật, key
// 'rotunda-learning-*' giữ nguyên), hộp thoại dùng đúng #dialog của V5, kiểu dùng token trong theme.css.
// Không có dữ liệu giả: mục nào chưa có nội dung ghi rõ Phase 2 / Phase 3.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => String(n).padStart(2, '0');
const L = () => window.rotundaLearning;
import { TREX_PARTS, TREX_SKELETON } from '../data/rewards.js';
import { runAssembly, legacyState } from './LegacyAssembly.js';

export const LEARNING_TABS = [
  ['journey', 'Hành trình khám phá'], ['science', 'Kiến thức khoa học'], ['fieldbook', 'Sổ giám định cổ sinh'],
  ['echoes', 'Thước phim quá khứ'], ['diary', 'Nhật ký khám phá'], ['progress', 'Tiến độ học tập'],
];
export const MUSEUM_TABS = [
  ['collection', 'Bộ sưu tập hiện vật'], ['legacy', 'Legacy of Life'], ['trex', 'Phục dựng T. rex'],
  ['achievements', 'Thành tựu'], ['certificate', 'Chứng nhận'],
];

/** Mỗi không gian 0..11 với số liệu thật. */
function spaces(d) {
  return Array.from({ length: 12 }, (_, i) => {
    const r = i ? d.rooms[i - 1] : null, list = d.species.filter((s) => s.room === i);
    return {
      i, code: num(i), title: r ? r.title : 'Sảnh Dòng thời gian', date: r ? r.date : 'Rotunda · 540 triệu năm sự sống',
      tag: r?.tag || '', fact: r ? r.fact : 'Sảnh trung tâm dưới mái vòm: bộ xương Brachiosaurus và bản đồ dòng thời gian dẫn tới 11 cổng.',
      list, seen: list.filter((s) => d.seen[s.id]).length, passed: !!d.saved[i], best: d.best[i] ?? null, bank: d.bank[i] || 0,
      video: d.videos[i] || null, watched: !!d.videoRead[i],
    };
  });
}
const status = (kind, text) => `<span class="hp-stamp hp-stamp-${kind}">${esc(text)}</span>`;
const PHASE = { 2: status('phase', 'Phase 2'), 3: status('phase', 'Phase 3') };
const bar = (n, total, label) => `<span class="hp-meter" role="img" aria-label="${esc(label || `${n} trên ${total}`)}"><i style="width:${total ? Math.round((n / total) * 100) : 0}%"></i></span>`;

// ---------------- HỌC TẬP ----------------
const learningView = {
  journey(d) {
    const sp = spaces(d);
    return `<p class="hp-lead">Mười hai không gian theo trình tự thời gian địa chất. Mỗi không gian hoàn tất khi bạn đạt từ 8/10 trong sổ giám định.</p>
    <ol class="hp-ledger">${sp.map((s) => `<li class="hp-ledger-row${s.passed ? ' is-done' : ''}">
      <span class="hp-acc">${s.code}</span>
      <div class="hp-ledger-main"><b>${esc(s.title)}</b><small>${esc(s.date)}</small></div>
      <div class="hp-ledger-meter">${bar(s.seen, s.list.length, `${s.seen} trên ${s.list.length} hồ sơ đã mở`)}<small>${s.seen}/${s.list.length} hồ sơ</small></div>
      ${s.passed ? status('ok', 'Đã giám định') : status('todo', 'Chưa giám định')}
      <button type="button" class="hp-row-btn" data-go="${s.i}">${s.i ? 'Đến phòng' : 'Đến sảnh'}</button></li>`).join('')}</ol>`;
  },
  science(d) {
    const sp = spaces(d);
    return `<p class="hp-lead">Tóm tắt khoa học của từng không gian, trích từ dữ liệu hiện có. Bài đọc đầy đủ, nguồn trích dẫn và hình minh họa từng phòng thuộc ${PHASE[2]}.</p>
    <div class="hp-folio">${sp.map((s) => `<article class="hp-folio-item"><header><span class="hp-acc">${s.code}</span><div><b>${esc(s.title)}</b><small>${esc(s.date)}</small></div></header>
      ${s.tag ? `<p class="hp-folio-tag">${esc(s.tag)}</p>` : ''}<p>${esc(s.fact)}</p></article>`).join('')}</div>`;
  },
  fieldbook(d) {
    const sp = spaces(d), total = sp.reduce((n, s) => n + s.bank, 0);
    return `<p class="hp-lead">Ngân hàng ${total} câu hỏi (${sp.length} bộ). Mỗi lượt 10 câu: 4 nhận biết, 4 thông hiểu, 2 vận dụng. Đạt từ 8/10 để mở khóa hiện vật Legacy of Life của không gian đó.</p>
    <ol class="hp-ledger">${sp.map((s) => `<li class="hp-ledger-row${s.passed ? ' is-done' : ''}"><span class="hp-acc">${s.code}</span>
      <div class="hp-ledger-main"><b>${esc(s.title)}</b><small>${s.bank} câu trong ngân hàng</small></div>
      <div class="hp-score">${s.best === null ? '<small>Chưa làm</small>' : `<b>${s.best}</b><small>/10 cao nhất</small>`}</div>
      ${s.passed ? status('ok', 'Đạt') : status('todo', 'Chưa đạt')}
      <button type="button" class="hp-row-btn" data-quiz="${s.i}">${s.best === null ? 'Mở sổ' : 'Làm lại'}</button></li>`).join('')}</ol>`;
  },
  echoes(d) {
    const sp = spaces(d).slice(1), linked = sp.filter((s) => s.video).length;
    return `<p class="hp-lead">Mỗi phòng có một thước phim tư liệu. Hiện chưa có video MP4 nội bộ; bạn có thể gắn video YouTube có quyền nhúng trong từng phòng. Bộ phim chính thức thuộc ${PHASE[2]}.</p>
    <p class="hp-meta-line">${linked}/11 phòng đã gắn video · ${sp.filter((s) => s.watched).length}/11 phòng đã xem phim hoặc đọc tóm tắt</p>
    <ol class="hp-ledger">${sp.map((s) => `<li class="hp-ledger-row"><span class="hp-acc">${s.code}</span>
      <div class="hp-ledger-main"><b>${esc(s.title)}</b><small>${esc(s.date)}</small></div>
      ${s.video ? status('ok', 'Đã gắn video') : status('todo', 'Chưa có video')}
      <button type="button" class="hp-row-btn" data-video="${s.i}">Mở trong phòng</button></li>`).join('')}</ol>`;
  },
  diary(d) {
    const seen = d.species.filter((s) => d.seen[s.id]);
    if (!seen.length) return `<div class="hp-empty"><b>Nhật ký còn trống</b><p>Mỗi hồ sơ hiện vật bạn mở sẽ được ghi vào đây. Vào sảnh, đứng trước bộ xương Brachiosaurus và nhấn E để mở hồ sơ đầu tiên.</p><button type="button" class="primary" data-go="0">Vào sảnh</button></div>`;
    return `<p class="hp-lead">${seen.length} hồ sơ đã mở, xếp theo không gian. Chọn một dòng để đọc lại.</p>
    <ol class="hp-ledger">${seen.map((s) => `<li class="hp-ledger-row"><span class="hp-acc">${num(s.room)}</span>
      <div class="hp-ledger-main"><b>${esc(s.name)}</b><small>${s.room ? esc(d.rooms[s.room - 1].title) : 'Sảnh Dòng thời gian'}</small></div>
      ${status('kind', d.fossilIds.includes(s.id) || /-skeleton$/.test(s.id) ? 'Hồ sơ mẫu vật' : 'Phục dựng sinh vật')}
      <button type="button" class="hp-row-btn" data-species="${esc(s.id)}">Đọc lại</button></li>`).join('')}</ol>`;
  },
  progress(d) {
    const sp = spaces(d), seen = Object.keys(d.seen).filter((k) => d.seen[k]).length, scores = sp.filter((s) => s.best !== null);
    const avg = scores.length ? (scores.reduce((n, s) => n + s.best, 0) / scores.length).toFixed(1) : '–';
    return `<dl class="hp-figures">
      <div><dt>Không gian đã giám định</dt><dd>${d.completed}<small>/12</small></dd>${bar(d.completed, 12)}</div>
      <div><dt>Hồ sơ hiện vật đã mở</dt><dd>${seen}<small>/${d.species.length}</small></dd>${bar(seen, d.species.length)}</div>
      <div><dt>Điểm trung bình (lượt cao nhất)</dt><dd>${avg}<small>/10</small></dd><small>${scores.length} không gian đã làm sổ</small></div>
      <div><dt>Thước phim đã xem</dt><dd>${sp.filter((s) => s.watched).length}<small>/11</small></dd><small>Tính cả đọc tóm tắt khi không có mạng</small></div></dl>
      <p class="hp-meta-line">Tiến độ lưu trên thiết bị này. Báo cáo cho giáo viên và đồng bộ tài khoản thuộc ${PHASE[3]}.</p>`;
  },
};

// ---------------- BẢO TÀNG CỦA TÔI ----------------
const ACHIEVEMENTS = [
  ['first-record', 'Hồ sơ đầu tiên', 'Mở một hồ sơ hiện vật bất kỳ.', (d, seen) => seen >= 1],
  ['first-pass', 'Nhà giám định tập sự', 'Đạt sổ giám định ở một không gian.', (d) => d.completed >= 1],
  ['perfect', 'Không sai một câu', 'Đạt 10/10 trong một lượt giám định.', (d) => Object.values(d.best).some((b) => b >= 10)],
  ['halfway', 'Nửa dòng thời gian', 'Hoàn tất 6 trên 12 không gian.', (d) => d.completed >= 6],
  ['dex', 'Người lập danh mục', 'Mở toàn bộ hồ sơ trong PaleoDex.', (d, seen) => seen >= d.species.length],
  ['all', 'Trọn vẹn dòng thời gian', 'Hoàn tất cả 12 không gian.', (d) => d.completed >= 12],
];
const museumView = {
  collection(d) {
    const isRec = (s) => d.fossilIds.includes(s.id) || /-skeleton$/.test(s.id); // bộ xương trưng bày là mẫu vật (khung dựng), không phải phục dựng cơ thể
    const rec = d.species.filter(isRec), life = d.species.filter((s) => !isRec(s));
    const card = (s) => `<button type="button" class="hp-specimen${d.seen[s.id] ? ' is-seen' : ''}" data-species="${esc(s.id)}"${d.seen[s.id] ? '' : ' aria-describedby="hpUnseen"'}>
      <span class="hp-acc">${num(s.room)}</span><b>${esc(s.name)}</b><small>${d.seen[s.id] ? 'Đã lập hồ sơ' : 'Chưa mở hồ sơ'}</small></button>`;
    return `<p class="hp-lead">Danh mục hiện vật của bảo tàng, chia theo loại hồ sơ. Ô sáng là hồ sơ bạn đã mở. Mọi hiện vật hiện là mô hình hoặc hình minh họa kỹ thuật số; hóa thạch thật và bản đúc sẽ được ghi rõ khi có tài nguyên. ${PHASE[2]}</p>
      <p id="hpUnseen" hidden>Chưa mở hồ sơ này</p>
      <h3 class="hp-sub">Hồ sơ mẫu vật <small>${rec.filter((s) => d.seen[s.id]).length}/${rec.length}</small></h3><div class="hp-cabinet">${rec.map(card).join('')}</div>
      <h3 class="hp-sub">Phục dựng sinh vật <small>${life.filter((s) => d.seen[s.id]).length}/${life.length}</small></h3><div class="hp-cabinet">${life.map(card).join('')}</div>`;
  },
  legacy(d) {
    return `<p class="hp-lead">Mỗi không gian đạt sổ giám định trao một hiện vật kỹ thuật số và một mảnh xương T. rex. Đã thu thập ${d.completed}/12.</p>
      <ol class="hp-ledger">${d.rewards.map((name, i) => `<li class="hp-ledger-row${d.saved[i] ? ' is-done' : ''}"><span class="hp-acc">${num(i)}</span><img class="hp-ledger-thumb${d.saved[i] ? '' : ' is-locked'}" src="${TREX_PARTS[i].img}" alt="" aria-hidden="true" loading="lazy">
      <div class="hp-ledger-main"><b>${esc(name)}</b><small>Mảnh ${num(i + 1)} · ${esc(d.partLabels[i])}</small></div>
      ${d.saved[i] ? status('ok', 'Đã thu thập') : status('todo', 'Chưa mở khóa')}
      ${d.saved[i] ? `<button type="button" class="hp-row-btn" data-reward="${i}">Xem</button>` : `<button type="button" class="hp-row-btn" data-quiz="${i}">Mở sổ</button>`}</li>`).join('')}</ol>`;
  },
  trex(d) {
    const st = legacyState(), have = TREX_PARTS.filter((p) => d.saved[p.room]).length, ready = have === 12;
    const card = (p) => { const on = !!d.saved[p.room]; return `<li class="hp-part${on ? ' is-on' : ''}"><figure><img src="${p.img}" alt="${on ? esc(`Mảnh ${num(p.n)}: ${p.label}`) : ''}" loading="lazy" ${on ? '' : 'aria-hidden="true"'}></figure>
      <span class="hp-acc">${num(p.n)}</span><b>${esc(p.label)}</b><small>${on ? 'Đã mở khóa' : `Đạt giám định không gian ${num(p.room)}`}</small></li>`; };
    const action = st.reconstructed
      ? '<button type="button" class="primary" data-museum3d>Xem bộ xương trên bệ trung tâm</button>'
      : `<button type="button" class="primary" data-assemble ${ready ? '' : 'disabled aria-disabled="true"'}>Phục dựng T. rex</button>${ready ? '' : `<small class="hp-meta-line">Mở khóa đủ 12 mảnh để phục dựng (còn ${12 - have}).</small>`}`;
    return `<p class="hp-lead">${st.reconstructed ? 'Bộ xương T. rex đã được phục dựng và trưng bày trong Bảo tàng của tôi.' : `Đã mở khóa ${have}/12 cụm xương. Mỗi cụm mở khi bạn đạt từ 8/10 bài giám định của không gian tương ứng.`}</p>${bar(have, 12, `${have} trên 12 cụm xương`)}
      <ol class="hp-parts-grid">${TREX_PARTS.map(card).join('')}</ol>
      <div class="hp-actions">${action}<button type="button" data-museum3d-secondary>Vào Bảo tàng của tôi</button></div>
      <p class="hp-meta-line">Ảnh 12 cụm xương là hình minh họa, không phải ảnh chụp mẫu vật. Bộ xương 3D hoàn chỉnh: ${esc(TREX_SKELETON)} (mô hình phục dựng).</p>`;
  },
  achievements(d) {
    const seen = Object.keys(d.seen).filter((k) => d.seen[k]).length;
    return `<p class="hp-lead">Thành tựu tính trực tiếp từ tiến độ đã lưu, không mở khóa sẵn. Hệ thống thành tựu đầy đủ thuộc ${PHASE[3]}.</p>
      <ul class="hp-cabinet hp-awards">${ACHIEVEMENTS.map(([id, t, how, test]) => { const on = test(d, seen); return `<li class="hp-award${on ? ' is-on' : ''}" data-award="${id}"><b>${esc(t)}</b><small>${esc(how)}</small>${on ? status('ok', 'Đạt') : status('todo', 'Chưa đạt')}</li>`; }).join('')}</ul>`;
  },
  certificate(d) {
    const ok = d.completed >= 12;
    return `<div class="hp-empty"><b>${ok ? 'Bạn đã đủ điều kiện nhận giấy chứng nhận' : 'Giấy chứng nhận chưa mở'}</b>
      <p>${ok ? 'Điền họ tên và lớp để tạo giấy chứng nhận hoàn thành The Rotunda of Life.' : `Hoàn tất cả 12 không gian để nhận giấy chứng nhận. Hiện tại ${d.completed}/12.`}</p>${bar(d.completed, 12)}
      <button type="button" class="primary" data-cert ${ok ? '' : 'disabled'}>Tạo giấy chứng nhận</button>
      <p class="hp-meta-line">Mẫu giấy và mã xác thực chính thức thuộc ${PHASE[3]}.</p></div>`;
  },
};

function openTabbed(title, tabs, views, tab) {
  const api = L(); if (!api) return;
  const draw = (k) => {
    const d = api.data();
    const body = $('dialogContent');
    body.innerHTML = `<div class="hp-tabs" role="tablist" aria-label="${esc(title)}">${tabs.map(([id, t]) => `<button type="button" role="tab" id="hp-tab-${id}" aria-controls="hp-tabpanel" aria-selected="${id === k}" tabindex="${id === k ? 0 : -1}" data-tab="${id}">${esc(t)}</button>`).join('')}</div>
      <section id="hp-tabpanel" class="hp-tabpanel" role="tabpanel" aria-labelledby="hp-tab-${k}" tabindex="0">${views[k](d)}</section>`;
    body.closest('article')?.classList.add('hp-wide');
    wire(body, (nk) => { draw(nk); body.querySelector(`[data-tab="${nk}"]`)?.focus(); });
  };
  api.dialog(title, '');
  draw(tabs.some(([id]) => id === tab) ? tab : tabs[0][0]);
}

function wire(root, redraw) {
  const a = L().act;
  root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => redraw(b.dataset.tab); });
  const tl = root.querySelector('[role=tablist]');
  tl?.addEventListener('keydown', (e) => {
    const list = [...tl.querySelectorAll('[role=tab]')], i = list.indexOf(document.activeElement);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined || i < 0) return;
    e.preventDefault(); e.stopPropagation(); redraw(list[(to + list.length) % list.length].dataset.tab);
  });
  root.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => a.room(+b.dataset.go); });
  root.querySelectorAll('[data-quiz]').forEach((b) => { b.onclick = () => a.quiz(+b.dataset.quiz); });
  root.querySelectorAll('[data-video]').forEach((b) => { b.onclick = () => a.video(+b.dataset.video); });
  root.querySelectorAll('[data-species]').forEach((b) => { b.onclick = () => a.species(b.dataset.species); });
  root.querySelectorAll('[data-reward]').forEach((b) => { b.onclick = () => a.reward(+b.dataset.reward); });
  root.querySelector('[data-museum3d]')?.addEventListener('click', () => a.museum3D());
  root.querySelector('[data-museum3d-secondary]')?.addEventListener('click', () => a.museum3D());
  root.querySelector('[data-assemble]')?.addEventListener('click', (e) => {
    if (e.currentTarget.disabled) return;
    const tier = Number(document.getElementById('quality')?.value) >= 1 ? 'high' : 'low';
    L().close();
    runAssembly({ saved: L().data().saved, tier, onDone: () => a.museum3D() });
  });
  root.querySelector('[data-cert]')?.addEventListener('click', () => a.certificate());
}

export const openLearning = (tab) => openTabbed('Học tập', LEARNING_TABS, learningView, tab);
export const openMuseum = (tab) => openTabbed('Bảo tàng của tôi', MUSEUM_TABS, museumView, tab);

/** Bản đồ + chọn phòng (dùng được cả từ sổ tay ở màn hình chờ, nơi chưa có HUD). */
export function openPlan() {
  const api = L(); if (!api) return;
  const d = api.data(), sp = spaces(d), here = d.menuOpen ? null : d.zone;
  const doors = sp.slice(1).map((s) => { const a = (s.i * Math.PI * 2) / 12; return `<g class="hp-plan-door${s.passed ? ' is-done' : ''}${here === s.i ? ' is-here' : ''}" data-go="${s.i}" role="button" tabindex="-1" aria-label="${esc(s.code + ' ' + s.title)}" transform="translate(${(100 + 78 * Math.sin(a)).toFixed(1)} ${(100 + 78 * Math.cos(a)).toFixed(1)})"><circle r="12"/><text y="4">${s.code}</text></g>`; }).join('');
  api.dialog('Bản đồ và chọn phòng', `<div class="hp-split hp-plan-wrap"><figure class="hp-plate hp-plan"><svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="78" class="hp-plan-ring"/><circle cx="100" cy="100" r="56" class="hp-plan-inner"/><ellipse cx="100" cy="100" rx="30" ry="11" class="hp-plan-plinth"/>
      <g class="hp-plan-door is-gate${here === 0 ? ' is-here' : ''}" data-go="0" transform="translate(100 178)"><circle r="12"/><text y="4">V</text></g>${doors}</svg>
      <figcaption>Mặt bằng sảnh tròn: cổng chính (V) ở phía nam, 11 cổng thời gian đánh số từ 01 bên phải cổng chính, ngược chiều kim đồng hồ trên mặt bằng.</figcaption></figure>
    <ol class="hp-ledger hp-ledger-tight">${sp.map((s) => `<li class="hp-ledger-row${s.passed ? ' is-done' : ''}${here === s.i ? ' is-here' : ''}"><span class="hp-acc">${s.code}</span>
      <div class="hp-ledger-main"><b>${esc(s.title)}</b><small>${esc(s.date)}</small></div>
      <button type="button" class="hp-row-btn" data-go="${s.i}"${here === s.i ? ' aria-current="location"' : ''}>${here === s.i ? 'Bạn đang ở đây' : s.i ? 'Đến phòng' : 'Đến sảnh'}</button></li>`).join('')}</ol></div>`);
  const body = $('dialogContent'); body.closest('article')?.classList.add('hp-wide');
  wire(body, () => {});
  body.querySelectorAll('.hp-plan-door').forEach((g) => { g.addEventListener('click', () => api.act.room(+g.dataset.go)); });
}

/** Hồ sơ hiện vật: các mẫu vật/hiện vật (khác PaleoDex = phục dựng sinh vật). */
export const openRecords = () => openMuseum('collection');

/** Mở ngăn Thiết lập — cả khi đang ở sổ tay (ngăn được nâng lên trên sổ). */
export function openSettings() {
  document.body.classList.toggle('hp-settings-over-menu', !!($('mainMenu') && !$('mainMenu').hidden));
  $('settingsToggle')?.click();
}

/** Đặt lại tiến độ học tập (có xác nhận). Xoá đúng các key 'rotunda-learning-*' + phòng gần nhất; giữ thiết lập. */
export function confirmReset() {
  const api = L(); if (!api) return;
  api.dialog('Đặt lại tiến độ học tập?', `<p>Thao tác này xóa trên thiết bị này: điểm sổ giám định, hồ sơ đã mở, hiện vật Legacy of Life, mảnh xương T. rex và phòng gần nhất. Thiết lập âm thanh, ánh sáng và hiển thị được giữ nguyên.</p>
    <div class="buttonrow"><button type="button" id="hpResetYes" class="primary">Xóa tiến độ và tải lại</button><button type="button" id="hpResetNo">Giữ tiến độ</button></div>`);
  $('hpResetNo').onclick = () => api.close();
  $('hpResetYes').onclick = () => {
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('rotunda-learning-') || k === 'rotunda-session-v1') localStorage.removeItem(k); } catch { /* bỏ qua */ }
    location.reload();
  };
}

// ---------------- Sổ tay (trang phải #mainMenu): mục lục bốn nhóm ----------------
function bookIndex() {
  const page = document.querySelectorAll('#mainMenu .bookPage')[1];
  if (!page || page.dataset.hub) return;
  page.dataset.hub = '1';
  page.classList.add('hp-book-index');
  const keep = (id) => $(id);
  const enter = keep('enterBtn'), dex = keep('menuDex'), museum = keep('menuMuseum'), assets = keep('menuAssets');
  const row = (id, label, hint) => `<li><button type="button" class="hp-index-row" id="${id}"><span>${label}</span>${hint ? `<small>${hint}</small>` : ''}</button></li>`;
  const idx = document.createElement('nav');
  idx.className = 'hp-index'; idx.setAttribute('aria-label', 'Mục lục sổ tay');
  idx.innerHTML = `
    <section aria-labelledby="hpIdxExplore"><h3 id="hpIdxExplore">Khám phá</h3><ul data-slot="explore">
      ${row('menuContinue', 'Tiếp tục tham quan', '')}${row('menuPlan', 'Bản đồ và chọn phòng', '')}${row('menuRecords', 'Hồ sơ hiện vật', '')}</ul></section>
    <section aria-labelledby="hpIdxLearn"><h3 id="hpIdxLearn">Học tập</h3><ul>
      ${LEARNING_TABS.map(([k, t]) => row(`menuLearn-${k}`, t, '')).join('')}</ul></section>
    <section aria-labelledby="hpIdxMuseum"><h3 id="hpIdxMuseum">Bảo tàng của tôi</h3><ul data-slot="museum">
      ${MUSEUM_TABS.map(([k, t]) => row(`menuMy-${k}`, t, '')).join('')}</ul></section>
    <section aria-labelledby="hpIdxSettings"><h3 id="hpIdxSettings">Thiết lập</h3><ul data-slot="settings">
      ${row('menuSettings', 'Âm thanh, ánh sáng, hiển thị', '')}${row('menuReset', 'Đặt lại tiến độ', '')}</ul></section>`;
  // Nút V5 giữ nguyên id + handler, chỉ chuyển vào mục lục.
  const li = (b) => { const x = document.createElement('li'); b.classList.add('hp-index-row'); b.innerHTML = `<span>${b.dataset.label}</span>`; x.append(b); return x; };
  if (dex) { dex.dataset.label = 'PaleoDex: hồ sơ sự sống'; idx.querySelector('[data-slot=explore]').append(li(dex)); }
  if (museum) { museum.dataset.label = 'Phòng trưng bày 3D'; idx.querySelector('[data-slot=museum]').append(li(museum)); }
  if (assets) { assets.dataset.label = 'Kho tài nguyên'; idx.querySelector('[data-slot=settings]').append(li(assets)); }
  enter?.after(idx);
  $('menuLearn-journey').id = 'menuLearn'; // id ngắn cho kiểm thử
  idx.querySelectorAll('[id^=menuLearn]').forEach((b, i) => { b.onclick = () => openLearning(LEARNING_TABS[i][0]); });
  idx.querySelectorAll('[id^=menuMy-]').forEach((b) => { b.onclick = () => openMuseum(b.id.slice(7)); });
  $('menuMy-collection').id = 'menuCollection';
  $('menuPlan').onclick = openPlan; $('menuRecords').onclick = openRecords;
  $('menuSettings').onclick = openSettings; $('menuReset').onclick = confirmReset;
  $('menuContinue').onclick = () => { const z = L()?.data().lastZone; L()?.act.enter(z ?? 0); };
  page.querySelector('.bookNote')?.remove();
}

/** Làm mới các chi tiết phụ thuộc tiến độ mỗi lần sổ tay hiện lại. */
function refreshBook() {
  const d = L()?.data(); if (!d) return;
  const enter = $('enterBtn'), cont = $('menuContinue');
  if (enter) enter.textContent = d.completed || d.lastZone !== null ? 'Vào sảnh bảo tàng' : 'Bước vào bảo tàng';
  if (cont) {
    const z = d.lastZone, ok = z !== null && z > 0;
    cont.closest('li').hidden = !ok;
    if (ok) cont.innerHTML = `<span>Tiếp tục tham quan</span><small>${num(z)} · ${esc(d.rooms[z - 1].title)}</small>`;
  }
}

export function initLearningHub() {
  bookIndex();
  refreshBook();
  addEventListener('rotunda:menu', refreshBook);
  // Nút Di sản trên HUD mở Bảo tàng của tôi (bao trọn chức năng hộp thoại V5 cũ).
  const col = $('collectionBtn'); if (col) col.onclick = () => openMuseum('legacy');
  // Ngăn Thiết lập mở từ sổ tay: bỏ lớp nâng khi đóng.
  addEventListener('rotunda:panel', (e) => { if (!e.detail.open) document.body.classList.remove('hp-settings-over-menu'); });
}
