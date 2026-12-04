// Tách assets/exhibits/11/hominin-skull.glb (một dãy 12 hộp sọ xếp hàng) thành 12 GLB riêng, mỗi tệp một loài
// (hộp sọ + hàm dưới nếu có). Quyết định của người dùng 04/12/2026: "tách và phủ texture như hóa thạch".
// KHÔNG sửa tệp nguồn. Kết quả: assets-derived/<tier>/exhibits/11/skulls/<id>.glb + mục trong derive-report.json
//   (AssetManager đọc report để chọn bản dẫn xuất, giống cột modular: đường dẫn logic assets/exhibits/11/skulls/<id>.glb).
//
// - Đơn vị nguồn: milimét (hộp sọ Homo sapiens dài ≈ 190 mm). Bản dẫn xuất tính bằng MÉT, kích thước THẬT (không phóng to):
//   gốc toạ độ ở giữa đáy (x, z căn giữa; y = 0 là điểm thấp nhất), mặt nhìn về +Z.
// - Nguồn không có UV và không có texture -> "texture hóa thạch" là MÀU ĐỈNH (COLOR_0) tính bằng nhiễu 3D theo vị trí
//   (vệt khoáng nâu sẫm, mảng xương ngà, hạt cát) + làm tối hốc lõm theo độ cong. Không có đường nối UV, không tốn ảnh.
// - Meshopt simplify theo tier, quantize + EXT_meshopt_compression (three r160 GLTFLoader đã gắn MeshoptDecoder).
// Dùng: npm run derive-skulls
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { flatten, join, weld, simplify, prune, dedup, clearNodeTransform, compactPrimitive, getBounds, quantize, reorder, transformMesh } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = 'assets/exhibits/11/hominin-skull.glb';
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'meshopt.encoder': MeshoptEncoder,
});

/** Tiền tố tên nhóm trong GLB nguồn -> id hiện vật. Danh sách này chỉ là TÊN có sẵn trong tệp, không thêm dữ liệu khoa học. */
export const SKULLS = [
  ['Thrinaxodon', 'thrinaxodon'],
  ['Morganucodon', 'morganucodon'],
  ['Notharctus', 'notharctus'],
  ['Aegyptopithecus', 'aegyptopithecus'],
  ['Proconsul', 'proconsul'],
  ['Tchadensis', 'sahelanthropus-tchadensis'],
  ['Afarensis', 'australopithecus-afarensis'],
  ['Habilis', 'homo-habilis'],
  ['Erectus', 'homo-erectus'],
  ['Irhoud', 'jebel-irhoud'],
  ['Sapiens', 'homo-sapiens'],
  ['Neanderthalensis', 'homo-neanderthalensis'],
];
const TIERS = { low: { tris: 30000, error: 0.002 }, high: { tris: 80000, error: 0.001 } }; // error: tỉ lệ theo kích thước mẫu
const MM = 0.001;

const countTris = (doc) => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);

// ---------- nhiễu 3D (value noise có nội suy mượt, fbm) ----------
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const fade = (t) => t * t * (3 - 2 * t);
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf), l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
const fbm = (x, y, z, oct = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const sstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

// Bảng màu hóa thạch (sRGB): xương khoáng hóa ngà-nâu, vệt oxit sắt, hốc bám trầm tích.
const BONE = [0.56, 0.44, 0.31], TAN = [0.42, 0.30, 0.19], STAIN = [0.25, 0.15, 0.09], MATRIX = [0.17, 0.13, 0.10], PALE = [0.68, 0.59, 0.45];

/** Gắn COLOR_0 cho primitive (toạ độ đã ở mét). seed khác nhau cho mỗi hộp sọ để vệt màu không lặp. */
function paintFossil(doc, prim, seed) {
  const pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL'), idx = prim.getIndices().getArray();
  const n = pos.getCount(), P = pos.getArray(), N = nor.getArray();
  // Độ lõm: trung bình (láng giềng - đỉnh)·pháp tuyến / độ dài cạnh. > 0 nghĩa là đỉnh nằm trong hốc.
  const acc = new Float32Array(n), cnt = new Uint16Array(n);
  const edge = (a, b) => {
    const dx = P[b * 3] - P[a * 3], dy = P[b * 3 + 1] - P[a * 3 + 1], dz = P[b * 3 + 2] - P[a * 3 + 2];
    const len = Math.hypot(dx, dy, dz) || 1e-9;
    acc[a] += (dx * N[a * 3] + dy * N[a * 3 + 1] + dz * N[a * 3 + 2]) / len; cnt[a]++;
    acc[b] -= (dx * N[b * 3] + dy * N[b * 3 + 1] + dz * N[b * 3 + 2]) / len; cnt[b]++;
  };
  for (let i = 0; i < idx.length; i += 3) { edge(idx[i], idx[i + 1]); edge(idx[i + 1], idx[i + 2]); edge(idx[i + 2], idx[i]); }
  let cav = Float32Array.from(acc, (v, i) => (cnt[i] ? v / cnt[i] : 0));
  // Làm mượt độ lõm 3 lượt để thành vùng tối mềm thay vì nhiễu từng tam giác.
  for (let pass = 0; pass < 3; pass++) {
    const s = new Float32Array(n), c = new Uint16Array(n);
    for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = idx[i + k], b = idx[i + (k + 1) % 3]; s[a] += cav[b]; c[a]++; s[b] += cav[a]; c[b]++; }
    cav = Float32Array.from(cav, (v, i) => (c[i] ? 0.5 * v + 0.5 * s[i] / c[i] : v));
  }
  const col = new Uint8Array(n * 4);
  const o = seed * 17.31;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3] / MM, y = P[i * 3 + 1] / MM, z = P[i * 3 + 2] / MM; // nhiễu tính theo mm -> cùng mật độ vệt trên mọi hộp sọ
    const big = fbm(x * 0.018 + o, y * 0.018, z * 0.018 - o, 3);          // mảng màu lớn ~5 cm
    const mid = fbm(x * 0.07 - o, y * 0.07 + o, z * 0.07, 4);              // vệt khoáng ~1 cm
    const fine = vnoise(x * 0.9 + o, y * 0.9, z * 0.9);                    // hạt ~1 mm
    let c = mix(TAN, BONE, sstep(0.35, 0.7, big));
    c = mix(c, PALE, sstep(0.68, 0.85, big) * 0.6);
    c = mix(c, STAIN, sstep(0.48, 0.70, mid) * 0.8);
    const cv = sstep(0.02, 0.35, cav[i]);
    c = mix(c, MATRIX, cv * 0.85);
    const g = 0.9 + 0.2 * fine;
    for (let k = 0; k < 3; k++) col[i * 4 + k] = Math.round(255 * Math.min(1, srgbToLin(Math.min(1, c[k] * g)))); // COLOR_0 là tuyến tính
    col[i * 4 + 3] = 255;
  }
  prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(col).setNormalized(true).setBuffer(pos.getBuffer()));
}

/** Pháp tuyến mượt theo trọng số diện tích (normals() của gltf-transform tách đỉnh -> mất chia sẻ đỉnh cần cho độ lõm). */
function smoothNormals(doc, prim) {
  const P = prim.getAttribute('POSITION').getArray(), idx = prim.getIndices().getArray(), N = new Float32Array(P.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; }
  }
  for (let k = 0; k < N.length; k += 3) { const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l; }
  prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(N).setBuffer(prim.getAttribute('POSITION').getBuffer()));
}

const reportPath = path.join(ROOT, 'assets-derived/derive-report.json');
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const summary = [];
for (const [tier, cfg] of Object.entries(TIERS)) {
  for (const [si, [prefix, id]] of SKULLS.entries()) {
    const doc = await io.read(path.join(ROOT, SRC));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    const root = doc.getRoot().listNodes().find((x) => x.getName() === 'GLTF_SceneRootNode');
    for (const g of root.listChildren()) if (!g.getName().startsWith(prefix + ' ')) g.dispose();
    const parts = root.listChildren().map((g) => g.getName());
    await doc.transform(flatten());
    for (const node of doc.getRoot().listNodes()) if (node.getMesh()) clearNodeTransform(node); // nướng phép quay/dịch vào đỉnh
    // Nguồn là "triangle soup" (mỗi tam giác 3 đỉnh riêng, pháp tuyến phẳng): bỏ NORMAL rồi hàn theo vị trí,
    // nếu không simplify chỉ còn cách xoá tam giác (thủng bề mặt). Pháp tuyến mượt tính lại sau khi giảm.
    for (const p of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) p.setAttribute('NORMAL', null);
    await doc.transform(prune({ keepLeaves: false }), join({ keepNamed: false }), weld(), dedup());
    const srcTris = countTris(doc);
    const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
    const b0 = getBounds(scene);
    // Về mét, đáy ở y = 0, căn giữa x/z.
    const cx = (b0.min[0] + b0.max[0]) / 2, cz = (b0.min[2] + b0.max[2]) / 2;
    const M = [MM, 0, 0, 0, 0, MM, 0, 0, 0, 0, MM, 0, -cx * MM, -b0.min[1] * MM, -cz * MM, 1];
    for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, M);
    // Lưới nguồn nhiều viền hở: tăng dần ngưỡng sai số (×1,6) tới 0,6 % kích thước mẫu (≈ 1 mm); vượt mức đó hình bị gãy khối -> sloppy (giữ hình, có thể thủng vài lỗ nhỏ).
    let usedError = cfg.error;
    for (let e = cfg.error; e <= 0.006; e *= 1.6) { usedError = e; await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, cfg.tris / countTris(doc)), error: e, lockBorder: false })); if (countTris(doc) <= cfg.tris * 1.25) break; }
    const afterSimplify = countTris(doc); let sloppyUsed = false;
    if (afterSimplify > cfg.tris * 1.25) { sloppyUsed = true; // mảnh rời, viền hở: simplify thường dừng sớm -> sloppy
      for (const prim of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
        const ia = prim.getIndices(); const out = MeshoptSimplifier.simplifySloppy(new Uint32Array(ia.getArray()), new Float32Array(prim.getAttribute('POSITION').getArray()), 3, null, Math.floor(cfg.tris) * 3, 1)[0];
        ia.setArray(new Uint32Array(out));
      }
      await doc.transform(prune());
    }
    for (const p of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) { compactPrimitive(p); smoothNormals(doc, p); }
    const mat = doc.createMaterial('fossil').setDoubleSided(true).setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.86).setMetallicFactor(0);
    for (const old of doc.getRoot().listMaterials()) if (old !== mat) old.dispose();
    for (const m of doc.getRoot().listMeshes()) { m.setName(id); for (const p of m.listPrimitives()) { p.setMaterial(mat); paintFossil(doc, p, si + 1); } }
    for (const nd of doc.getRoot().listNodes()) if (nd.getMesh()) nd.setName(id);
    await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizeColor: 8 }));
    doc.getRoot().listExtensionsUsed().filter((e) => e.extensionName === 'KHR_draco_mesh_compression').forEach((e) => e.dispose());
    const b = getBounds(doc.getRoot().listScenes()[0]);
    const rel = `assets/exhibits/11/skulls/${id}.glb`;
    const out = path.join(ROOT, 'assets-derived', tier, 'exhibits/11/skulls', `${id}.glb`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await io.write(out, doc);
    const size = b.max.map((v, k) => +(v - b.min[k]).toFixed(4));
    const tris = countTris(doc), bytes = fs.statSync(out).size;
    report.assets[`${tier}:${rel}`] = { source: SRC, parts, sourceTriangles: srcTris, afterSimplify, simplifyError: +usedError.toFixed(4), sloppyUsed, triangles: tris, bytes, sizeMeters: size };
    summary.push({ tier, id, parts: parts.join(' + '), tris, kb: Math.round(bytes / 1024), 'x×y×z (m)': size.join(' × ') });
  }
}
report.skullsGenerated = new Date().toISOString();
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
console.table(summary);
