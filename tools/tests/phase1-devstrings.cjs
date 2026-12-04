// Giai đoạn 1 (brief nâng cấp) — quét DOM bản production: học sinh không được thấy nội dung dành cho lập trình viên.
// Đi qua: sổ tay bìa → sảnh → thẻ hiện vật Brachiosaurus → PaleoDex → My Museum (mọi tab) → Thiết lập → phòng 07.
// Gom chữ hiển thị (innerText) + aria-label/title/alt của phần tử đang hiện, so với danh sách mẫu chuỗi dev.
// Chụp ảnh từng màn hình vào SHOTS (dùng cho ảnh trước/sau). Chạy:
//   npx vite build && npx vite preview --port 4173 ; node tools/tests/phase1-devstrings.cjs  (URL=…, SHOTS=…, OUT=…, QS=…)
// QS='?dev=1' để kiểm tra ngược: ở chế độ dev các công cụ vẫn còn.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = (process.env.URL || 'http://127.0.0.1:4173/') + (process.env.QS || '');
const SHOTS = process.env.SHOTS || '';
const OUT = process.env.OUT || '';
const EXPECT_DEV = /dev=1/.test(process.env.QS || '');
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// Chuỗi dành cho lập trình viên (theo mục "Hiện trạng" của brief) + mẫu tổng quát.
const PATTERNS = [
  [/Nạp (GLB|MP3|brachiosaurus|tài nguyên|thư mục)/i, 'nút nạp tệp'],
  [/\.(glb|gltf|mp3|webp|hdr|json)\b/i, 'tên tệp'],
  [/\bassets(-derived)?\//i, 'đường dẫn tài nguyên'],
  [/\bGLB\b/, 'thuật ngữ GLB'],
  [/hiệu chuẩn/i, 'hiệu chuẩn'],
  [/mô hình gốc cao/i, 'số đo kỹ thuật'],
  [/\bđơn vị\b.*\b(cảnh|gốc)\b|\bđơn vị cảnh\b/i, 'đơn vị cảnh'],
  [/bản nháp|cần duyệt|chờ duyệt/i, 'bản nháp'],
  [/Chờ tài nguyên/i, 'chờ tài nguyên'],
  [/\bPrototype\b/i, 'Prototype'],
  [/\bPhase\s*\d/i, 'Phase'],
  [/\bplaceholder\b/i, 'placeholder'],
  [/\b(TODO|FIXME|debug|SwiftShader|WebGL2?|Three\.js)\b/i, 'thuật ngữ kỹ thuật'],
];

const results = [];
const T = (n, c, d) => { results.push({ n, ok: !!c, d }); console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); };

async function visibleText(p) {
  return p.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0; };
    const out = [document.body.innerText];
    for (const el of document.querySelectorAll('[aria-label],[title],img[alt]')) {
      if (!vis(el)) continue;
      for (const a of ['aria-label', 'title', 'alt']) { const v = el.getAttribute(a); if (v) out.push(v); }
    }
    return out.join('\n');
  });
}

(async () => {
  const b = await chromium.launch({ args: ARGS });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem('rotunda-learning-v1-progress', JSON.stringify({ 1: true }));
    sessionStorage.setItem('seeded', '1');
  });
  const waitLoad = () => p.waitForTimeout(500).then(() => p.waitForFunction(() => !document.querySelector('#loadingScreen.open'), null, { timeout: 600000 }));
  const hits = [];
  const views = [];
  async function scan(view) {
    await p.waitForTimeout(600);
    const txt = await visibleText(p);
    const lines = [...new Set(txt.split('\n').map((s) => s.trim()).filter(Boolean))];
    const found = [];
    for (const line of lines) for (const [re, why] of PATTERNS) if (re.test(line)) found.push({ why, text: line.slice(0, 160) });
    views.push({ view, hits: found.length });
    for (const f of found) hits.push({ view, ...f });
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, view + '.jpg'), type: 'jpeg', quality: 72 }); }
  }
  const esc = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(300); };
  const clickIf = async (sel) => { const el = await p.$(sel); if (!el || !(await el.isVisible())) return false; await el.click(); return true; };

  await p.goto(URL);
  await p.waitForFunction(() => typeof window.rotundaPerf === 'function' && !document.querySelector('#lobby.open'), null, { timeout: 300000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await scan('01-so-tay-bia');
  await p.click('#enterBtn'); await waitLoad(); await p.waitForTimeout(1500);
  await scan('02-sanh');
  await p.evaluate(() => document.getElementById('centralBtn')?.click()); await scan('02b-hien-vat-trung-tam'); await esc();
  await p.evaluate(() => window.rotundaLearning.act.species('brachiosaurus-skeleton')); await scan('03-brachiosaurus-ho-so'); await esc();
  await p.evaluate(() => window.rotundaLearning.act.dex()); await scan('04-paleodex'); await esc();
  if (await clickIf('#hudMuseum')) {
    const n = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].filter((t) => t.offsetParent).length);
    for (let i = 0; i < n; i++) {
      await p.evaluate((k) => [...document.querySelectorAll('[role=tab]')].filter((t) => t.offsetParent)[k]?.click(), i);
      await scan('05-my-museum-tab' + (i + 1));
    }
    await esc();
  }
  if (await clickIf('#settingsToggle')) { await scan('06-thiet-lap'); await esc(); }
  await p.evaluate(() => window.rotundaLearning.act.room(7)); await waitLoad(); await p.waitForTimeout(1200);
  await scan('07-phong-07');
  await p.evaluate(() => window.rotundaLearning.act.species('trex-skeleton')); await scan('08-trex-ho-so'); await esc();

  if (EXPECT_DEV) T('Chế độ ?dev=1 vẫn hiện công cụ lập trình viên', hits.length > 0, { hits: hits.length });
  else {
    T('Bản production: 0 chuỗi dành cho lập trình viên', hits.length === 0, hits.slice(0, 40));
  }
  T('Không có lỗi trang', errs.length === 0, errs);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ when: new Date().toISOString(), url: URL, views, hits, results }, null, 2));
  console.log(`${results.filter((r) => r.ok).length}/${results.length} PASS · ${hits.length} chuỗi dev`);
  await b.close();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
