// Kiểm tra dữ liệu văn bản src/data/rooms/NN.json và src/data/quizzes/NN.json (không cần cài thêm gói).
// Chạy: node tools/validate-content.mjs   (hoặc npm run validate-content)
import { readFileSync, existsSync } from 'node:fs';
import { species } from '../src/data/species.js';
import { EXTRA_SPECIES } from '../src/data/exhibits.js';

const ROOT = new URL('../', import.meta.url);
const ids = new Set([...species, ...EXTRA_SPECIES].map((s) => s.id));
const LEVELS = { 'Nhận biết': 6, 'Thông hiểu': 6, 'Vận dụng': 4 };
const errors = [], warns = [];
const err = (f, m) => errors.push(`${f}: ${m}`), warn = (f, m) => warns.push(`${f}: ${m}`);
const load = (rel) => { const p = new URL(rel, ROOT); if (!existsSync(p)) { err(rel, 'thiếu tệp'); return null; } try { return JSON.parse(readFileSync(p, 'utf8')); } catch (e) { err(rel, 'JSON lỗi: ' + e.message); return null; } };

let nEx = 0, nQ = 0, nVo = 0;
for (let r = 0; r <= 11; r++) {
  const nn = String(r).padStart(2, '0');
  const rf = `src/data/rooms/${nn}.json`, room = load(rf);
  if (room) {
    if (room.room !== r) err(rf, `room = ${room.room}, cần ${r}`);
    for (const k of ['slug', 'title', 'intro', 'status']) if (!room[k]) err(rf, `thiếu ${k}`);
    if (!Array.isArray(room.exhibits) || !room.exhibits.length) err(rf, 'không có hiện vật');
    for (const ex of room.exhibits || []) {
      nEx++;
      if (!ids.has(ex.id)) err(rf, `hiện vật ${ex.id} không có trong species.js / EXTRA_SPECIES`);
      for (const k of ['name', 'summary']) if (!ex[k]) err(rf, `${ex.id}: thiếu ${k}`);
      if (ex.review !== true) warn(rf, `${ex.id}: chưa đánh dấu review`);
    }
    const vo = room.narration || [];
    if (vo.length !== 4) err(rf, `cần 4 điểm thuyết minh, có ${vo.length}`);
    vo.forEach((v, i) => {
      nVo++;
      const code = `VO-${nn}-${String(i + 1).padStart(2, '0')}`;
      if (v.code !== code) err(rf, `mã thuyết minh ${v.code}, cần ${code}`);
      if (v.audio !== `assets/audio/narration/${nn}/stop-${String(i + 1).padStart(2, '0')}.mp3`) err(rf, `${code}: đường dẫn audio khác checklist`);
      if (!v.text || v.text.length < 80) err(rf, `${code}: lời thuyết minh quá ngắn`);
    });
    if (!(room.sources || []).every((s) => /^https:\/\//.test(s.url))) err(rf, 'nguồn phải là URL https');
  }
  const qf = `src/data/quizzes/${nn}.json`, quiz = load(qf);
  if (!quiz) continue;
  if (quiz.room !== r) err(qf, `room = ${quiz.room}, cần ${r}`);
  const qs = quiz.questions || [];
  if (qs.length !== 16) err(qf, `cần 16 câu, có ${qs.length}`);
  for (const [lv, n] of Object.entries(LEVELS)) { const c = qs.filter((q) => q.level === lv).length; if (c !== n) err(qf, `${lv}: ${c} câu, cần ${n}`); }
  const seen = new Set();
  qs.forEach((q, i) => {
    nQ++;
    const t = `câu ${i + 1}`;
    if (!LEVELS[q.level]) err(qf, `${t}: mức "${q.level}" không hợp lệ`);
    if (!Array.isArray(q.o) || q.o.length !== 4) err(qf, `${t}: cần 4 lựa chọn`);
    else if (new Set(q.o).size !== 4) err(qf, `${t}: lựa chọn trùng nhau`);
    if (!Number.isInteger(q.a) || q.a < 0 || q.a > 3) err(qf, `${t}: đáp án a không hợp lệ`);
    if (!q.e) err(qf, `${t}: thiếu giải thích`);
    if (!ids.has(q.ref)) err(qf, `${t}: ref ${q.ref} không có trong species.js / EXTRA_SPECIES`);
    if (seen.has(q.q)) err(qf, `${t}: câu hỏi trùng`); seen.add(q.q);
  });
}
for (const w of warns) console.warn('CẢNH BÁO', w);
for (const e of errors) console.error('LỖI', e);
console.log(`${errors.length ? 'FAIL' : 'PASS'} · 12 không gian · ${nEx} hồ sơ hiện vật · ${nVo} điểm thuyết minh · ${nQ} câu hỏi · ${errors.length} lỗi · ${warns.length} cảnh báo`);
process.exit(errors.length ? 1 : 0);
