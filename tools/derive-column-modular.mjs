// Dẫn xuất bộ cột MODULAR (chân + thân + đầu cột) thành MỘT GLB tối ưu cho mỗi tier.
// Nguồn: assets/architecture/column-{base,shaft,capital}.glb (giữ nguyên, không ghi đè).
// Kết quả: assets-derived/<tier>/architecture/column-modular.glb — 3 mesh đặt tên base/shaft/capital,
//   dùng chung 1 vật liệu + 1 bộ texture (dedup), texture WebP 1K (low) / 2K (high),
//   simplify có kiểm soát theo từng bộ phận, quantize + reorder + EXT_meshopt_compression.
// Dùng: npm run derive-columns   (cần python3 + Pillow để đổi cỡ texture)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, flatten, join, weld, simplify, prune, mergeDocuments, unpartition, quantize, reorder } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

const PARTS = ['base', 'shaft', 'capital'];
// Ngân sách tam giác theo bộ phận: đầu cột (lá acanthus, volute) giữ nhiều chi tiết nhất; thân trơn giảm mạnh.
const TIERS = {
  low: { tex: 1024, quality: 82, tris: { base: 8000, shaft: 5000, capital: 26000 }, error: 0.012, partError: { base: 0.004 } }, // chân cột: gờ torus lớn sát mắt -> sai số nhỏ hơn
  high: { tex: 2048, quality: 88, tris: { base: 24000, shaft: 14000, capital: 110000 }, error: 0.005 },
};

const countTris = (doc) => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);
const bounds = (doc) => {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const a = p.getAttribute('POSITION'); const v = [0, 0, 0];
    for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); for (let k = 0; k < 3; k++) { if (v[k] < mn[k]) mn[k] = v[k]; if (v[k] > mx[k]) mx[k] = v[k]; } }
  }
  return { min: mn.map((x) => +x.toFixed(4)), max: mx.map((x) => +x.toFixed(4)) };
};

/** Đổi cỡ ảnh bằng Pillow -> WebP (Node không có sharp; không thêm dependency nặng). */
function toWebP(bytes, size, quality, tmp, name) {
  const inp = path.join(tmp, `${name}.in`), out = path.join(tmp, `${name}.webp`);
  fs.writeFileSync(inp, bytes);
  execFileSync(process.platform === 'win32' ? 'py' : 'python3', ['-c',
    'import sys;from PIL import Image;im=Image.open(sys.argv[1]);im=im.convert("RGBA" if im.mode in ("RGBA","LA","P") else "RGB");'
    + 'im=im.resize((int(sys.argv[3]),int(sys.argv[3])),Image.LANCZOS) if im.width>int(sys.argv[3]) else im;im.save(sys.argv[2],"WEBP",quality=int(sys.argv[4]),method=6)',
    inp, out, String(size), String(quality)]);
  return fs.readFileSync(out);
}

const report = {};
for (const [tier, cfg] of Object.entries(TIERS)) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'colmod-'));
  const doc = await io.read(path.join(ROOT, 'assets/architecture/column-base.glb'));
  const before = {}; const srcBounds = {};
  const tagPart = (d, part) => {
    for (const m of d.getRoot().listMeshes()) m.setName(part);
    for (const n of d.getRoot().listNodes()) n.setName(part);
  };
  tagPart(doc, 'base');
  for (const part of ['shaft', 'capital']) {
    const other = await io.read(path.join(ROOT, `assets/architecture/column-${part}.glb`));
    tagPart(other, part);
    mergeDocuments(doc, other);
  }
  // Gộp scene về một, dedup texture/vật liệu trùng (3 file có cùng 3 ảnh 4096²).
  const root = doc.getRoot(); const scenes = root.listScenes();
  for (const s of scenes.slice(1)) { for (const n of s.listChildren()) scenes[0].addChild(n); s.dispose(); }
  root.setDefaultScene(scenes[0]);
  await doc.transform(unpartition(), dedup(), flatten());
  // Mỗi bộ phận: join các primitive cùng vật liệu, weld, simplify tới ngân sách riêng.
  for (const mesh of root.listMeshes()) {
    const part = mesh.getName();
    const tris = mesh.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? 0) / 3, 0);
    before[part] = (before[part] ?? 0) + tris;
  }
  await doc.transform(join({ keepNamed: true }), weld());
  // THÂN CỘT: atlas UV của Tripo bị kéo giãn khi kéo dài thân theo chiều cao -> bỏ UV/normal gốc, hàn theo vị trí
  // (đường may UV không còn chặn simplify), runtime ColumnFactory sinh UV trụ theo MÉT + texture đá lặp liền mạch.
  const shaftMat = doc.createMaterial('column-shaft-stone').setBaseColorFactor([0.86, 0.82, 0.74, 1]).setRoughnessFactor(0.55).setMetallicFactor(0);
  for (const m of root.listMeshes().filter((x) => x.getName() === 'shaft')) for (const p of m.listPrimitives()) {
    const P = p.getAttribute('POSITION').getArray(), I = p.getIndices().getArray();
    const map = new Map(), remap = new Uint32Array(P.length / 3), outP = [];
    for (let i = 0; i < P.length / 3; i++) {
      const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`;
      if (!map.has(k)) { map.set(k, outP.length / 3); outP.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); }
      remap[i] = map.get(k);
    }
    const outI = [];
    for (let t = 0; t < I.length; t += 3) { const a = remap[I[t]], b = remap[I[t + 1]], c = remap[I[t + 2]]; if (a !== b && b !== c && a !== c) outI.push(a, b, c); }
    for (const sem of p.listSemantics()) if (sem !== 'POSITION') p.setAttribute(sem, null);
    p.getAttribute('POSITION').setArray(new Float32Array(outP));
    p.getIndices().setArray(new Uint32Array(outI));
    p.setMaterial(shaftMat);
  }
  for (const part of PARTS) {
    const meshes = root.listMeshes().filter((m) => m.getName() === part);
    const total = meshes.reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + p.getIndices().getCount() / 3, 0), 0);
    const ratio = Math.min(1, cfg.tris[part] / total);
    if (ratio >= 1) continue;
    // Simplify từng primitive: không khoá toàn bộ biên (lưới Tripo có nhiều đường may UV khiến LockBorder dừng sớm),
    // chỉ khoá các đỉnh trên MẶT CẮT nối giữa các bộ phận (y = đáy/đỉnh của bộ phận) để chân–thân–đầu khớp kín.
    // UV + pháp tuyến đưa vào hàm lỗi để giữ đường may texture và rãnh khía (flute).
    for (const m of meshes) for (const p of m.listPrimitives()) {
      const idx = p.getIndices(), pos = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0'), nrm = p.getAttribute('NORMAL');
      const hasAttr = !!(uv && nrm);
      const n = pos.getCount(), P = new Float32Array(pos.getArray()), A = new Float32Array(n * 5), lock = new Uint8Array(n);
      let y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < n; i++) { y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); }
      const v2 = [0, 0], v3 = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        if (hasAttr) { uv.getElement(i, v2); nrm.getElement(i, v3); A.set([v2[0], v2[1], v3[0], v3[1], v3[2]], i * 5); }
        const y = P[i * 3 + 1];
        if (y < y0 + 0.0015 || y > y1 - 0.0015) lock[i] = 1;
      }
      const want = Math.max(3, Math.floor(idx.getCount() * ratio / 3) * 3);
      const [out] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx.getArray()), P, 3, A, 5, [0.25, 0.25, 0.05, 0.05, 0.05], lock, want, cfg.partError?.[part] ?? cfg.error);
      idx.setArray(new Uint32Array(out));
    }
  }
  srcBounds.all = bounds(doc);
  for (const part of PARTS) {
    const sub = root.listMeshes().filter((m) => m.getName() === part);
    report[`${tier}:${part}`] = { sourceTriangles: before[part], triangles: sub.reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + p.getIndices().getCount() / 3, 0), 0) };
  }
  // Texture 4096² -> WebP 1K/2K (basecolor, normal, metallicRoughness).
  root.listTextures().forEach((t, i) => {
    const kb = t.getImage().byteLength;
    t.setImage(toWebP(t.getImage(), cfg.tex, cfg.quality, tmp, `t${i}`)).setMimeType('image/webp').setURI('');
    report[`${tier}:texture${i}`] = { sourceKB: Math.round(kb / 1024), webpKB: Math.round(t.getImage().byteLength / 1024), size: cfg.tex };
  });
  doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(prune(), dedup(), reorder({ encoder: MeshoptEncoder }), quantize());
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = path.join(ROOT, 'assets-derived', tier, 'architecture/column-modular.glb');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await io.write(out, doc);
  fs.rmSync(tmp, { recursive: true, force: true });
  const bytes = fs.statSync(out).size;
  report[`${tier}:assets/architecture/column-modular.glb`] = {
    sources: PARTS.map((p) => `assets/architecture/column-${p}.glb`), sourceTriangles: Object.values(before).reduce((a, b) => a + b, 0),
    triangles: countTris(doc), bytes, meshes: root.listMeshes().length, materials: root.listMaterials().length, textures: root.listTextures().length, bounds: srcBounds.all,
  };
  console.log(tier, JSON.stringify(report[`${tier}:assets/architecture/column-modular.glb`]), PARTS.map((p) => `${p} ${report[`${tier}:${p}`].sourceTriangles}->${report[`${tier}:${p}`].triangles}`).join(', '));
}
const repPath = path.join(ROOT, 'assets-derived/derive-report.json');
const prev = fs.existsSync(repPath) ? JSON.parse(fs.readFileSync(repPath, 'utf8')) : { assets: {} };
fs.writeFileSync(repPath, JSON.stringify({ ...prev, generated: new Date().toISOString(), assets: { ...prev.assets, ...report } }, null, 2));
