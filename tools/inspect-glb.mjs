// Kiểm tra hình học GLB (bounds thế giới, tam giác, vật liệu, texture) mà không sửa file nguồn.
// Dùng: node tools/inspect-glb.mjs [file.glb ...]  -> ghi docs/asset-inspection.json
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const DEFAULT = [
  'assets/architecture/coffer.glb', 'assets/architecture/column.glb', 'assets/architecture/arch.glb',
  'assets/architecture/main-door.glb', 'assets/architecture/cornice.glb', 'assets/architecture/wall-sconce.glb',
  'assets/architecture/track-spot.glb', 'assets/architecture/floor-uplight.glb', 'assets/skeletons/brachiosaurus-skeleton.glb',
  // Phase 1: bộ cột modular + bản tham chiếu nguyên khối
  'assets/architecture/column-full.glb', 'assets/architecture/column-base.glb', 'assets/architecture/column-shaft.glb', 'assets/architecture/column-capital.glb',
];
const files = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT;
const r3 = (v) => v.map((x) => Math.round(x * 1000) / 1000);
const out = {};
for (const rel of files) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) { out[rel] = { status: 'missing' }; continue; }
  const doc = await io.read(abs);
  const root = doc.getRoot();
  const scene = root.getDefaultScene() || root.listScenes()[0];
  const b = getBounds(scene);
  let tris = 0, prims = 0;
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
    prims++;
    const idx = p.getIndices(), pos = p.getAttribute('POSITION');
    tris += Math.floor((idx ? idx.getCount() : pos.getCount()) / 3);
  }
  out[rel] = {
    status: 'ok',
    bytes: fs.statSync(abs).size,
    worldMin: r3(b.min), worldMax: r3(b.max),
    size: r3(b.max.map((v, i) => v - b.min[i])),
    center: r3(b.max.map((v, i) => (v + b.min[i]) / 2)),
    meshes: root.listMeshes().length, primitives: prims, triangles: tris,
    materials: root.listMaterials().map((m) => ({ name: m.getName(), baseColor: r3(m.getBaseColorFactor()), metal: m.getMetallicFactor(), rough: m.getRoughnessFactor(), maps: ['BaseColor', 'Normal', 'MetallicRoughness', 'Occlusion', 'Emissive'].filter((k) => m[`get${k}Texture`]?.()), doubleSided: m.getDoubleSided(), alpha: m.getAlphaMode() })),
    textures: root.listTextures().map((t) => ({ mime: t.getMimeType(), size: t.getSize() })),
    extensions: root.listExtensionsUsed().map((e) => e.extensionName),
    animations: root.listAnimations().length,
  };
  console.log(rel, JSON.stringify({ size: out[rel].size, center: out[rel].center, min: out[rel].worldMin, tris }));
}
fs.writeFileSync(path.join(ROOT, 'docs/asset-inspection.json'), JSON.stringify({ note: 'Đo bằng glTF-Transform (đã giải nén Draco). Bounds theo hệ tọa độ glTF Y-up, đơn vị file gốc.', generated: new Date().toISOString(), assets: out }, null, 2));
