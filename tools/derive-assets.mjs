// Tạo bản DẪN XUẤT tối ưu (giảm tam giác) cho GLB nặng. KHÔNG sửa/ghi đè file nguồn trong assets/.
// Kết quả: assets-derived/<tier>/<đường dẫn gốc>.glb  (tier = low | high)
// Dùng: npm run derive-assets   (cần devDependencies: @gltf-transform/*, meshoptimizer, draco3dgltf)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { dedup, flatten, join, weld, simplify, prune, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
});
await MeshoptSimplifier.ready;

// Số tam giác mục tiêu theo tier, chọn theo ngân sách Intel UHD 620 (xem docs/IMPLEMENTATION-REPORT.md).
// Phase 1: coffer.glb/cornice.glb không còn dùng trong sảnh (mái + phào procedural) -> không dẫn xuất nữa.
// Cột modular: xem tools/derive-column-modular.mjs (gộp 3 bộ phận thành 1 GLB Meshopt + WebP).
const TARGETS = {
  'assets/architecture/column.glb': { low: 14000, high: 60000, sloppy: ['low'] },
  'assets/architecture/arch.glb': { low: 80000, high: 150000 }, // < 80k: đỉnh vòm biến dạng; sloppy làm gãy vòm
  'assets/architecture/wall-sconce.glb': { low: 4000, high: 15000, keepMeshes: true }, // giữ mesh riêng để tách kính đèn
  'assets/skeletons/brachiosaurus-skeleton.glb': { low: 160000, high: 450000 },
};

const countTris = (doc) => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + Math.floor((p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3), 0), 0);
function sloppy(doc, target) {
  const prims = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
  const total = countTris(doc);
  for (const p of prims) {
    const idx = p.getIndices(), pos = p.getAttribute('POSITION');
    if (!idx) continue;
    const share = idx.getCount() / 3 / total;
    const want = Math.max(3, Math.floor(target * share) * 3);
    const out = MeshoptSimplifier.simplifySloppy(new Uint32Array(idx.getArray()), new Float32Array(pos.getArray()), 3, null, Math.min(want, idx.getCount() - idx.getCount() % 3), 1)[0];
    idx.setArray(new Uint32Array(out));
    compactPrimitive(p);
  }
  // Pháp tuyến cũ vẫn đúng theo đỉnh giữ lại (sloppy chỉ chọn tập con đỉnh gốc).
}
const report = {};
const only = process.argv.slice(2);
for (const [rel, tiers] of Object.entries(TARGETS)) {
  if (only.length && !only.some((o) => rel.includes(o))) continue;
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) { report[rel] = 'missing'; continue; }
  for (const [tier, target] of Object.entries(tiers)) {
    if (!target || typeof target !== 'number') continue;
    const doc = await io.read(src);
    await doc.transform(dedup(), flatten(), ...(tiers.keepMeshes ? [] : [join({ keepNamed: false })]), weld());
    const before = countTris(doc);
    const ratio = Math.min(1, target / before);
    if (ratio < 1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: tier === 'low' ? 0.08 : 0.03, lockBorder: false }));
    // Lưới gồm nhiều mảnh rời (photogrammetry/AI) khiến simplify bảo toàn topo dừng sớm;
    // khi còn vượt mục tiêu > 25% thì dùng simplifySloppy (gộp theo lưới không gian) cho phần còn lại.
    if (tiers.sloppy?.includes(tier) && countTris(doc) > target * 1.25) sloppy(doc, target);
    await doc.transform(prune());
    doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER });
    const out = path.join(ROOT, 'assets-derived', tier, rel.replace(/^assets\//, ''));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await io.write(out, doc);
    const after = countTris(doc);
    report[`${tier}:${rel}`] = { sourceTriangles: before, triangles: after, bytes: fs.statSync(out).size };
    console.log(tier.padEnd(4), rel.padEnd(46), before, '->', after, `${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
  }
}
const repPath = path.join(ROOT, 'assets-derived/derive-report.json');
const prev = fs.existsSync(repPath) ? JSON.parse(fs.readFileSync(repPath, 'utf8')).assets : {};
fs.writeFileSync(repPath, JSON.stringify({ note: 'Bản dẫn xuất từ assets/ bằng meshoptimizer simplify + Draco. Nguồn giữ nguyên.', generated: new Date().toISOString(), assets: { ...prev, ...report } }, null, 2));
