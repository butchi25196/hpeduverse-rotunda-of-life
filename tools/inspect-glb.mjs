// Kiểm tra hình học GLB (bounds thế giới, tam giác, vật liệu, texture) mà không sửa file nguồn.
// Dùng: node tools/inspect-glb.mjs [--out docs/x.json] [file.glb ...]  -> mặc định ghi docs/asset-inspection.json
// Có giải mã Draco + meshopt; file lỗi giải mã ghi status 'decode-error' thay vì dừng cả lượt.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder });
const DEFAULT = [
  'assets/architecture/coffer.glb', 'assets/architecture/column.glb', 'assets/architecture/arch.glb',
  'assets/architecture/main-door.glb', 'assets/architecture/cornice.glb', 'assets/architecture/wall-sconce.glb',
  'assets/architecture/track-spot.glb', 'assets/architecture/floor-uplight.glb', 'assets/skeletons/brachiosaurus-skeleton.glb',
  // Phase 1: bộ cột modular + bản tham chiếu nguyên khối
  'assets/architecture/column-full.glb', 'assets/architecture/column-base.glb', 'assets/architecture/column-shaft.glb', 'assets/architecture/column-capital.glb',
];
const argv = process.argv.slice(2);
const oi = argv.indexOf('--out');
const OUT = oi >= 0 ? argv.splice(oi, 2)[1] : 'docs/asset-inspection.json';
const files = argv.length ? argv : DEFAULT;
const r3 = (v) => v.map((x) => Math.round(x * 1000) / 1000);
const out = {};
for (const rel of files) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) { out[rel] = { status: 'missing' }; continue; }
  let doc;
  try { doc = await io.read(abs); } catch (e) { out[rel] = { status: 'decode-error', error: String(e.message).slice(0, 200) }; console.log(rel, 'decode-error'); continue; }
  const root = doc.getRoot();
  const scene = root.getDefaultScene() || root.listScenes()[0];
  const b = getBounds(scene);
  let tris = 0, prims = 0, noUV = 0, noNormals = 0;
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
    prims++;
    const idx = p.getIndices(), pos = p.getAttribute('POSITION');
    tris += Math.floor((idx ? idx.getCount() : pos.getCount()) / 3);
    if (!p.getAttribute('TEXCOORD_0')) noUV++;
    if (!p.getAttribute('NORMAL')) noNormals++;
  }
  out[rel] = {
    status: 'ok',
    bytes: fs.statSync(abs).size,
    worldMin: r3(b.min), worldMax: r3(b.max),
    size: r3(b.max.map((v, i) => v - b.min[i])),
    center: r3(b.max.map((v, i) => (v + b.min[i]) / 2)),
    meshes: root.listMeshes().length, primitives: prims, triangles: tris, primitivesWithoutUV: noUV, primitivesWithoutNormals: noNormals, nodes: root.listNodes().length,
    materials: root.listMaterials().map((m) => ({ name: m.getName(), baseColor: r3(m.getBaseColorFactor()), metal: m.getMetallicFactor(), rough: m.getRoughnessFactor(), maps: ['BaseColor', 'Normal', 'MetallicRoughness', 'Occlusion', 'Emissive'].filter((k) => m[`get${k}Texture`]?.()), doubleSided: m.getDoubleSided(), alpha: m.getAlphaMode() })),
    textures: root.listTextures().map((t) => ({ mime: t.getMimeType(), size: t.getSize() })),
    extensions: root.listExtensionsUsed().map((e) => e.extensionName),
    animations: root.listAnimations().length,
    generator: root.getAsset().generator || '',
  };
  console.log(rel, JSON.stringify({ size: out[rel].size, center: out[rel].center, min: out[rel].worldMin, tris }));
}
fs.writeFileSync(path.join(ROOT, OUT), JSON.stringify({ note: 'Đo bằng glTF-Transform (đã giải nén Draco). Bounds theo hệ tọa độ glTF Y-up, đơn vị file gốc.', generated: new Date().toISOString(), assets: out }, null, 2));
