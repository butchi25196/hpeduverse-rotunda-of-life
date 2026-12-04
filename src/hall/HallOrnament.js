// Hoa văn kiến trúc tân cổ điển của sảnh Rotunda (Phase 1, bổ sung 2026-12-01).
// Mọi dải trang trí chạy LIÊN TỤC theo chu vi (lathe tròn hoặc chi tiết lặp đặt theo góc), không ghép đoạn thẳng.
//  - Frieze phù điêu: lá acanthus + đường cuộn (rinceau) vẽ procedural -> normal map + albedo hốc tối (một texture lặp 96 lần/vòng),
//    kèm huy chương 3D: hoa thị (patera) có núm đồng và ammonite cách điệu đặt đúng tâm mỗi ô lặp.
//  - Hàng trứng-mũi tên (egg-and-dart) trên gờ ovolo, vòng lá acanthus 3D quanh chân mái vòm, gờ chỉ trên đỉnh vòm cổng.
//  - Viền đồng vàng mảnh: vài vòng half-round (tiết chế), núm hoa thị.
//  - Ánh sáng hắt (cove) lập trình trong shader: dải đèn vòng giả lập, KHÔNG thêm nguồn sáng/draw call; dùng pháp tuyến
//    sau normal map nên phù điêu có bóng đổ bề mặt thật theo hướng sáng.
// Tất cả chi tiết lặp được gộp vào 2 mesh tĩnh (đá + đồng) -> chỉ thêm 2 draw call.
import * as THREE from 'three';
import { HALL, BAY, TAU } from './hallConfig.js';

// ---------------------------------------------------------------------------------------------
// ÁNH SÁNG HẮT (cove) — dùng chung cho mọi vật liệu kiến trúc được vá
// ---------------------------------------------------------------------------------------------
/** Hai dải đèn vòng: [0] dưới corona (cạnh ray đèn) hắt XUỐNG frieze/architrave; [1] trên đỉnh cornice hắt LÊN chân vòm.
 *  geo: x = bán kính vòng đèn, y = cao độ, z = tầm với (m), w = hướng (+1 lên, −1 xuống). */
export const COVE = {
  // [2] (Final Delta): dải hắt tường dưới architrave, chiếu XUỐNG tranh, đỉnh cổng vòm, đầu cột (lớp ánh sáng kiến trúc).
  uCoveGeo: { value: [new THREE.Vector4(16.8, 9.99, 1.0, -1), new THREE.Vector4(16.5, 10.34, 3.2, 1), new THREE.Vector4(16.15, 9.15, 2.1, -1)] },
  uCoveCol: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] },
  // V2.0 mục 20: 24 đèn tường (wall-sconce.glb) là bộ đèn CÓ chức năng chiếu sáng -> mỗi đèn là một nguồn sáng điểm thật trong
  // shader kiến trúc (vũng sáng trên tường/cột quanh đèn), bật/tắt cùng công tắc đèn chiếu. Không thêm 24 PointLight vào mọi vật liệu.
  uSconcePos: { value: Array.from({ length: 24 }, () => new THREE.Vector3(0, -100, 0)) },
  uSconceCol: { value: new THREE.Color(0, 0, 0) },
  uSconceN: { value: 0 },
};
/** Vị trí thế giới của tâm chụp đèn tường (gọi khi đã đặt 24 đèn) và màu/cường độ hiện hành (0 = tắt). */
export function setSconces(positions, color = null) {
  if (positions) { positions.slice(0, 24).forEach((p, i) => COVE.uSconcePos.value[i].copy(p)); COVE.uSconceN.value = Math.min(24, positions.length); }
  if (color) COVE.uSconceCol.value.copy(color);
}
export function setCove(k = 4300, intensity = [2.4, 1.25, 1.7], kelvin) {
  const c = kelvin ? kelvin(k) : new THREE.Color(1, 0.93, 0.86);
  COVE.uCoveCol.value[0].copy(c).multiplyScalar(intensity[0]);
  COVE.uCoveCol.value[1].copy(c).multiplyScalar(intensity[1]);
  COVE.uCoveCol.value[2].copy(c).multiplyScalar(intensity[2]);
}
setCove();

/** Vá MeshStandardMaterial: thêm đóng góp khuếch tán của 2 dải đèn vòng (tính theo pháp tuyến đã có normal map). */
export function applyCove(mat) {
  if (mat.userData.cove) return mat;
  mat.userData.cove = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, r) => {
    prev?.call(mat, shader, r);
    shader.uniforms.uCoveGeo = COVE.uCoveGeo;
    shader.uniforms.uCoveCol = COVE.uCoveCol;
    shader.uniforms.uSconcePos = COVE.uSconcePos; shader.uniforms.uSconceCol = COVE.uSconceCol; shader.uniforms.uSconceN = COVE.uSconceN;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCoveW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 cw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cw = instanceMatrix * cw;
  #endif
    vCoveW = (modelMatrix * cw).xyz; }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCoveW;\nuniform vec4 uCoveGeo[3];\nuniform vec3 uCoveCol[3];\nuniform vec3 uSconcePos[24];\nuniform vec3 uSconceCol;\nuniform int uSconceN;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  {
    vec2 hz = vCoveW.xz; float hl = max(length(hz), 1e-3);
    for (int i = 0; i < 3; i++) {
      vec4 g = uCoveGeo[i];
      vec2 rp = hz / hl * g.x;
      vec3 Lw = vec3(rp.x - vCoveW.x, g.y - vCoveW.y, rp.y - vCoveW.z);
      float d = max(length(Lw), 0.05);
      vec3 L = normalize((viewMatrix * vec4(Lw / d, 0.0)).xyz);
      float side = smoothstep(-0.05, 0.08, (vCoveW.y - g.y) * g.w);
      float att = side / (1.0 + (d * d) / (g.z * g.z));
      float nl = saturate(dot(normal, L));
      reflectedLight.directDiffuse += uCoveCol[i] * (nl * att) * BRDF_Lambert(material.diffuseColor);
    }
    // Đèn tường: nguồn điểm, suy giảm theo bình phương khoảng cách (có làm mềm), chỉ tính trong bán kính 6 m.
    if (uSconceN > 0 && dot(uSconceCol, uSconceCol) > 0.0) {
      for (int k = 0; k < 24; k++) {
        if (k >= uSconceN) break;
        vec3 Lw = uSconcePos[k] - vCoveW; float d2 = dot(Lw, Lw);
        if (d2 > 36.0) continue;
        vec3 L = normalize((viewMatrix * vec4(Lw, 0.0)).xyz);
        float att = 1.0 / (1.0 + d2 * 0.9) * smoothstep(36.0, 20.0, d2);
        reflectedLight.directDiffuse += uSconceCol * (saturate(dot(normal, L)) * att) * BRDF_Lambert(material.diffuseColor);
      }
    }
  }`);
  };
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|cove2';
  mat.needsUpdate = true;
  return mat;
}

// ---------------------------------------------------------------------------------------------
// FRIEZE: phù điêu acanthus + đường cuộn (heightmap procedural -> normal map + albedo)
// ---------------------------------------------------------------------------------------------
/** Số ô lặp của frieze trên một vòng (8 ô/phân khu) -> tâm mỗi ô trùng vị trí huy chương 3D. */
export const FRIEZE_TILES = 96;

function drawRinceau(ctx, W, H) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighten';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const K = 7;
  const gray = (v) => { const c = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${c},${c},${c})`; };
  // Nét tròn (thân cuộn): vẽ lặp K lớp hẹp dần, sáng dần -> mặt cắt bo tròn.
  const tube = (path, w, peak = 1) => { for (let k = 0; k < K; k++) { ctx.lineWidth = Math.max(1, w * (1 - k / K)); ctx.strokeStyle = gray(peak * (0.35 + 0.65 * (k + 1) / K)); ctx.stroke(path); } };
  // Khối lá: tô lặp các bản thu nhỏ quanh trục lá -> phồng ở giữa, mỏng ở mép.
  const blob = (build, peak = 0.9) => { for (let k = 0; k < K; k++) { const s = 1 - 0.78 * (k / K); ctx.fillStyle = gray(peak * (0.3 + 0.7 * (k + 1) / K)); ctx.fill(build(s)); } };
  const cx = W / 2, cy = H / 2, sx = W / 1024, sy = H / 256;
  // Khung tròn quanh huy chương (cartouche) + vòng hạt trong.
  { const p = new Path2D(); p.arc(cx, cy, 108 * sy, 0, TAU); tube(p, 15 * sy, 0.95); }
  for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU, p = new Path2D(); p.arc(cx + Math.cos(a) * 124 * sy, cy + Math.sin(a) * 124 * sy, 4.5 * sy, 0, TAU); tube(p, 7 * sy, 0.7); }
  // Lá acanthus: thuỳ răng cưa hai bên, gân giữa nổi; hướng theo góc ang, dài len.
  const leaf = (x, y, ang, len, wid, peak = 0.85) => {
    const build = (s) => {
      const p = new Path2D(), n = 7, ca = Math.cos(ang), sa = Math.sin(ang);
      const pt = (u, v) => [x + (u * ca - v * sa), y + (u * sa + v * ca)];
      const edge = (t, side) => { const lobe = 1 - 0.35 * Math.pow(Math.abs(Math.sin(t * Math.PI * 3.5)), 2); return side * wid * s * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.7 * lobe; };
      p.moveTo(...pt(0, 0));
      for (let i = 1; i <= n * 3; i++) { const t = i / (n * 3); p.lineTo(...pt(t * len, edge(t, 1))); }
      for (let i = n * 3; i >= 0; i--) { const t = i / (n * 3); p.lineTo(...pt(t * len, edge(t, -1))); }
      p.closePath(); return p;
    };
    blob(build, peak);
    const rib = new Path2D(); rib.moveTo(x, y); rib.lineTo(x + Math.cos(ang) * len * 0.92, y + Math.sin(ang) * len * 0.92); tube(rib, 4 * sy, peak + 0.1);
  };
  for (const s of [1, -1]) {
    // Thân cuộn chính: rời khung ngang, võng xuống, về mép ô ngang (độ dốc 0 -> liền ô kế tiếp).
    const x0 = cx + s * 120 * sx, x1 = cx + s * 512 * sx, A = 62 * sy;
    const stem = new Path2D(); const pts = [];
    for (let i = 0; i <= 48; i++) { const u = i / 48; pts.push([x0 + (x1 - x0) * u, cy + A * (1 - Math.cos(TAU * u)) / 2 - 8 * sy * Math.sin(TAU * u) * s * 0]); }
    stem.moveTo(...pts[0]); pts.slice(1).forEach((q) => stem.lineTo(...q));
    tube(stem, 17 * sy, 1);
    // Nhánh xoắn ốc (volute) mọc từ đáy võng, cuộn lên về phía khung.
    const bx = x0 + (x1 - x0) * 0.5, by = cy + A;
    const ccx = bx - s * 18 * sx, ccy = cy - 6 * sy;
    const vol = new Path2D(); vol.moveTo(bx, by);
    const turns = 1.55, r0 = Math.hypot(bx - ccx, by - ccy), a0 = Math.atan2(by - ccy, bx - ccx);
    for (let i = 1; i <= 80; i++) { const t = i / 80, r = r0 * (1 - 0.82 * t), a = a0 - s * t * turns * TAU; vol.lineTo(ccx + Math.cos(a) * r, ccy + Math.sin(a) * r * 0.92); }
    tube(vol, 12 * sy, 0.92);
    { const bud = new Path2D(); bud.arc(ccx, ccy, 13 * sy, 0, TAU); blob(() => { const p = new Path2D(); p.arc(ccx, ccy, 13 * sy, 0, TAU); return p; }, 1); tube(bud, 6 * sy, 0.8); }
    // Lá acanthus ôm thân cuộn tại chỗ tách nhánh và dọc thân.
    leaf(bx - s * 6 * sx, by - 2 * sy, s > 0 ? -2.4 : -0.74, 92 * sx, 30 * sy, 0.9);
    leaf(x0 + (x1 - x0) * 0.2, cy + A * 0.32, s > 0 ? 0.55 : Math.PI - 0.55, 86 * sx, 26 * sy, 0.8);
    leaf(x0 + (x1 - x0) * 0.78, cy + A * 0.55, s > 0 ? -0.62 : Math.PI + 0.62, 96 * sx, 28 * sy, 0.8);
    leaf(x0 + (x1 - x0) * 0.86, cy + A * 0.3, s > 0 ? 2.5 : 0.64, 70 * sx, 22 * sy, 0.75);
    // Nụ nhỏ ở mép trên ô
    const bx2 = x0 + (x1 - x0) * 0.92; { const p = new Path2D(); p.arc(bx2, cy - 64 * sy, 10 * sy, 0, TAU); tube(p, 12 * sy, 0.8); }
  }
  // Viền gờ phẳng trên/dưới của băng phù điêu.
  ctx.fillStyle = gray(0.55); ctx.fillRect(0, 0, W, 7 * sy); ctx.fillRect(0, H - 7 * sy, W, 7 * sy);
  ctx.globalCompositeOperation = 'source-over';
}

/** Tạo normal map + albedo (đã có hốc tối) cho frieze. Lặp ngang liền mạch. */
export function friezeTextures(size = 1024) {
  const W = size, H = size / 4;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  drawRinceau(ctx, W, H);
  const src = ctx.getImageData(0, 0, W, H).data;
  let h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) h[i] = src[i * 4] / 255;
  // Làm mịn 2 lượt (3×3, lặp ngang) để bỏ bậc của các lớp nét.
  for (let pass = 0; pass < 2; pass++) {
    const o = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; for (let dx = -1; dx <= 1; dx++) { s += h[yy * W + ((x + dx + W) % W)]; n++; } }
      o[y * W + x] = s / n;
    }
    h = o;
  }
  const nC = document.createElement('canvas'); nC.width = W; nC.height = H;
  const aC = document.createElement('canvas'); aC.width = W; aC.height = H;
  const nI = nC.getContext('2d').createImageData(W, H), aI = aC.getContext('2d').createImageData(W, H);
  const strength = 7.5 * (W / 1024);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const hx = h[y * W + ((x + 1) % W)] - h[y * W + ((x - 1 + W) % W)];
    const hy = h[Math.min(H - 1, y + 1) * W + x] - h[Math.max(0, y - 1) * W + x];
    let nx = -hx * strength, ny = -hy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    nI.data[i * 4] = (nx * 0.5 + 0.5) * 255; nI.data[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; nI.data[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; nI.data[i * 4 + 3] = 255;
    // Albedo: nền chìm hơi tối (hốc), đỉnh phù điêu sáng; tông kem ngà trung tính (không ngả vàng).
    const v = h[i], cav = 0.6 + 0.4 * Math.min(1, v * 1.5);
    aI.data[i * 4] = 240 * cav; aI.data[i * 4 + 1] = 233 * cav; aI.data[i * 4 + 2] = 220 * cav; aI.data[i * 4 + 3] = 255;
  }
  nC.getContext('2d').putImageData(nI, 0, 0); aC.getContext('2d').putImageData(aI, 0, 0);
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { normal: mk(nC, false), albedo: mk(aC, true), heightCanvas: c };
}

// ---------------------------------------------------------------------------------------------
// HÌNH HỌC CHI TIẾT (mặt nổi +z, đáy z = 0) — có thuộc tính color (AO giả) để dùng chung 1 vật liệu
// ---------------------------------------------------------------------------------------------
/** Mặt phù điêu cực toạ độ: bán kính viền edge(θ), độ cao h(ρ, θ)·R0, có váy (skirt) về z = 0 để không hở mép. */
function polarRelief(R0, nr, ns, h, edge = () => 1) {
  const pos = [], col = [], idx = [];
  let zmax = 1e-6;
  const verts = [];
  verts.push([0, 0, h(0, 0) * R0]);
  for (let i = 1; i <= nr; i++) {
    const rho = i / nr;
    for (let j = 0; j < ns; j++) { const th = (j / ns) * TAU, rr = R0 * rho * edge(th); verts.push([Math.cos(th) * rr, Math.sin(th) * rr, h(rho, th) * R0]); }
  }
  const skirt0 = verts.length;
  for (let j = 0; j < ns; j++) { const th = (j / ns) * TAU, rr = R0 * edge(th); verts.push([Math.cos(th) * rr, Math.sin(th) * rr, 0]); }
  for (const v of verts) zmax = Math.max(zmax, v[2]);
  for (const v of verts) { pos.push(...v); const s = 0.62 + 0.38 * Math.min(1, v[2] / zmax); col.push(s, s, s); }
  const ring = (i) => 1 + (i - 1) * ns;
  for (let j = 0; j < ns; j++) idx.push(0, ring(1) + j, ring(1) + ((j + 1) % ns));
  for (let i = 1; i < nr; i++) for (let j = 0; j < ns; j++) {
    const a = ring(i) + j, b = ring(i) + ((j + 1) % ns), c = ring(i + 1) + j, d = ring(i + 1) + ((j + 1) % ns);
    idx.push(a, c, d, a, d, b);
  }
  for (let j = 0; j < ns; j++) { const a = ring(nr) + j, b = ring(nr) + ((j + 1) % ns), c = skirt0 + j, d = skirt0 + ((j + 1) % ns); idx.push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Hoa thị (patera) 2 tầng 8 cánh, lõm ở tâm để đặt núm đồng. */
export function rosetteGeometry(R0, q = 1) {
  const p1 = (th) => Math.pow(Math.abs(Math.cos(4 * th)), 1.4);
  const p2 = (th) => Math.pow(Math.abs(Math.cos(4 * th + Math.PI / 8 * 2)), 1.2);
  return polarRelief(R0, Math.round(7 * q), Math.round(56 * q), (rho, th) => {
    const outer = 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, rho * 0.98)), 0.75) * (0.45 + 0.55 * p1(th));
    const inner = rho < 0.62 ? 0.12 * Math.sin(Math.PI * rho / 0.62) * (0.4 + 0.6 * p2(th)) : 0;
    const cup = rho < 0.24 ? 0.1 : 0;
    return Math.max(outer + inner, cup) + (rho < 0.24 ? 0.06 * (1 - rho / 0.24) : 0);
  }, (th) => 0.84 + 0.16 * p1(th));
}

/** Patera hình học (không hoa lá — yêu cầu 02/12): các vòng đồng tâm bậc thang + dải gân mảnh, lõm tâm cho núm đồng. */
export function pateraGeometry(R0, q = 1) {
  const band = (rho, c, w) => Math.max(0, 1 - Math.abs(rho - c) / w);
  return polarRelief(R0, Math.round(9 * q), Math.round(48 * q), (rho, th) => {
    const bead = 0.16 * Math.sqrt(band(rho, 0.9, 0.08));
    const step = rho < 0.82 ? 0.09 : 0;
    const reed = rho > 0.5 && rho < 0.78 ? 0.035 * (0.5 + 0.5 * Math.cos(24 * th)) : 0;
    const ring = 0.12 * Math.sqrt(band(rho, 0.44, 0.06));
    const cup = rho < 0.3 ? 0.06 : 0;
    return Math.max(bead, step + reed + ring, cup) + 0.01;
  });
}

/** Khung panel chìm cho khối ressaut: gờ bolection hình chữ nhật (4 thanh) + chuỗi hạt chỉ dọc mép trong. Mặt trước theo +z. */
export function ressautPanelGeometry(w, h, q = 1) {
  const bar = 0.045, d = 0.035, parts = [];
  const box = (bw, bh, x, y) => parts.push(new THREE.BoxGeometry(bw, bh, d).translate(x, y, d / 2));
  box(w, bar, 0, h / 2 - bar / 2); box(w, bar, 0, -h / 2 + bar / 2);
  box(bar, h - 2 * bar, -w / 2 + bar / 2, 0); box(bar, h - 2 * bar, w / 2 - bar / 2, 0);
  const r = 0.014, iw = w - 2 * bar - 2.4 * r, ih = h - 2 * bar - 2.4 * r, pitch = 0.05;
  const sph = () => new THREE.SphereGeometry(r, Math.max(5, Math.round(6 * q)), 4);
  const beadAt = (x, y) => parts.push(sph().translate(x, y, r * 0.4));
  const nx = Math.round(iw / pitch), ny = Math.round(ih / pitch);
  for (let i = 0; i <= nx; i++) { const x = -iw / 2 + (i / nx) * iw; beadAt(x, ih / 2); beadAt(x, -ih / 2); }
  for (let j = 1; j < ny; j++) { const y = -ih / 2 + (j / ny) * ih; beadAt(-iw / 2, y); beadAt(iw / 2, y); }
  return mergeSimple(parts);
}

function mergeSimple(parts) {
  const geos = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const g of geos) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return out;
}

/** Ammonite cách điệu: vỏ xoắn phẳng (planispiral), mỗi vòng xoắn bo tròn, gân toả tia, rãnh khớp (suture). */
export function ammoniteGeometry(R0, q = 1) {
  const W = 2.3, lnW = Math.log(W);
  return polarRelief(R0, Math.round(16 * q), Math.round(112 * q), (rho, th) => {
    if (rho < 0.04) return 0.05;
    const s = Math.log(rho) / lnW, t = ((s - th / TAU) % 1 + 1) % 1;
    const whorl = Math.sqrt(Math.max(0, Math.sin(Math.PI * t)));
    const rib = 0.5 + 0.5 * Math.cos(26 * th - 6 * t);
    const fade = rho > 0.93 ? Math.max(0, (1 - rho) / 0.07) : 1;
    return (0.06 + 0.24 * whorl * (0.82 + 0.18 * rib)) * Math.pow(rho, 0.3) * fade + 0.02;
  });
}

/** Trứng (egg) + mũi tên (dart) cho gờ ovolo. Trục dài theo +y (dọc gờ), nổi theo +z. */
export function eggDartGeometry(pitch, q = 1) {
  const ew = pitch * 0.34, eh = pitch * 0.46, ez = pitch * 0.26;
  const egg = new THREE.SphereGeometry(1, Math.round(10 * q), Math.round(4 * q), 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(ew, eh, ez);
  const n = egg.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const s = 0.7 + 0.3 * Math.min(1, egg.attributes.position.getZ(i) / ez); col.set([s, s, s], i * 3); }
  egg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  egg.deleteAttribute('uv');
  // Mũi tên: gờ hình thoi mảnh giữa hai quả trứng.
  const x = pitch / 2, dart = new THREE.BufferGeometry();
  const P = [x, eh * 0.9, 0, x - pitch * 0.07, 0, 0, x, -eh * 0.95, 0, x + pitch * 0.07, 0, 0, x, 0, ez * 0.5];
  dart.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  dart.setIndex([4, 0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0]);
  dart.setAttribute('color', new THREE.Float32BufferAttribute([0.8, 0.8, 0.8, 0.7, 0.7, 0.7, 0.8, 0.8, 0.8, 0.7, 0.7, 0.7, 0.95, 0.95, 0.95], 3));
  const d2 = dart.toNonIndexed(); d2.computeVertexNormals();
  const e2 = egg.toNonIndexed();
  return mergeAll([e2, d2]);
}

/** Lá acanthus đứng cho vòng chân vòm: viền thuỳ răng cưa, gân giữa, ngọn cuộn ra phía trước (+z). */
export function acanthusLeafGeometry(W, H, q = 1) {
  const nu = Math.round(8 * q), nv = Math.round(12 * q), pos = [], col = [], idx = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    const lobes = 1 - 0.34 * Math.pow(Math.abs(Math.sin(v * Math.PI * 3)), 1.6);
    const hw = (W / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)), 0.42) * lobes * (v > 0.88 ? Math.max(0.25, 1 - (v - 0.88) / 0.16) : 1);
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * 2 - 1, au = Math.abs(u);
      const curl = 0.3 * H * Math.pow(v, 2.2);
      const crown = 0.05 * H * (1 - u * u) + 0.025 * H * Math.exp(-u * u * 40); // phồng + gân giữa
      const droop = v > 0.75 ? -0.22 * H * (v - 0.75) : 0;
      const groove = 0.012 * H * Math.cos(u * Math.PI * 3) * (1 - au);
      pos.push(u * Math.max(hw, 0.004), v * H + droop, curl + crown + groove);
      const s = 0.45 + 0.5 * Math.min(1, v * 1.3) * (1 - 0.45 * au) + 0.05 * Math.exp(-u * u * 40); col.push(s, s, s);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Gộp nhiều hình học (cùng thuộc tính position/normal/color) thành một, không chỉ mục. */
function mergeAll(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) C.set(g.attributes.color.array, o * 3); else C.fill(1, o * 3, (o + g.attributes.position.count) * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return out;
}

/** Bộ gom: đặt một hình học mẫu theo nhiều ma trận và ghi thẳng vào mảng (nhanh hơn clone + merge). */
export class Batch {
  constructor() { this.chunks = []; this.count = 0; }
  add(geo, matrices) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    this.chunks.push({ g, matrices }); this.count += g.attributes.position.count * matrices.length;
    return this;
  }
  build() {
    const P = new Float32Array(this.count * 3), N = new Float32Array(this.count * 3), C = new Float32Array(this.count * 3);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    let o = 0;
    for (const { g, matrices } of this.chunks) {
      const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
      for (const m of matrices) {
        nm.getNormalMatrix(m);
        const flip = m.determinant() < 0;
        for (let i = 0; i < p.count; i++) {
          // giữ chiều quay mặt khi ma trận lật (soi gương)
          const k = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i;
          v.fromBufferAttribute(p, k).applyMatrix4(m); P.set([v.x, v.y, v.z], o * 3);
          v.fromBufferAttribute(n, k).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], o * 3);
          if (c) C.set([c.getX(k), c.getY(k), c.getZ(k)], o * 3); else C.fill(1, o * 3, o * 3 + 3);
          o++;
        }
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    out.setAttribute('color', new THREE.BufferAttribute(C, 3));
    out.computeBoundingSphere(); out.computeBoundingBox();
    for (const { g } of this.chunks) g.dispose?.();
    return out;
  }
}

/** Ma trận hệ cục bộ tại góc a (rad) trên vòng bán kính r: +z hướng vào tâm sảnh, +x theo tiếp tuyến. */
export function ringFrame(a, r, y = 0) {
  return new THREE.Matrix4().makeRotationY(a + Math.PI).setPosition(Math.sin(a) * r, y, Math.cos(a) * r);
}

/** Vòng half-round mảnh (viền đồng, hạt chỉ) — TorusGeometry nằm ngang, đủ mịn để không thấy cạnh gãy. */
export function thinRing(r, y, tube, seg = 384, gap = 0) {
  // gap (rad): hở đối xứng quanh +Z (cổng chính). Torus bắt đầu từ +X; rotateY(β) trừ β khỏi góc.
  if (!gap) return new THREE.TorusGeometry(r, tube, 6, seg).rotateX(Math.PI / 2).translate(0, y, 0);
  return new THREE.TorusGeometry(r, tube, 6, seg, TAU - 2 * gap).rotateX(Math.PI / 2).rotateY(-(Math.PI / 2 + gap)).translate(0, y, 0);
}

export { BAY, TAU, HALL };
