// 08/12/2026 (Nghia): "Nâng cấp hình ảnh giấy chứng nhận phù hợp với module, có dấu đỏ mang đậm nhận diện thương hiệu
// HPEduVerse. Trước khi làm bài tập thì yêu cầu nhập thông tin Họ và tên, ngày sinh."
//
// - Hồ sơ người giám định (họ tên, ngày sinh, lớp · trường tuỳ chọn) lưu CỤC BỘ trên trình duyệt (localStorage), không gửi đi đâu.
// - Giấy chứng nhận khổ A4 ngang theo phong cách bảo tàng tiền sử: giấy da, khung đồng kép, góc cúc đá, dải 12 hồ sơ giám định,
//   con dấu đỏ HPEduVerse (vòng chữ + biểu tượng HP từ brand/02_Logo_Vector_Truy_Vet/HP_Symbol_Navy_Coral_TRACED.svg, tô đỏ).
// - Điều kiện nhận chứng nhận giữ nguyên (rewards.js: 12/12 hồ sơ); mô-đun này chỉ trình bày.

export const STUDENT_KEY = 'rotunda-student-v1';
const LOGO = 'brand/01_Logo_PNG_Trong_Suot/HPEduVerse_Horizontal_Navy_Transparent.png';
const CREDIT = 'Sản phẩm của học sinh Trường PTNT TH&THCS Hướng Phùng';
const SLOGAN = 'Khám phá tri thức – Kiến tạo tương lai';
const SEAL_RED = '#c41e2a';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = (n) => String(n).padStart(2, '0');
const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const fmtDate = (iso) => { const [y, m, d] = String(iso || '').split('-'); return y && m && d ? `${d}/${m}/${y}` : ''; };

/** Hồ sơ đã lưu, hoặc null nếu chưa đủ họ tên + ngày sinh. */
export function studentProfile() {
  try { const s = JSON.parse(localStorage.getItem(STUDENT_KEY) || 'null'); return s && s.name && s.dob ? s : null; } catch { return null; }
}
function saveStudent(s) { try { localStorage.setItem(STUDENT_KEY, JSON.stringify(s)); return true; } catch { return false; } }

/** Kiểm tra dữ liệu nhập; trả về chuỗi lỗi hoặc ''. */
export function validateStudent({ name, dob }) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  if (n.length < 2) return 'Vui lòng nhập họ và tên (ít nhất 2 ký tự).';
  if (!/^[\p{L}\p{M}' .-]+$/u.test(n)) return 'Họ và tên chỉ gồm chữ cái và khoảng trắng.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dob || ''))) return 'Vui lòng chọn ngày sinh.';
  const d = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(d.getTime()) || dob > isoToday() || +dob.slice(0, 4) < 1900) return 'Ngày sinh không hợp lệ.';
  return '';
}

/**
 * Hộp thoại ghi danh. openDialog(title, html) do v5-app cung cấp (cùng hộp thoại chung).
 * onDone(profile) chạy sau khi lưu hợp lệ. edit = true: đang sửa thông tin (nút khác chữ).
 */
export function askStudent({ openDialog, onDone, edit = false }) {
  const s = studentProfile() || {};
  openDialog(edit ? 'Thông tin trên giấy chứng nhận' : 'Sổ giám định cổ sinh', `
    <div class="hp-stu">
      <div class="eyebrow gold">${edit ? 'CẬP NHẬT HỒ SƠ' : 'TRƯỚC KHI GIÁM ĐỊNH'}</div>
      <h2>Ghi danh nhà cổ sinh vật học</h2>
      <p>Họ tên và ngày sinh sẽ được ghi lên <b>Giấy chứng nhận</b> khi bạn hoàn thành 12 hồ sơ giám định. Thông tin chỉ lưu trên trình duyệt này.</p>
      <form id="stuForm" class="hp-stu-form" novalidate>
        <label for="stuName">Họ và tên <span class="req" aria-hidden="true">*</span></label>
        <input id="stuName" name="name" autocomplete="name" required maxlength="60" placeholder="Ví dụ: Hồ Văn An" value="${esc(s.name)}">
        <label for="stuDob">Ngày sinh <span class="req" aria-hidden="true">*</span></label>
        <input id="stuDob" name="dob" type="date" required min="1900-01-01" max="${isoToday()}" value="${esc(s.dob)}">
        <label for="stuClass">Lớp · Trường <small>(không bắt buộc)</small></label>
        <input id="stuClass" name="cls" maxlength="80" placeholder="Ví dụ: 7A · Trường PTNT TH&amp;THCS Hướng Phùng" value="${esc(s.cls)}">
        <p id="stuErr" class="hp-stu-err" role="alert" hidden></p>
        <button class="primary full" type="submit">${edit ? 'Lưu thông tin' : 'Lưu và bắt đầu giám định →'}</button>
      </form>
    </div>`);
  const form = document.getElementById('stuForm'), err = document.getElementById('stuErr');
  document.getElementById(s.name ? 'stuDob' : 'stuName')?.focus();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = { name: form.name.value.trim().replace(/\s+/g, ' '), dob: form.dob.value, cls: form.cls.value.trim() };
    const msg = validateStudent(p);
    if (msg) { err.textContent = msg; err.hidden = false; (msg.includes('tên') ? form.name : form.dob).focus(); return; }
    p.savedAt = new Date().toISOString();
    if (!saveStudent(p)) { err.textContent = 'Trình duyệt không cho lưu thông tin (chế độ riêng tư?). Hãy thử lại ở cửa sổ thường.'; err.hidden = false; return; }
    onDone?.(p);
  });
}

/** Số hiệu chứng nhận ổn định theo họ tên + ngày sinh (FNV-1a), không phải mã bảo mật. */
export function certificateNo(p, year = new Date().getFullYear()) {
  let h = 0x811c9dc5; for (const ch of `${p.name}|${p.dob}`.normalize('NFC')) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return `HPEV-ROL-${year}-${h.toString(36).toUpperCase().padStart(7, '0').slice(-7)}`;
}

/** Biểu tượng cúc đá nhỏ dùng ở bốn góc khung (vẽ tay, cùng nét với marker hồ sơ). */
const AMMONITE = (cls) => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M11.68 11.03 L11.56 11.06 L11.44 11.10 L11.33 11.16 L11.21 11.23 L11.11 11.32 L11.02 11.42 L10.94 11.53 L10.87 11.66 L10.81 11.79 L10.77 11.94 L10.75 12.09 L10.75 12.24 L10.76 12.39 L10.80 12.55 L10.85 12.70 L10.93 12.85 L11.02 12.99 L11.13 13.12 L11.26 13.24 L11.40 13.35 L11.56 13.43 L11.73 13.50 L11.91 13.55 L12.10 13.58 L12.29 13.59 L12.49 13.57 L12.69 13.53 L12.88 13.46 L13.07 13.37 L13.25 13.25 L13.42 13.11 L13.57 12.95 L13.70 12.77 L13.82 12.57 L13.91 12.35 L13.97 12.12 L14.01 11.88 L14.02 11.64 L13.99 11.39 L13.94 11.14 L13.86 10.89 L13.74 10.65 L13.60 10.42 L13.42 10.21 L13.22 10.01 L12.99 9.84 L12.73 9.70 L12.46 9.58 L12.17 9.50 L11.87 9.45 L11.55 9.44 L11.23 9.46 L10.92 9.53 L10.60 9.64 L10.30 9.78 L10.01 9.96 L9.74 10.19 L9.49 10.44 L9.27 10.73 L9.08 11.05 L8.94 11.40 L8.83 11.77 L8.76 12.15 L8.75 12.55 L8.78 12.95 L8.86 13.36 L8.99 13.76 L9.17 14.15 L9.40 14.52 L9.68 14.86 L10.01 15.18 L10.37 15.46 L10.78 15.69 L11.22 15.88 L11.68 16.02 L12.17 16.11 L12.68 16.13 L13.19 16.09 L13.70 15.99 L14.21 15.83 L14.70 15.60 L15.18 15.31 L15.62 14.96 L16.02 14.55 L16.37 14.09 L16.68 13.57 L16.92 13.02 L17.10 12.43 L17.21 11.81 L17.25 11.17 L17.20 10.52 L17.08 9.87 L16.87 9.22 L16.59 8.59 L16.22 7.99 L15.78 7.43 L15.26 6.92 L14.68 6.46 L14.03 6.07 L13.33 5.76 L12.58 5.53 L11.79 5.39 L10.98 5.34 L10.15 5.39 L9.33 5.54 L8.51 5.80 L7.71 6.16 L6.94 6.62 L6.23 7.18 L5.58 7.83 L4.99 8.57 L4.50 9.39 L4.09 10.28 L3.79 11.22 L3.61 12.22 L3.54 13.25 L3.60 14.30 L3.79 15.35 L4.11 16.39 L4.56 17.41"/><path class="r" d="M9.39 14.85L5.91 18.64M10.59 15.86L8.72 20.99M12.19 16.35L12.44 22.14M13.95 16.19L16.55 21.77M15.62 15.32L20.43 19.74M16.90 13.79L23.41 16.16M17.53 11.76L24.88 11.45M17.32 9.52L24.41 6.22M16.22 7.41L21.82 1.30M14.27 5.78L17.28 -2.49M11.70 4.98L11.30 -4.36M8.85 5.24L4.67 -3.76M6.17 6.65L-1.59 -0.47M4.10 9.12L-6.40 5.29M3.09 12.38L-8.77 12.89M3.41 16.00L-8.01 21.31"/></svg>`;

/** Con dấu đỏ HPEduVerse: hai vòng, chữ chạy vòng, biểu tượng HP ở tâm, mực đóng không đều (SVG filter). */
export function sealSVG() {
  return `<svg class="hp-seal" viewBox="0 0 200 200" role="img" aria-label="Con dấu HPEduVerse · The Rotunda of Life">
  <defs>
    <path id="hpSealArc" d="M100,100 m-75,0 a75,75 0 1,1 150,0 a75,75 0 1,1 -150,0"/>
    <filter id="hpSealInk" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.05" result="m"/>
      <feComposite in="SourceGraphic" in2="m" operator="in"/>
    </filter>
  </defs>
  <g filter="url(#hpSealInk)" fill="none" stroke="${SEAL_RED}">
    <circle cx="100" cy="100" r="95" stroke-width="5"/>
    <circle cx="100" cy="100" r="88" stroke-width="1.6"/>
    <circle cx="100" cy="100" r="61" stroke-width="1.6"/>
    <text fill="${SEAL_RED}" stroke="none" font-family="'Be Vietnam Pro','Segoe UI',sans-serif" font-weight="800" font-size="14.5" letter-spacing="1.5">
      <textPath href="#hpSealArc" startOffset="0" textLength="458" lengthAdjust="spacing">HPEDUVERSE ★ THE ROTUNDA OF LIFE ★ EXPLORE ★</textPath>
    </text>
    <g transform="translate(100 94) scale(0.158) translate(-215 -258)" fill="${SEAL_RED}" stroke="none">
      <path fill-rule="evenodd" d="M116,150 L75,174 L76,357 L116,381 L116,319 L117,318 L166,318 L168,320 L168,414 L208,438 L208,252 L207,251 L207,247 L208,246 L207,243 L208,241 L192,231 L180,225 L175,221 L167,218 L167,275 L166,276 L117,276 L116,275 Z M290,137 L214,177 L214,221 L259,196 L261,194 L270,190 L279,184 L288,180 L290,178 Z M7,139 L7,382 L22,392 L40,402 L45,406 L78,425 L83,429 L101,439 L106,443 L129,456 L134,460 L214,508 L224,503 L229,499 L252,486 L304,453 L422,382 L422,139 L375,111 L368,106 L362,107 L360,109 L332,123 L358,140 L379,152 L387,158 L387,363 L314,409 L298,418 L293,422 L216,468 L212,467 L187,452 L182,448 L149,429 L144,425 L126,415 L121,411 L108,404 L103,400 L90,393 L85,389 L72,382 L42,363 L42,158 L47,154 L103,121 L103,120 L68,102 Z M80,86 L83,89 L212,156 L215,156 L226,149 L241,142 L243,140 L312,104 L313,105 L313,142 L309,147 L307,176 L331,176 L328,147 L325,143 L325,100 L328,97 L330,97 L349,87 L349,86 L327,74 L315,66 L298,57 L276,43 L271,41 L259,33 L254,31 L214,7 Z"/>
      <path fill-rule="evenodd" d="M318,184 L291,198 L275,208 L261,215 L254,220 L231,232 L224,237 L224,244 L225,245 L225,248 L224,249 L224,257 L225,258 L225,438 L267,414 L267,355 L266,354 L266,345 L268,338 L329,338 L359,315 L359,209 Z M318,229 L319,230 L319,296 L318,297 L267,297 L266,296 L266,255 L268,253 L300,237 L302,237 L312,231 Z M139,137 L139,179 L141,181 L148,184 L164,194 L171,197 L173,199 L213,221 L213,177 L204,173 L202,171 L186,163 L179,158 L168,153 L150,142 Z"/>
    </g>
    <text x="100" y="150" text-anchor="middle" fill="${SEAL_RED}" stroke="none" font-family="'Be Vietnam Pro','Segoe UI',sans-serif" font-weight="800" font-size="10.5" letter-spacing="1.6">ĐÃ GIÁM ĐỊNH</text>
  </g>
</svg>`;
}

/**
 * Giấy chứng nhận (HTML). rooms: danh sách 11 phòng (rooms.js) để in dải 12 hồ sơ; issued: ngày cấp (Date).
 * Phải là con trực tiếp của #dialogContent để quy tắc in V5 chỉ in phần giấy.
 */
export function certificateHTML({ student, rooms = [], issued = new Date() }) {
  const no = certificateNo(student, issued.getFullYear());
  const date = `${pad(issued.getDate())}/${pad(issued.getMonth() + 1)}/${issued.getFullYear()}`;
  const eras = [{ n: '00', t: 'Sảnh Rotunda' }, ...rooms.slice(0, 11).map((r, i) => ({ n: pad(i + 1), t: r.title }))];
  return `<div class="certificate hp-cert" data-cert-no="${esc(no)}">
    <span class="hp-cert-frame" aria-hidden="true"></span>
    ${AMMONITE('hp-cert-corner tl')}${AMMONITE('hp-cert-corner tr')}${AMMONITE('hp-cert-corner bl')}${AMMONITE('hp-cert-corner br')}
    <header class="hp-cert-head">
      <img class="hp-cert-logo" src="${LOGO}" alt="HPEduVerse">
      <div class="hp-cert-module"><span>HPEDU EXPLORE · THẾ GIỚI TIỀN SỬ</span><b>Bảo tàng Sự sống Tiền sử · The Rotunda of Life</b></div>
    </header>
    <div class="hp-cert-title">
      <h2>Giấy chứng nhận</h2>
      <p class="hp-cert-rank"><span></span>Nhà Cổ sinh vật học HPEduVerse<span></span></p>
    </div>
    <p class="hp-cert-to">Chứng nhận</p>
    <p class="hp-cert-name">${esc(student.name)}</p>
    <p class="hp-cert-meta">Sinh ngày ${esc(fmtDate(student.dob))}${student.cls ? ` · ${esc(student.cls)}` : ''}</p>
    <p class="hp-cert-body">Đã hoàn thành <b>12/12 hồ sơ giám định cổ sinh</b> qua hành trình từ Kỷ Cambri đến thời đại loài người,
      thu thập đủ <b>12 kỷ vật</b> và <b>12 mảnh xương T. rex</b> của Bảo tàng Sự sống Tiền sử.</p>
    <ol class="hp-cert-eras" aria-label="12 hồ sơ giám định đã đạt">${eras.map((e) => `<li title="${esc(e.t)}"><span>${e.n}</span></li>`).join('')}</ol>
    <footer class="hp-cert-foot">
      <div class="hp-cert-issue"><span>Ngày cấp</span><b>${date}</b><span>Số hiệu</span><b class="mono">${esc(no)}</b></div>
      <p class="hp-cert-slogan">${SLOGAN}</p>
      <div class="hp-cert-sealbox"><span>HPEduVerse · Explore</span>${sealSVG()}</div>
    </footer>
    <p class="hp-cert-credit">${CREDIT} · Chứng nhận học tập, không thay thế văn bằng.</p>
  </div>`;
}
