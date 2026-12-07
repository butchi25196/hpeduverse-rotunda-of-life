// GalleryDressing — lớp trình bày Three.js cho 11 phòng V5 (Final Delta, mục 1/5/9/11/13). CHỈ trình bày:
// không đổi bố cục, va chạm, hotspot, dữ liệu học tập hay hiện vật của V5 (renderer raw/CPU giữ nguyên hình học V5).
//
//  • Vật liệu PBR: ánh xạ vật liệu canvas V5 (sàn, cẩm thạch tối, gỗ, đồng, vàng, kính, trần) sang MaterialLibrary/TX thực tế.
//  • Cột: bộ cột modular ColumnFactory (cùng bộ với sảnh) thay cột trụ procedural V5; vị trí/va chạm lấy từ V5.
//  • Cửa ra: bộ cửa vòm hai cánh + ô kính quạt dùng chung DoorFactory với 11 cổng ở sảnh.
//  • Khung tranh: tranh tường bán nguyệt có nẹp gờ mạ vàng trên/dưới; khung phẳng V5 đã nâng cấp nhiều bậc trong v5-app.
//  • Trần: giếng trời mờ (laylight) có lưới đồng; sàn có viền cẩm thạch tối tạo chiều sâu.
//  • Ánh sáng phân lớp: nền (hemi thấp) · kiến trúc (laylight + đèn hắt tường tranh) · nhấn hiện vật (spot hẹp vào bệ chính
//    và bệ phụ) · phụ trợ (đèn cửa). Tổng ≤ 7 nguồn sáng để giữ UHD 620 chế độ Low.
import * as THREE from 'three';
import { material, scaledMaterial } from '../materials/MaterialLibrary.js';
import { columnFactory } from '../architecture/ColumnFactory.js';
import { assets } from '../core/AssetManager.js';
import { createDoorSets } from '../architecture/DoorFactory.js';
import { onView, passage } from '../architecture/SeeThrough.js';
import { createBeams, beamRadius } from '../lighting/LightBeams.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { WORLD_SCALE, STANCHION_OFFSET_M } from '../data/exhibits.js';

const HALL_GLIMPSE = new URL('../ui/img/menu-hall.jpg', import.meta.url).href;
let hallGlimpse = null;
function hallGlimpseTexture() {
  if (!hallGlimpse) {
    hallGlimpse = new THREE.TextureLoader().load(HALL_GLIMPSE, (t) => {
      // cắt giữa ảnh sảnh theo tỉ lệ vách (≈ 0.88) để không méo
      const a = (2 * 2.33) / 5.27, ia = t.image.width / t.image.height;
      t.repeat.set(Math.min(1, a / ia), 1); t.offset.set((1 - t.repeat.x) / 2, 0); t.needsUpdate = true;
    });
    hallGlimpse.colorSpace = THREE.SRGBColorSpace;
  }
  return hallGlimpse;
}

const keep = (m) => { m.userData.keep = true; return m; };
// Hình học V5 có pháp tuyến tường minh nhưng thứ tự đỉnh không thống nhất; với DoubleSide three lật pháp tuyến theo
// mặt nhìn thấy -> một số mảng tường nhận sáng từ phía sau (sọc sáng phía trên cửa). Giữ đúng pháp tuyến V5.
const v5Normals = (m) => {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/\*= faceDirection/g, '*= 1.0')); };
  m.customProgramCacheKey = () => 'v5-normals';
  return m;
};
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, keep(f())); return cache.get(k); };
const onceV5 = (k, f) => once(k, () => v5Normals(f()));

/** Tile V5: box()/quad() dùng UV = mét / 2 → texture TX theo mét cần repeat = 2 / tileMeters. */
function tiled(name, color, rough, extra = {}) {
  const base = material(name); // MaterialLibrary: texture TX gắn khi tải xong
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: 0.6, side: THREE.DoubleSide, ...extra });
  m.name = `gallery:${name}`;
  const apply = () => {
    if (!base.map) return false;
    const t = base.map.clone(); const tile = base.map.userData.tileMeters || 2;
    t.repeat.set(2 / tile, 2 / tile); t.needsUpdate = true; m.map = t; m.needsUpdate = true; return true;
  };
  if (!apply()) { const iv = setInterval(() => { if (apply()) clearInterval(iv); }, 120); setTimeout(() => clearInterval(iv), 15000); }
  return m;
}

/** Vật liệu PBR thay vật liệu canvas V5 theo id (null = giữ vật liệu V5, ví dụ tranh/bảng tên/đèn/vật liệu xương). */
export function galleryMaterial(id) {
  return BATCH_IDS.has(id) ? onceV5(`v5:${id}`, () => makeMaterial(id)) : makeMaterial(id);
}
const BATCH_IDS = new Set(['marble', 'dark-marble', 'wood', 'limestone', 'ivory', 'roof', 'gold', 'bronze', 'glass', 'recess', 'wall-plaster']);

function makeMaterial(id) {
  switch (id) {
    case 'marble': return once(id, () => tiled('floor-ivory', 0xcfc6b8, 0.3, { envMapIntensity: 0.8 }));
    case 'dark-marble': return once(id, () => tiled('marble-black', 0x9a948c, 0.2, { envMapIntensity: 0.9 }));
    case 'wood': return once(id, () => tiled('walnut', 0xb59a88, 0.45));
    case 'limestone': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:limestone', color: 0xe4d8c2, roughness: 0.82, side: THREE.DoubleSide, envMapIntensity: 0.4 }));
    case 'wall-plaster': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:wall-plaster', color: 0xd8cbb2, roughness: 0.88, side: THREE.DoubleSide, envMapIntensity: 0.35 }));
    case 'ivory': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:ivory', color: 0xece2cc, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.5 }));
    case 'roof': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:ceiling', color: 0xe6dcc8, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xcfc2aa, emissiveIntensity: 0.22 }));
    case 'gold': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:gilt', color: 0xe3bb63, metalness: 1, roughness: 0.22, envMapIntensity: 1.4, side: THREE.DoubleSide }));
    case 'bronze': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:bronze', color: 0xa77a42, metalness: 1, roughness: 0.3, envMapIntensity: 1.2, side: THREE.DoubleSide }));
    case 'glass': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:glass', color: 0xdbe9e8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.8, side: THREE.DoubleSide }));
    case 'recess': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:recess', color: 0x2a2622, roughness: 0.9, side: THREE.DoubleSide }));
    // V2.0 mục 20–21: mặt phát sáng của bộ đèn (đèn trần, dải đèn tủ kính, đèn bàn) — trước là MeshBasic luôn sáng, không theo công tắc.
    case 'lamp': return once(id, () => new THREE.MeshStandardMaterial({ name: 'gallery:lamp', color: 0x3a3128, emissive: 0xffe2b0, emissiveIntensity: 1.6, roughness: 0.4, side: THREE.DoubleSide }));
    default: return null;
  }
}

/** Bật/tắt mặt phát sáng của mọi bộ đèn phòng (một vật liệu dùng chung). */
export function setLampState(on) { const m = galleryMaterial('lamp'); m.emissiveIntensity = on ? 1.6 : 0; m.color.set(on ? 0x3a3128 : 0x2a2724); }

/**
 * Nguồn sáng THẬT cho từng bộ đèn đã dựng trong phòng (V2.0 mục 20): mỗi đèn trần rọi hiện vật gần nhất (≤ 7,5 m theo phương ngang)
 * hoặc rọi thẳng xuống lối đi; dải đèn tủ kính rọi xuống mẫu vật trong tủ; đèn bàn rọi mặt bàn. Mỗi đèn có định danh để kiểm tra.
 * fixtures: [{ kind:'ceiling'|'case'|'desk', x, y, z }], targets: [{ x, y, z, id }].
 */
let rectAreaReady = false;
export function fixtureLights(fixtures, targets, { room = 0, prefix = 'room' } = {}) {
  const lights = [], beams = [], used = new Map();
  const tag = (l, id, kind, target) => { l.userData.fixture = { id, room, kind, target }; lights.push(l); return l; };
  fixtures.forEach((f, i) => {
    const id = `${prefix}${String(room).padStart(2, '0')}-${f.kind}-${String(i).padStart(2, '0')}`;
    if (f.kind === 'case') {
      const l = new THREE.SpotLight(0xfff1dc, 34, 3.2, 0.78, 0.6, 2);
      l.position.set(f.x, f.y - 0.04, f.z); l.target.position.set(f.x, 0.6, f.z); l.userData.power = 34; l.userData.layer = 'case';
      tag(l, id, 'đèn tủ kính', f.target || 'mẫu vật trong tủ');
      return;
    }
    if (f.kind === 'tube') {
      // 03/12: đèn tuýp dài trên khung mẫu vật treo tường = nguồn sáng dải thật (RectAreaLight dài bằng ống đèn), rọi xuống mặt mẫu vật.
      if (!rectAreaReady) { RectAreaLightUniformsLib.init(); rectAreaReady = true; }
      const l = new THREE.RectAreaLight(0xfff2de, 160, f.len, 0.1);
      l.position.set(f.x, f.y, f.z); l.lookAt(f.aim.x, f.aim.y, f.aim.z);
      l.target = new THREE.Object3D(); l.target.position.set(f.aim.x, f.aim.y, f.aim.z);
      l.userData.power = 160; l.userData.layer = 'tube';
      tag(l, id, 'đèn tuýp dài (mẫu treo tường)', f.target || 'mẫu vật treo tường');
      return;
    }
    if (f.kind === 'desk') {
      const l = new THREE.SpotLight(0xffd9a0, 9, 2.5, 0.9, 0.8, 2);
      l.position.set(f.x, f.y - 0.06, f.z); l.target.position.set(f.x - 0.5, 1.16, f.z + 0.3); l.userData.power = 9; l.userData.layer = 'desk';
      tag(l, id, 'đèn bàn nghiên cứu', 'mặt bàn nghiên cứu');
      return;
    }
    // Đèn trần: hiện vật gần nhất (mỗi hiện vật tối đa 2 đèn), không có thì rọi lối đi.
    let best = null, bd = 7.5;
    for (const t of targets) { const d = Math.hypot(t.x - f.x, t.z - f.z); if (d < bd && (used.get(t) || 0) < 2) { bd = d; best = t; } }
    const tx = best ? best.x : f.x, ty = best ? best.y : 0, tz = best ? best.z : f.z;
    const d = Math.hypot(tx - f.x, ty - f.y, tz - f.z), E = best ? 15 : 5;
    const cd = Math.round(E * d * d);
    const l = new THREE.SpotLight(0xfff0dc, cd, 0, best ? 0.36 : 0.6, best ? 0.55 : 0.85, 2);
    l.position.set(f.x, f.y - 0.06, f.z); l.target.position.set(tx, ty, tz); l.userData.power = cd; l.userData.layer = best ? 'accent' : 'path';
    tag(l, id, best ? 'đèn trần rọi hiện vật' : 'đèn trần rọi lối đi', best ? best.id : 'sàn / lối đi');
    if (best) {
      used.set(best, (used.get(best) || 0) + 1);
      const L = d * 0.92;
      beams.push({ from: l.position.clone(), to: l.target.position.clone().sub(l.position).setLength(L).add(l.position), radius: beamRadius(l.angle, L, 0.7), color: l.color, gain: 0.7 });
    }
  });
  return { lights, beams };
}

/** Kính mờ giếng trời kiểu bảo tàng thế kỷ 19: nền trắng sữa ấm, lưới chì hình thoi mảnh, viền ô đậm hơn. */
function laylightTexture() {
  return once('laylight-tex', () => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 20, 128, 128, 180); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#efe4cf');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,96,60,.35)'; g.lineWidth = 2;
    for (let k = -256; k <= 512; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k, 256); g.lineTo(k + 256, 0); g.stroke(); }
    g.strokeStyle = 'rgba(110,84,48,.55)'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 250);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  });
}

/** Nẹp cong (lathe quanh trục Y) theo cung tường bán nguyệt: profile [[dr, dy], …] tính từ bán kính R. */
function curvedRail(R, y, profile, from, len) {
  const pts = profile.map(([dr, dy]) => new THREE.Vector2(R - dr, y + dy));
  return new THREE.LatheGeometry(pts, 96, from, len);
}

/**
 * 03/12 · Mái vòm cung cho phòng cao (phòng 06): vòm trụ elip trên phần chữ nhật (z 0..D) nối liền nửa vòm cầu elip trên hậu cung
 * bán nguyệt (z < 0), chân vòm ở cao độ tường H, đỉnh H + rise. Thêm sườn vòm mạ vàng (ngang + toả từ đỉnh hậu cung) và vách
 * bán nguyệt (lunette) lấp phần vòm phía trên tường cửa. Pháp tuyến hướng vào trong phòng.
 */
function buildVault({ R, D, H, rise }) {
  const group = new THREE.Group(); group.name = 'gallery-vault';
  const pos = [], nor = [], uv = [], idx = [];
  // Vòm trụ: θ 0..π qua mặt cắt, dọc z 0..D-0.3.
  const nt = 48, nzs = Math.max(4, Math.round(D / 2)), zEnd = D - 0.3;
  for (let j = 0; j <= nzs; j++) for (let i = 0; i <= nt; i++) {
    const t = (Math.PI * i) / nt, x = -R * Math.cos(t), y = H + rise * Math.sin(t), z = (zEnd * j) / nzs;
    pos.push(x, y, z); const n = new THREE.Vector3(-x / (R * R), -(y - H) / (rise * rise), 0).normalize(); nor.push(n.x, n.y, n.z); uv.push(i / nt, z / 4);
  }
  for (let j = 0; j < nzs; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  // Nửa vòm cầu: góc phương vị φ (-π/2..π/2 quanh hậu cung), độ cao α 0..π/2.
  const base = pos.length / 3, na = 16;
  for (let k = 0; k <= na; k++) for (let i = 0; i <= nt; i++) {
    const al = (Math.PI / 2) * (k / na), ph = -Math.PI / 2 + (Math.PI * i) / nt, r = R * Math.cos(al), x = r * Math.sin(ph), z = -r * Math.cos(ph), y = H + rise * Math.sin(al);
    pos.push(x, y, z); const n = new THREE.Vector3(-x / (R * R), -(y - H) / (rise * rise), -z / (R * R)).normalize(); nor.push(n.x, n.y, n.z); uv.push(i / nt, k / na);
  }
  for (let k = 0; k < na; k++) for (let i = 0; i < nt; i++) { const a = base + k * (nt + 1) + i, b = a + nt + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const shell = new THREE.Mesh(g, galleryMaterial('roof')); shell.name = 'vault-shell'; group.add(shell);
  // Vách lunette phía trên tường cửa.
  const sh = new THREE.Shape(); sh.moveTo(-R, 0); for (let i = 0; i <= nt; i++) { const t = Math.PI - (Math.PI * i) / nt; sh.lineTo(R * Math.cos(t), rise * Math.sin(t)); } sh.lineTo(-R, 0);
  const lun = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24).translate(0, H, D - 0.28), galleryMaterial('wall-plaster')); lun.name = 'vault-lunette'; group.add(lun);
  // Sườn vòm mạ vàng.
  const ribs = [], rr = 0.16, ring = (pts) => ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, rr, 6, false));
  const arc = (z, s = 1) => Array.from({ length: 33 }, (_, i) => { const t = (Math.PI * i) / 32; return new THREE.Vector3(-R * s * Math.cos(t), H + rise * s * Math.sin(t) - 0.05, z); });
  for (const z of [0, zEnd * 0.5, zEnd - 0.1]) ring(arc(z, 0.995));
  for (let m = 1; m < 6; m++) { const ph = -Math.PI / 2 + (Math.PI * m) / 6; ring(Array.from({ length: 17 }, (_, k) => { const al = (Math.PI / 2) * (k / 16) * 0.97, r = R * 0.995 * Math.cos(al); return new THREE.Vector3(r * Math.sin(ph), H + rise * 0.995 * Math.sin(al) - 0.05, -r * Math.cos(ph)); })); }
  for (const r of ribs) group.add(new THREE.Mesh(r, galleryMaterial('gold')));
  // Gờ chân vòm chạy quanh phòng.
  const lip = [new THREE.BoxGeometry(0.4, 0.22, D).translate(-R + 0.3, H + 0.05, D / 2), new THREE.BoxGeometry(0.4, 0.22, D).translate(R - 0.3, H + 0.05, D / 2)];
  for (const l of lip) group.add(new THREE.Mesh(l, galleryMaterial('ivory')));
  return { group, info: { wall: H, crown: +(H + rise).toFixed(2), rise, ribs: ribs.length } };
}

/**
 * Dựng lớp trình bày cho phòng hiện hành.
 * @param {{group:THREE.Group, zone:number, tier:'low'|'high', dim:{R:number,D:number,H:number}, dress:{columns:{x:number,z:number,h:number}[], plinths:{x:number,z:number,w:number,dep:number,main:boolean}[], cases:{x:number,z:number}[]}, isCurrent:()=>boolean}} o
 * @returns {{lights:THREE.Light[], info:object, ready:Promise<void>}}
 */
export function dressGallery({ group, zone, tier, dim: { R, D, H, vault }, dress, isCurrent, see, fixtures, targets }) {
  const root = new THREE.Group(); root.name = 'gallery-dressing'; group.add(root);
  const gilt = galleryMaterial('gold'), bronze = galleryMaterial('bronze'), dark = galleryMaterial('dark-marble');
  const info = { columns: 0, doors: null, lights: 0, laylight: true };

  // --- Sàn: viền cẩm thạch tối (chữ U dọc tường bên + cung bán nguyệt) tạo chiều sâu.
  const inlay = [];
  const flat = (g) => g.rotateX(-Math.PI / 2).translate(0, 0.004, 0);
  const bw = 0.55, inset = 2.2;
  inlay.push(flat(new THREE.RingGeometry(R - inset - bw, R - inset, 64, 1, 0, Math.PI)));
  for (const s of [-1, 1]) inlay.push(flat(new THREE.PlaneGeometry(bw, D - 2.5)).translate(s * (R - inset - bw / 2), 0, (D - 2.5) / 2));
  inlay.push(flat(new THREE.PlaneGeometry(2 * (R - inset), bw)).translate(0, 0, D - 2.5 - bw / 2));
  for (const g of inlay) root.add(new THREE.Mesh(g, dark));

  // --- Trần: giếng trời mờ phát sáng nhẹ + lưới đồng; ánh sáng thật do đèn định hướng/hemi đảm nhận.
  // 03/12: phòng có mái vòm (vault) thì giếng trời là dải kính dọc đỉnh vòm, ngay dưới mặt vòm; còn lại là trần phẳng như cũ.
  const lw = vault ? R * 0.3 : R * 0.9, lz0 = vault ? 0 : -R * 0.55, lz1 = D - 3.5;
  const nx = vault ? 2 : 6, nz = Math.max(4, Math.round((lz1 - lz0) / 3.2));
  const Hc = vault ? H + vault.rise * 0.985 : H;
  const layTex = laylightTexture().clone(); layTex.repeat.set(nx, nz); layTex.needsUpdate = true;
  const layMat = new THREE.MeshStandardMaterial({ name: 'gallery:laylight', color: 0xf6efe2, map: layTex, emissive: 0xffeed6, emissiveMap: layTex, emissiveIntensity: 0.5, roughness: 0.9 });
  const lay = new THREE.Mesh(new THREE.PlaneGeometry(lw, lz1 - lz0).rotateX(Math.PI / 2).translate(0, Hc - 0.03, (lz0 + lz1) / 2), layMat);
  root.add(lay);
  const grid = [];
  for (let i = 0; i <= nx; i++) grid.push(new THREE.BoxGeometry(0.09, 0.12, lz1 - lz0).translate(-lw / 2 + (lw * i) / nx, Hc - 0.08, (lz0 + lz1) / 2));
  for (let j = 0; j <= nz; j++) grid.push(new THREE.BoxGeometry(lw, 0.12, 0.09).translate(0, Hc - 0.08, lz0 + ((lz1 - lz0) * j) / nz));
  grid.push(new THREE.BoxGeometry(lw + 0.7, 0.3, 0.35).translate(0, Hc - 0.15, lz0), new THREE.BoxGeometry(lw + 0.7, 0.3, 0.35).translate(0, Hc - 0.15, lz1));
  for (const s of [-1, 1]) grid.push(new THREE.BoxGeometry(0.35, 0.3, lz1 - lz0).translate(s * (lw / 2 + 0.17), Hc - 0.15, (lz0 + lz1) / 2));
  for (const g of grid) root.add(new THREE.Mesh(g, bronze));
  if (vault) { const v = buildVault({ R, D, H, rise: vault.rise }); root.add(v.group); info.vault = v.info; }

  // --- Tranh tường bán nguyệt (V5 kéo từ y 0.65 đến H − 0.45): khung nẹp mạ vàng nhiều bậc trên/dưới + chỉ đồng.
  const yb = 0.65, yt = H - 0.45, rr = R - 0.07;
  const railProfile = (sgn) => [[0, 0], [0.06, 0], [0.06, sgn * 0.03], [0.13, sgn * 0.05], [0.16, sgn * 0.1], [0.12, sgn * 0.14], [0.12, sgn * 0.18], [0.02, sgn * 0.2], [0, sgn * 0.2]];
  const prof = (sgn) => (sgn > 0 ? railProfile(1) : railProfile(-1).reverse());
  root.add(new THREE.Mesh(curvedRail(rr, yb - 0.02, prof(-1), Math.PI / 2, Math.PI), gilt));
  root.add(new THREE.Mesh(curvedRail(rr, yt + 0.02, prof(1), Math.PI / 2, Math.PI), gilt));
  root.add(new THREE.Mesh(curvedRail(rr, yb + 0.12, [[0, 0], [0.03, 0], [0.03, 0.03], [0, 0.03]], Math.PI / 2, Math.PI), bronze));
  root.add(new THREE.Mesh(curvedRail(rr, yt - 0.15, [[0, 0], [0.03, 0], [0.03, 0.03], [0, 0.03]], Math.PI / 2, Math.PI), bronze));

  // Nẹp tường bên nối tiếp nẹp tranh bán nguyệt (cùng cao độ) chạy dọc hai tường bên tới tường cửa: phòng liền một hệ gờ.
  for (const sx of [-1, 1]) for (const [y, h, d, m] of [[yb - 0.12, 0.2, 0.16, gilt], [yt + 0.12, 0.2, 0.16, gilt], [yb + 0.135, 0.03, 0.03, bronze], [yt - 0.135, 0.03, 0.03, bronze]]) {
    root.add(new THREE.Mesh(new THREE.BoxGeometry(d, h, D - 0.6).translate(sx * (R - 0.28 - d / 2), y, (D - 0.6) / 2), m));
  }

  // --- Tranh phục dựng thật của phòng (MU-xx, ảnh 3:1 theo manifest) treo giữa vách bán nguyệt như tranh sơn dầu lớn,
  // đúng tỉ lệ ảnh (không kéo giãn 63 m như dải tranh tạm V5). Nạp được thì dải tranh tạm V5 đổi thành tường trát;
  // lỗi tải thì giữ nguyên dải tranh tạm V5 (có ghi rõ "minh hoạ tạm").
  const id = String(zone).padStart(2, '0');
  info.painting = { id: `MU-${id}`, status: 'loading' };
  const painting = assets.texture(`MU-${id}`).then((tex) => {
    if (!isCurrent()) return;
    // Mục 5.1: tranh phủ TRỌN vách cong (nửa vòng π, từ tường bên này sang tường bên kia), nằm giữa hai nẹp vàng.
    // Ảnh 3:1 lên dải cong dài hơn: cắt bớt trời/đất (giữ ≥ 72 % chiều cao ảnh) để độ kéo ngang ≤ ~1.35.
    const r0 = R - 0.35, y0 = yb + 0.24, ph = (yt - 0.24) - y0, arcLen = Math.PI * r0, A = arcLen / ph;
    const crop = Math.max(0.72, Math.min(1, (3 * 1.35) / A)), stretch = (A * crop) / 3;
    const t = tex.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-1, crop); t.offset.set(1, (1 - crop) / 2);
    t.anisotropy = 8; t.needsUpdate = true;
    const pm = new THREE.MeshStandardMaterial({ name: 'gallery:painting', map: t, roughness: 0.6, side: THREE.BackSide, envMapIntensity: 0.2 });
    root.add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, ph, 128, 1, true, Math.PI / 2, Math.PI).translate(0, y0 + ph / 2, 0), pm));
    // Khung cong nhiều bậc chạy trọn cung: nẹp trên/dưới (lathe) + hai trụ đứng ở hai đầu (giáp tường bên).
    const a0 = Math.PI / 2, al = Math.PI;
    const prof = [[0, 0], [0.05, 0], [0.05, 0.04], [0.14, 0.07], [0.2, 0.14], [0.16, 0.2], [0.16, 0.25], [0.04, 0.28], [0, 0.28]];
    root.add(new THREE.Mesh(curvedRail(r0 + 0.02, y0 + ph, prof, a0, al), gilt));
    root.add(new THREE.Mesh(curvedRail(r0 + 0.02, y0, prof.map(([a, b]) => [a, -b]).reverse(), a0, al), gilt));
    for (const s of [-1, 1]) {
      const post = new THREE.BoxGeometry(0.2, ph + 0.56, 0.3).translate(s * (r0 - 0.04), y0 + ph / 2, 0.12);
      root.add(new THREE.Mesh(post, gilt));
    }
    // Dải tranh tạm V5 -> tường trát (giữ nguyên hình học, chỉ đổi vật liệu).
    group.traverse((o) => { if (o.isMesh && String(o.userData.v5id || '').startsWith('mural-')) o.material = galleryMaterial('wall-plaster'); });
    info.painting = { id: `MU-${id}`, status: 'ok', size: [+arcLen.toFixed(2), +ph.toFixed(2)], y: +y0.toFixed(2), coverage: { arcRad: +al.toFixed(4), fullApse: true, from: [+(-r0).toFixed(2), 0], to: [+r0.toFixed(2), 0] }, crop: +crop.toFixed(3), stretch: +stretch.toFixed(3) };
  }).catch((e) => { info.painting = { id: `MU-${id}`, status: 'missing', error: e.message }; });

  // --- Cửa ra: bộ cửa dùng chung (hệ cục bộ: mặt tường trong tại z = D − 0.275, +z cục bộ hướng vào phòng).
  const doorM = new THREE.Matrix4().makeTranslation(0, 0, D - 0.275).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  const doors = createDoorSets({ halfWidth: 2.4, spring: 3.0, wallThick: 0.55 }, [doorM], 'gallery-exit-door');
  root.add(doors);
  info.doors = doors.userData.door;
  // Mục 3.3: hành lang ngắn sau cửa ra + vách hiện ảnh chụp thật của sảnh nhìn từ cổng này (chụp nền khi ở sảnh);
  // chưa có ảnh thì dùng ảnh sảnh dựng sẵn. Không dựng sảnh song song: chỉ 1 mặt phẳng + 4 mặt hành lang.
  // Hành lang V5 sẵn có sau cửa (sàn D+1.3, vách ±2.33, mái 5.27, tấm tối ở D+2.575): vách ảnh đặt ngay trước tấm tối.
  const pass = passage({ halfW: 2.33, height: 5.27, depth: 2.27, fallback: hallGlimpseTexture() });
  pass.group.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, D + 0.275).multiply(new THREE.Matrix4().makeRotationY(Math.PI)));
  root.add(pass.group);
  info.seeThrough = { hallView: 'glimpse' };
  let offView = null;
  offView = onView(`hall:${zone}`, (t) => { if (!isCurrent()) { offView?.(); return; } pass.setTexture(t); info.seeThrough.hallView = 'captured'; });

  // Khung vòm cửa: archivolt đá ngà nhiều gờ + đá khoá đỉnh vòm + hai trụ áp tường có đế và mũ.
  const ivoryM = galleryMaterial('ivory'), zA = D - 0.32;
  const arcs = [[2.62, 0.09], [2.8, 0.06]].map(([r, t]) => new THREE.TorusGeometry(r, t, 10, 48, Math.PI).translate(0, 3.0, zA));
  for (const g of arcs) root.add(new THREE.Mesh(g, ivoryM));
  root.add(new THREE.Mesh(new THREE.TorusGeometry(2.71, 0.035, 8, 48, Math.PI).translate(0, 3.0, zA - 0.04), gilt));
  root.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3).translate(0, 3.0 + 2.72, zA), ivoryM)); // đá khoá
  for (const sx of [-1, 1]) {
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.0, 0.22).translate(sx * 2.71, 1.5, zA), ivoryM));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.32, 0.3).translate(sx * 2.71, 0.16, zA), dark));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.32).translate(sx * 2.71, 3.0, zA), ivoryM));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.25).translate(sx * 2.71, 2.88, zA - 0.01), gilt));
  }

  // --- Bệ: chân đá tối + gờ đồng (bổ sung cho bệ V5) — dựng ở v5-app; ở đây thêm bóng tiếp xúc mềm dưới bệ.
  // --- Cột modular (cùng ColumnFactory với sảnh). Cột cao được phóng đồng nhất để giữ tỉ lệ thân ≈ 1:10.
  const f = columnFactory(tier);
  const ready = f.load().then(() => {
    if (!isCurrent()) return;
    const byH = new Map();
    for (const c of dress.columns) {
      const s = Math.max(1, c.h / 9.25 * 0.85);
      const key = (c.h / s).toFixed(3);
      if (!byH.has(key)) byH.set(key, { h: c.h / s, s, mats: [] });
      byH.get(key).mats.push(new THREE.Matrix4().makeTranslation(c.x, 0, c.z).multiply(new THREE.Matrix4().makeScale(s, s, s)));
    }
    for (const { h, mats } of byH.values()) {
      const cols = f.create(h, mats, { name: 'gallery-columns' });
      cols.traverse((o) => { if (o.isMesh) o.userData.keep = true; }); // geometry/material thuộc cache ColumnFactory
      root.add(cols);
    }
    info.columns = dress.columns.length;
    info.columnScale = [...byH.values()].map((v) => +v.s.toFixed(2));
  }).catch((e) => { info.columnError = e.message; });

  // --- Ánh sáng phân lớp.
  const lights = [];
  const spot = (pos, tgt, cd, angle, pen, color = 0xfff1dc, layer = 'accent') => {
    const l = new THREE.SpotLight(color, cd, 0, angle, pen, 2);
    l.position.set(...pos); l.target.position.set(...tgt);
    l.userData.power = cd; l.userData.layer = layer;
    lights.push(l);
  };
  // Hắt tường tranh (kiến trúc, đèn hắt ẩn trong gờ trần — không có thân đèn nhìn thấy): chiếu xiên lên tranh vách bán nguyệt.
  spot([0, H - 0.5, -R * 0.05], [0, H * 0.5, -R + 0.4], 1250 * (H / 9.5) ** 2, 0.95, 1, 0xfff6ea, 'architectural');
  // Hắt sáng tường cửa (kiến trúc, ẩn).
  const wd = Math.max(9, H * 0.7);
  spot([0, H - 0.5, D - wd], [0, H * 0.42, D], 420 * (wd / 9) ** 2, 0.95, 1, 0xfff4e6, 'architectural');
  lights.forEach((l, i) => { l.userData.fixture = { id: `room${String(zone).padStart(2, '0')}-cove-${i}`, room: zone, kind: 'đèn hắt kiến trúc (ẩn)', target: i ? 'tường cửa' : 'tranh vách bán nguyệt' }; });
  // V2.0 mục 20: đèn nhấn hiện vật = CHÍNH các bộ đèn đã dựng (9 đèn trần, dải đèn tủ kính, đèn bàn), mỗi bộ một nguồn sáng thật.
  // Thay 3 spot "vô hình" cũ (nhấn bệ chính, nhấn giữa phòng, đèn cửa) vốn không gắn với bộ đèn nào.
  // 08/12: hiện vật trên bệ có đèn rọi RIÊNG (exhibitSpots bên dưới) -> đèn trần chỉ còn rọi lối đi (không cộng dồn vào hiện vật).
  const plinthTargets = (targets || []).filter((t) => !dress.plinths.some((pl) => Math.abs(t.x - pl.x) < pl.w / 2 + 0.3 && Math.abs(t.z - pl.z) < pl.dep / 2 + 0.3));
  const fx = fixtureLights(fixtures || [], plinthTargets, { room: zone });
  lights.push(...fx.lights);
  // V2.1 WP-A02/A06 · 08/12 (Nghia): mọi sinh vật phục dựng sống trên cạn đứng trên tiểu cảnh đất đá cây cỏ theo kỷ, rào chắn INOX;
  // các bệ mở còn lại (bộ xương, mẫu lớn, sinh vật biển/bay trên cột) có cọc chắn đồng + dây nhung. Tủ kính không cần.
  info.dioramas = []; info.barriers = 0;
  const lampBodies = new THREE.Group(), can = new THREE.CylinderGeometry(0.16, 0.22, 0.34, 16), stem = new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), lensMat = galleryMaterial('lamp');
  const ceilAt = (x, z) => { if (!vault) return H; const r = z < 0 ? Math.hypot(x, z) : Math.abs(x), q = Math.min(1, r / R); return H + vault.rise * Math.sqrt(1 - q * q); };
  info.exhibitSpots = [];
  dress.plinths.forEach((pl, pi) => {
    const off = pl.posts ?? 0.45 * WORLD_SCALE, a = pl.w / 2 + off, b = pl.dep / 2 + off;
    const ring = [[pl.x - a, pl.z - b], [pl.x + a, pl.z - b], [pl.x + a, pl.z + b], [pl.x - a, pl.z + b]];
    if (pl.diorama) {
      const long = pl.dep > pl.w, keep = { hx: pl.w * (long ? 0.28 : 0.4), hz: pl.dep * (long ? 0.4 : 0.28) };
      const d = habitatDiorama({ x: pl.x, z: pl.z, w: pl.w, dep: pl.dep, keep, palette: pl.diorama.palette, tier, seed: `room${zone}-${pi}` });
      root.add(d.group);
      const st = heritageStanchions({ points: ring, variant: 'inox', ws: WORLD_SCALE, spacing: 2.0 });
      root.add(st.group); info.barriers++;
      info.dioramas.push({ id: pl.id, x: +pl.x.toFixed(2), z: +pl.z.toFixed(2), w: +pl.w.toFixed(2), dep: +pl.dep.toFixed(2), ...d.info, stanchions: st.group.userData.stanchions });
    } else if (!pl.stand && pl.posts) {
      const st = heritageStanchions({ points: ring, variant: 'brass', ws: WORLD_SCALE, spacing: 2.0 });
      root.add(st.group); info.barriers++;
    }
    // Đèn rọi riêng cho hiện vật: 1 đèn; hiện vật dài 2–3 đèn trải dọc trục dài, đặt cao phía lối đi, chùm đủ rộng phủ trọn hiện vật.
    const L = Math.max(pl.w, pl.dep), along = pl.dep > pl.w ? 'z' : 'x', n = Math.min(tier === 'high' ? 3 : 3, L > 22 ? 3 : L > 9 ? 2 : 1);
    const mh = pl.diorama ? Math.max(1.2, (pl.diorama.modelL || L) * (pl.diorama.heightRatio || 0.35)) : (pl.estH || Math.max(1.2, L * 0.35));
    const aimY = 0.57 + Math.min(mh * 0.5, 6), seg = L / n;
    // Phía chiếu: bệ ngang -> từ phía cửa (+z); bệ dọc -> từ phía lối giữa (về x = 0).
    const side = along === 'x' ? [0, 1] : [pl.x > 0.5 ? -1 : pl.x < -0.5 ? 1 : 0, pl.x === 0 ? 1 : 0];
    for (let k = 0; k < n; k++) {
      const t = -L / 2 + seg * (k + 0.5), tx = pl.x + (along === 'x' ? t : 0), tz = pl.z + (along === 'z' ? t : 0);
      const reach = Math.min(R * 0.3, 5 + mh * 0.6), px = tx + side[0] * reach, pz = tz + side[1] * reach, py = ceilAt(px, pz) - 0.7;
      const dist = Math.hypot(px - tx, py - aimY, pz - tz), cover = Math.max(seg * 0.62, mh * 0.62, Math.min(pl.w, pl.dep) * 0.6);
      const angle = Math.min(0.9, Math.max(0.3, Math.atan(cover / dist) * 1.15)), cd = Math.round(24 * dist * dist / Math.max(1, n * 0.6)); // 08/12: 40 -> 24, đất tiểu cảnh và bệ trắng bị cháy sáng
      const l = new THREE.SpotLight(0xfff0d8, cd, 0, angle, 0.5, 2); l.position.set(px, py, pz); l.target.position.set(tx, aimY, tz);
      l.userData.power = cd; l.userData.layer = 'accent';
      l.userData.fixture = { id: `room${String(zone).padStart(2, '0')}-exhibit-${pi}-${k}`, room: zone, kind: 'đèn rọi hiện vật', target: `${pl.id || 'bệ ' + pi} (${k + 1}/${n})` };
      lights.push(l); info.exhibitSpots.push({ id: pl.id, k, n });
      const body = new THREE.Mesh(can, bronze); body.position.set(px, py + 0.05, pz); body.lookAt(tx, aimY, tz); body.rotateX(Math.PI / 2); lampBodies.add(body);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), lensMat); lens.position.copy(body.position); lens.lookAt(tx, aimY, tz); lens.translateZ(0.18); lampBodies.add(lens);
      const rodH = Math.max(0.3, ceilAt(px, pz) - (py + 0.2)), rod = new THREE.Mesh(stem, bronze); rod.scale.y = rodH / 0.6; rod.position.set(px, py + 0.2 + rodH / 2, pz); lampBodies.add(rod);
    }
  });
  if (lampBodies.children.length) root.add(mergeStatic([lampBodies], 'exhibit-spot-lamps'));
  can.dispose(); stem.dispose();
  // V2.1 WP-A04: tủ kính GLB cho mẫu nhỏ; nếu GLB lỗi → hộp kính thủ tục (vật liệu kính chung), không chặn phòng.
  const glbList = dress.cases.filter((c) => c.glb);
  const caseReady = !glbList.length ? Promise.resolve() : glbCases(glbList, { tier }).then(({ group: cg, info: ci }) => {
    if (!isCurrent()) return; root.add(cg); info.caseGlb = ci;
  }).catch((e) => {
    info.caseGlb = { error: e.message, fallback: 'procedural-glass' };
    for (const c of glbList) { const gm = new THREE.Mesh(new THREE.BoxGeometry(c.w * 0.86, 2.0, c.w * 0.86), galleryMaterial('glass')); gm.position.set(c.x, 1.6, c.z); gm.raycast = () => {}; gm.renderOrder = 2; root.add(gm); }
  });
  const beamList = fx.beams;
  const beams = createBeams(beamList, { strength: tier === 'high' ? 0.5 : 0.42, name: 'gallery-beams' });
  root.add(beams);
  info.beams = beamList.length;
  info.lights = lights.length;
  info.layers = lights.map((l) => l.userData.layer);
  const done = Promise.allSettled([ready, painting, caseReady]).then(() => {});
  // Chụp phòng từ cửa nhìn vào (cho vách hành lang sau cổng phòng ở sảnh): sau khi dựng xong, và lần nữa khi hiện vật GLB đã nạp.
  if (see) {
    const shoot = () => { if (!isCurrent()) return; try { see(`room:${zone}`, { eye: new THREE.Vector3(0, 2.2, D - 1.2), dir: new THREE.Vector3(0, 0, -1), halfW: 1.48, yBottom: -2.2, yTop: 4.23, d: 3.39, size: [0, 512] }); info.seeThrough.roomCaptured = true; } catch (e) { info.seeThrough.error = e.message; } };
    done.then(() => { setTimeout(shoot, 1200); setTimeout(shoot, 6000); });
  }
  // Công tắc (02/12 đợt 2): đèn chiếu tắt -> ẩn chùm; giếng trời (laylight) đóng -> kính trần tối hẳn.
  // Cường độ nguồn sáng/ánh sáng trời do V5 setLighting áp theo cùng trạng thái.
  const setSwitch = (sw) => {
    beams.visible = !!sw.spots;
    layMat.emissiveIntensity = sw.skylight ? 0.5 : 0.02;
    layMat.color.set(sw.skylight ? 0xf6efe2 : 0x6d665c);
    info.switch = { ...sw };
  };
  return { lights, info, ready: done, dispose: offView, setSwitch };
}

// =====================================================================================================================
// Master Directive V2.1 (03/12/2026) — mở rộng hệ thống trình bày hiện có (không tạo Factory/Manager mới):
//  • WP-A02 habitatDiorama: lớp tiểu cảnh thay mặt bệ trắng cho hiện vật PHỤC DỰNG (đất, đá, dương xỉ, gốc cây…).
//  • WP-A06 heritageStanchions: cột chắn đồng cổ #967343 + dây nhung Burgundy #641F2B (biến thể inox cho sảnh).
//  • WP-A03 roundVitrine / hallBannerStand: tủ trụ tròn và phướn dọc trên cột inox cho sảnh 00.
// Kích thước theo NGƯỜI THẬT × worldScale (không nhân Display Scale của sinh vật). Hình học dùng chung, InstancedMesh cho chi tiết lặp.
// =====================================================================================================================
const V21_COLORS = { brass: 0x967343, velvet: 0x641f2b, darkBronze: 0x59462d, inox: 0xc4c8cc };
function v21Material(id) {
  return once(`v21:${id}`, () => {
    switch (id) {
      case 'brass': return new THREE.MeshStandardMaterial({ name: 'v21:antique-brass', color: V21_COLORS.brass, metalness: 0.85, roughness: 0.38, envMapIntensity: 1.1 });
      case 'dark-bronze': return new THREE.MeshStandardMaterial({ name: 'v21:dark-bronze', color: V21_COLORS.darkBronze, metalness: 0.8, roughness: 0.45, envMapIntensity: 0.9 });
      case 'inox': return new THREE.MeshStandardMaterial({ name: 'v21:brushed-inox', color: V21_COLORS.inox, metalness: 1, roughness: 0.34, envMapIntensity: 0.9 });
      case 'velvet': return new THREE.MeshPhysicalMaterial({ name: 'v21:burgundy-velvet', color: V21_COLORS.velvet, roughness: 0.86, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0xb3505f), sheenRoughness: 0.55, side: THREE.DoubleSide });
      case 'soil': return new THREE.MeshStandardMaterial({ name: 'v21:diorama-soil', color: 0x8a8378, vertexColors: true, roughness: 0.97, metalness: 0, envMapIntensity: 0.35 }); // 08/12: đất dưới đèn rọi bị bạc -> nhân tối + giảm phản xạ môi trường
      case 'rock': return new THREE.MeshStandardMaterial({ name: 'v21:diorama-rock', color: 0x5f5850, roughness: 0.93, flatShading: true });
      case 'fern': return new THREE.MeshStandardMaterial({ name: 'v21:fern', color: 0x4a6a34, roughness: 0.78, side: THREE.DoubleSide, vertexColors: true });
      case 'conifer': return new THREE.MeshStandardMaterial({ name: 'v21:conifer', color: 0x35522f, roughness: 0.85, flatShading: true });
      case 'bark': return new THREE.MeshStandardMaterial({ name: 'v21:bark', color: 0x5a4330, roughness: 0.95, flatShading: true });
      case 'shrub': return new THREE.MeshStandardMaterial({ name: 'v21:flowering-shrub', color: 0x46663a, roughness: 0.85, flatShading: true });
      case 'blossom': return new THREE.MeshStandardMaterial({ name: 'v21:blossom', color: 0xe8dcc0, roughness: 0.7 });
      case 'grass': return new THREE.MeshStandardMaterial({ name: 'v21:steppe-grass', color: 0xb9a66a, roughness: 0.85, side: THREE.DoubleSide, vertexColors: true });
      case 'rail': return new THREE.MeshStandardMaterial({ name: 'v21:inox-rail', color: V21_COLORS.inox, metalness: 1, roughness: 0.22, envMapIntensity: 1.1 });
      default: return null;
    }
  });
}
const v21Geo = new Map();
const sharedGeo = (k, f) => { if (!v21Geo.has(k)) { const g = f(); g.userData.keep = true; v21Geo.set(k, g); } return v21Geo.get(k); };
/** PRNG có seed: tiểu cảnh giống hệt nhau mỗi lần nạp phòng. */
function rng(seed) { let a = 0; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * WP-A06 · Cột chắn di sản (procedural, tĩnh). points: đỉnh đường bao [x,z] (theo mét cảnh). Cột đặt ở mỗi đỉnh và chia đều cạnh
 * với khoảng cách ≤ spacing; dây võng tự nhiên (parabol) giữa hai đỉnh cột. Trả {group, posts:[[x,z]], segments:[[x0,z0,x1,z1]]}.
 * Kích thước người thật: cao 0,95 m, thân Ø 5 cm, đế Ø 30 cm, dây võng 0,15 m — nhân `ws` (đơn vị cảnh / mét thật).
 */
export function heritageStanchions({ points, closed = true, variant = 'brass', ws = 1, spacing = 2.0, height = 0.95, sag = 0.15, skip = [] }) {
  const group = new THREE.Group(); group.name = `stanchions-${variant}`;
  const H = height * ws, S = spacing * ws, posts = [], segments = [];
  const n = points.length, edges = closed ? n : n - 1;
  for (let i = 0; i < edges; i++) {
    const a = points[i], b = points[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / S));
    for (let j = 0; j < k; j++) posts.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k, i]);
  }
  if (!closed) posts.push([points[n - 1][0], points[n - 1][1], edges]);
  const metal = v21Material(variant === 'inox' ? 'inox' : 'brass'), base = v21Material(variant === 'inox' ? 'inox' : 'dark-bronze');
  // Hồ sơ tiện (Lathe) theo mét thật: đế tròn bậc, thân thanh mảnh, cổ, đầu cột cổ điển.
  const prof = [[0, 0], [0.15, 0], [0.15, 0.02], [0.12, 0.04], [0.06, 0.06], [0.03, 0.09], [0.025, 0.12], [0.025, height - 0.1], [0.035, height - 0.09], [0.035, height - 0.07], [0.022, height - 0.06], [0.0, height - 0.06]].map(([r, y]) => new THREE.Vector2(r * ws, y * ws));
  const bodyG = sharedGeo(`stanchion-body-${ws.toFixed(3)}-${height}`, () => new THREE.LatheGeometry(prof, 20));
  const topG = sharedGeo(`stanchion-top-${ws.toFixed(3)}`, () => new THREE.SphereGeometry(0.045 * ws, 14, 10));
  const baseG = sharedGeo(`stanchion-base-${ws.toFixed(3)}`, () => new THREE.CylinderGeometry(0.15 * ws, 0.155 * ws, 0.02 * ws, 28));
  const body = new THREE.InstancedMesh(bodyG, metal, posts.length), top = new THREE.InstancedMesh(topG, metal, posts.length), foot = new THREE.InstancedMesh(baseG, base, posts.length);
  const m = new THREE.Matrix4();
  posts.forEach(([x, z], i) => { m.makeTranslation(x, 0, z); body.setMatrixAt(i, m); m.makeTranslation(x, H - 0.015 * ws, z); top.setMatrixAt(i, m); m.makeTranslation(x, 0.01 * ws, z); foot.setMatrixAt(i, m); });
  for (const im of [body, top, foot]) { im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; group.add(im); }
  // InstancedMesh: hình học dùng chung (keep) nhưng mỗi lần dựng có instanceMatrix riêng → không đánh dấu keep trên mesh; geometry giữ nhờ cờ geometry.
  // Dây nhung: một hình học gộp cho cả vòng (1 draw call), móc kim loại ở hai đầu mỗi đoạn.
  const ropes = [], hooks = [], hookG = sharedGeo(`stanchion-hook-${ws.toFixed(3)}`, () => new THREE.TorusGeometry(0.03 * ws, 0.008 * ws, 6, 12));
  const ropeY = H - 0.11 * ws, total = closed ? posts.length : posts.length - 1;
  for (let i = 0; i < total; i++) {
    const a = posts[i], b = posts[(i + 1) % posts.length];
    if (skip.includes(i)) continue; // lối vào cụm trưng bày (nếu có)
    // 08/12: rào INOX = hai thanh ống thẳng (tay vịn + thanh giữa) giữa các cọc; biến thể đồng giữ dây nhung võng.
    if (variant === 'inox') { for (const yy of [ropeY, H * 0.5]) ropes.push(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(a[0], yy, a[1]), new THREE.Vector3(b[0], yy, b[1])), 1, 0.016 * ws, 8, false)); }
    else { const pts = []; for (let t = 0; t <= 12; t++) { const u = t / 12; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, ropeY - sag * ws * 4 * u * (1 - u), a[1] + (b[1] - a[1]) * u)); }
    ropes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.017 * ws, 6, false)); }
    segments.push([a[0], a[1], b[0], b[1]]);
    for (const [p, q] of [[a, b], [b, a]]) { const d = Math.atan2(q[0] - p[0], q[1] - p[1]); const h = hookG.clone(); h.rotateY(d + Math.PI / 2); h.translate(p[0] + Math.sin(d) * 0.045 * ws, ropeY + 0.01 * ws, p[1] + Math.cos(d) * 0.045 * ws); hooks.push(h); }
  }
  if (ropes.length) { const rope = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(ropes, false), v21Material(variant === 'inox' ? 'rail' : 'velvet')); rope.name = variant === 'inox' ? 'inox-rail' : 'velvet-rope'; group.add(rope); ropes.forEach((g) => g.dispose()); }
  if (hooks.length) { const hk = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(hooks, false), metal); group.add(hk); hooks.forEach((g) => g.dispose()); }
  group.userData.stanchions = { variant, posts: posts.length, spacing: +(S / ws).toFixed(2), height, sag };
  return { group, posts: posts.map(([x, z]) => [x, z]), segments };
}

/** Lá dương xỉ thủ tục (một cụm 7 lá cong, gốc tại 0) — dùng làm instance cho tiểu cảnh. */
function fernGeometry() {
  return sharedGeo('v21-fern', () => {
    const parts = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3, len = 0.75 + (i % 3) * 0.12, segs = 8, pos = [], col = [], idx = [];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs, w = 0.13 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 0.01, r = len * u, y = 0.55 * Math.sin(u * 1.9) - 0.25 * u * u;
        const cx = Math.cos(a) * r, cz = Math.sin(a) * r, px = -Math.sin(a) * w, pz = Math.cos(a) * w, g = 0.75 + 0.25 * u;
        pos.push(cx - px, y, cz - pz, cx + px, y, cz + pz); col.push(0.55 * g, 0.75 * g, 0.42 * g, 0.5 * g, 0.7 * g, 0.38 * g);
        if (s < segs) { const b = s * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(g);
    }
    const m = BufferGeometryUtils.mergeGeometries(parts, false); parts.forEach((g) => g.dispose()); return m;
  });
}

/** 08/12 · Bụi cỏ thảo nguyên băng hà (Pleistocen): 9 lá mảnh cong, gốc tại 0 — instance cho tiểu cảnh phòng 10/11. */
function grassGeometry() {
  return sharedGeo('v21-grass', () => {
    const parts = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.4, len = 0.45 + (i % 4) * 0.08, lean = 0.12 + (i % 3) * 0.06, segs = 4, pos = [], col = [], idx = [];
      for (let k = 0; k <= segs; k++) {
        const u = k / segs, w = 0.025 * (1 - u) + 0.003, r = lean * u * u, y = len * u;
        const cx = Math.cos(a) * r, cz = Math.sin(a) * r, px = -Math.sin(a) * w, pz = Math.cos(a) * w, gC = 0.65 + 0.35 * u;
        pos.push(cx - px, y, cz - pz, cx + px, y, cz + pz); col.push(0.62 * gC, 0.6 * gC, 0.36 * gC, 0.7 * gC, 0.66 * gC, 0.4 * gC);
        if (k < segs) { const b = k * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(g);
    }
    const m = BufferGeometryUtils.mergeGeometries(parts, false); parts.forEach((g) => g.dispose()); return m;
  });
}

/**
 * WP-A02 · Tiểu cảnh sinh cảnh trên bệ cổ điển (chân bệ do V5 dựng). Chỉ cho hiện vật PHỤC DỰNG; bộ xương/hóa thạch giữ bệ cổ điển.
 * x,z,w,dep: bệ (đơn vị cảnh); y0: mặt trên chân bệ; keep: vùng chân sinh vật giữ phẳng (không có cây che giải phẫu);
 * palette 'cretaceous-laramidia' (phòng 07): dương xỉ, cây lá kim, bụi cây có hoa thấp, gỗ đổ, đá — thực vật đã có trong Phấn Trắng muộn
 * (không cỏ đồng cỏ hiện đại). Trả {group, info}.
 */
export function habitatDiorama({ x, z, w, dep, y0 = 0.46, keep = { hx: w * 0.36, hz: dep * 0.22 }, palette = 'cretaceous-laramidia', tier = 'low', seed = 'diorama' }) {
  const group = new THREE.Group(); group.name = `habitat-diorama:${palette}`;
  const R = rng(seed + palette), info = { palette, components: [] };
  // 1) Lớp đất/trầm tích: lưới dịch chuyển nhẹ, mép vát xuống viền bệ, vùng chân giữ phẳng ở cao độ mặt bệ trưng bày (+0,11).
  const sx = Math.max(8, Math.round(w * 1.6)), sz = Math.max(6, Math.round(dep * 1.6)), iw = w - 0.24, id = dep - 0.24;
  const g = new THREE.PlaneGeometry(iw, id, sx, sz).rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), SOIL = { pleistocene: [0x7a6c52, 0x4f4535, 0x8d8466], permian: [0x7a5236, 0x4a3122, 0x9a6a40], triassic: [0x7d5838, 0x4b3424, 0x93683d] }[palette] || [0x5e4c36, 0x3b2f22, 0x76603f], dry = new THREE.Color(SOIL[0]), wet = new THREE.Color(SOIL[1]), ochre = new THREE.Color(SOIL[2]);
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vz = p.getZ(i);
    const edge = Math.min(1, Math.min(iw / 2 - Math.abs(vx), id / 2 - Math.abs(vz)) / 0.9);
    const inKeep = Math.abs(vx) < keep.hx && Math.abs(vz) < keep.hz;
    const n = Math.sin(vx * 0.9 + 1.3) * Math.cos(vz * 1.3) * 0.5 + Math.sin(vx * 2.7 - vz * 1.9) * 0.25;
    const back = Math.max(0, -vz / (id / 2)); // dốc nhẹ về phía sau tạo chiều sâu
    const h = inKeep ? 0.11 : 0.11 + Math.max(0, (0.12 + 0.16 * n + 0.32 * back)) * edge;
    p.setY(i, y0 + h * Math.max(0.15, edge));
    c.copy(dry).lerp(wet, Math.max(0, n) * 0.6 + back * 0.2).lerp(ochre, Math.max(0, -n) * 0.35);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const soil = new THREE.Mesh(g, v21Material('soil')); soil.position.set(x, 0, z); soil.receiveShadow = true; soil.name = 'diorama-soil'; group.add(soil); info.components.push('đất/trầm tích');
  const ground = (vx, vz) => { // cao độ xấp xỉ để đặt vật trang trí lên đất
    const edge = Math.min(1, Math.min(iw / 2 - Math.abs(vx), id / 2 - Math.abs(vz)) / 0.9), n = Math.sin(vx * 0.9 + 1.3) * Math.cos(vz * 1.3) * 0.5 + Math.sin(vx * 2.7 - vz * 1.9) * 0.25, back = Math.max(0, -vz / (id / 2));
    return y0 + (0.11 + Math.max(0, 0.12 + 0.16 * n + 0.32 * back) * edge) * Math.max(0.15, edge);
  };
  const free = (vx, vz, pad = 0) => !(Math.abs(vx) < keep.hx + pad && Math.abs(vz) < keep.hz + pad) && Math.abs(vx) < iw / 2 - 0.35 && Math.abs(vz) < id / 2 - 0.35;
  const scatter = (count, pad, fn) => { let k = 0, guard = 0; while (k < count && guard++ < count * 40) { const vx = (R() - 0.5) * iw, vz = (R() - 0.5) * id; if (!free(vx, vz, pad)) continue; fn(vx, vz, k++); } return k; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  const inst = (geo, mat, n, name) => { const im = new THREE.InstancedMesh(geo, mat, n); im.name = name; im.castShadow = tier !== 'low'; im.receiveShadow = true; return im; };
  // 2) Đá: icosahedron dẹt, gom thành cụm ở mép và phía sau.
  const rockG = sharedGeo('v21-rock', () => { const r = new THREE.IcosahedronGeometry(1, 1), q = r.attributes.position; for (let i = 0; i < q.count; i++) { const k = 0.8 + 0.35 * Math.abs(Math.sin(q.getX(i) * 4.1 + q.getZ(i) * 2.3)); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 0.62, q.getZ(i) * k); } r.computeVertexNormals(); return r; });
  const nRock = Math.round(Math.min(26, (w * dep) / 7)), rocks = inst(rockG, v21Material('rock'), nRock, 'diorama-rocks');
  const placedR = scatter(nRock, 0.6, (vx, vz, k) => { const s = 0.18 + R() * (vz < 0 ? 0.75 : 0.4); E.set(R() * 0.4, R() * 6.28, R() * 0.4); Q.setFromEuler(E); S.set(s * (1 + R() * 0.6), s, s * (1 + R() * 0.4)); P.set(x + vx, ground(vx, vz) - s * 0.25, z + vz); M.compose(P, Q, S); rocks.setMatrixAt(k, M); });
  rocks.count = placedR; rocks.instanceMatrix.needsUpdate = true; group.add(rocks); info.components.push(`${placedR} đá`);
  // 3) Dương xỉ (thấp ≤ 0,8 m thật): mép trước thưa, phía sau dày, không vào vùng chân.
  const ice = palette === 'pleistocene', nFern = tier === 'low' ? Math.round(Math.min(40, w * 1.2)) : Math.round(Math.min(70, w * 2)), ferns = inst(ice ? grassGeometry() : fernGeometry(), v21Material(ice ? 'grass' : 'fern'), ice ? nFern * 2 : nFern, ice ? 'diorama-grass' : 'diorama-ferns');
  const placedF = scatter(ice ? nFern * 2 : nFern, ice ? 0.5 : 0.9, (vx, vz, k) => { const front = vz > id * 0.18, s = (front ? 0.55 : 0.75) + R() * (front ? 0.25 : 0.55); E.set(0, R() * 6.28, 0); Q.setFromEuler(E); S.set(s, s * (0.8 + R() * 0.4), s); P.set(x + vx, ground(vx, vz) - 0.02, z + vz); M.compose(P, Q, S); ferns.setMatrixAt(k, M); });
  ferns.count = placedF; ferns.instanceMatrix.needsUpdate = true; group.add(ferns); info.components.push(ice ? `${placedF} bụi cỏ thảo nguyên` : `${placedF} cụm dương xỉ`);
  // Gỗ đổ phía sau (mọi kỷ trừ thảo nguyên băng hà): tạo chiều sâu, không che sinh vật.
  if (!ice && !palette.startsWith('cretaceous')) { const log = new THREE.Mesh(sharedGeo('v21-log', () => new THREE.CylinderGeometry(0.22, 0.28, 1, 9).rotateZ(Math.PI / 2)), v21Material('bark')); const lx = -iw * 0.28, lz = -id / 2 + 0.7; log.scale.set(Math.min(4.5, iw * 0.22), 1, 1); log.rotation.y = 0.18; log.position.set(x + lx, ground(lx, lz) + 0.16, z + lz); group.add(log); info.components.push('1 thân gỗ đổ'); }
  // 4) Bụi cây có hoa thấp (thực vật có hoa đã lan rộng trong Phấn Trắng) — chỉ ở góc sau.
  if (palette.startsWith('cretaceous')) {
    const shG = sharedGeo('v21-shrub', () => new THREE.IcosahedronGeometry(0.5, 1)), blG = sharedGeo('v21-blossom', () => new THREE.IcosahedronGeometry(0.06, 0));
    const nSh = 6, shr = inst(shG, v21Material('shrub'), nSh, 'diorama-shrubs'), bl = inst(blG, v21Material('blossom'), nSh * 6, 'diorama-blossoms');
    let kb = 0; const placedS = scatter(nSh, 1.2, (vx, vz, k) => { if (vz > -id * 0.1) vz = -Math.abs(vz) - id * 0.1; const s = 0.7 + R() * 0.6, gy = ground(vx, vz); E.set(0, R() * 6.28, 0); Q.setFromEuler(E); S.set(s * 1.3, s * 0.85, s * 1.1); P.set(x + vx, gy + s * 0.3, z + vz); M.compose(P, Q, S); shr.setMatrixAt(k, M); for (let j = 0; j < 6; j++) { const a = R() * 6.28, rr = s * 0.55; P.set(x + vx + Math.cos(a) * rr, gy + s * (0.45 + R() * 0.3), z + vz + Math.sin(a) * rr); M.makeTranslation(P.x, P.y, P.z); bl.setMatrixAt(kb++, M); } });
    shr.count = placedS; bl.count = kb; shr.instanceMatrix.needsUpdate = bl.instanceMatrix.needsUpdate = true; group.add(shr, bl); info.components.push(`${placedS} bụi cây có hoa`);
    // 5) Cây lá kim non (thấp, phía sau hai góc) + thân gỗ đổ: tạo chiều sâu, không che sinh vật.
    const log = new THREE.Mesh(sharedGeo('v21-log', () => new THREE.CylinderGeometry(0.22, 0.28, 1, 9).rotateZ(Math.PI / 2)), v21Material('bark'));
    const lx = -iw * 0.28, lz = -id / 2 + 0.7; log.scale.set(Math.min(4.5, iw * 0.22), 1, 1); log.rotation.y = 0.18; log.position.set(x + lx, ground(lx, lz) + 0.16, z + lz); group.add(log);
    info.components.push('1 thân gỗ đổ');
  }
  group.traverse((o) => { if (o.isMesh) o.userData.keep = !!o.geometry.userData.keep; }); // hình học dùng chung giữ lại; hình học riêng giải phóng khi rời phòng
  group.updateMatrixWorld(true); group.traverse((o) => { o.matrixAutoUpdate = false; }); // tĩnh (static matrix)
  info.size = [+w.toFixed(2), +dep.toFixed(2)];
  return { group, info };
}

/**
 * WP-A03 · Tủ trụ tròn sảnh 00 (procedural, Ivory + kim loại). x,z tâm; r bán kính kính; h cao kính. Mặt đỡ mẫu ở y = top.
 * Kính dùng vật liệu kính chung (opacity thấp, depthWrite=false) và KHÔNG nhận raycast (mẫu vật phía sau vẫn chọn được).
 */
export function roundVitrine({ x, z, r = 0.62, h = 1.15, plinthH = 0.92 }) {
  const group = new THREE.Group(); group.name = 'round-vitrine';
  const ivory = galleryMaterial('ivory'), brass = v21Material('brass'), glass = galleryMaterial('glass');
  const prof = [[0, 0], [r + 0.22, 0], [r + 0.22, 0.06], [r + 0.16, 0.1], [r + 0.08, 0.14], [r + 0.04, 0.2], [r + 0.04, plinthH - 0.1], [r + 0.12, plinthH - 0.05], [r + 0.12, plinthH], [0, plinthH]].map(([a, b]) => new THREE.Vector2(a, b));
  const base = new THREE.Mesh(sharedGeo(`rv-base-${r}-${plinthH}`, () => new THREE.LatheGeometry(prof, 40)), ivory); base.receiveShadow = true; group.add(base);
  const ring = (y, rr, t) => new THREE.Mesh(sharedGeo(`rv-ring-${y}-${rr}-${t}`, () => new THREE.TorusGeometry(rr, t, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0)), brass);
  group.add(ring(plinthH + 0.012, r + 0.01, 0.022), ring(plinthH + h, r + 0.01, 0.022), ring(0.17, r + 0.06, 0.012));
  const gl = new THREE.Mesh(sharedGeo(`rv-glass-${r}-${h}`, () => new THREE.CylinderGeometry(r, r, h, 48, 1, true).translate(0, plinthH + h / 2, 0)), glass);
  gl.renderOrder = 2; gl.raycast = () => {}; gl.name = 'vitrine-glass'; group.add(gl);
  const capP = [[0, 0], [r + 0.06, 0], [r + 0.06, 0.05], [r * 0.7, 0.12], [r * 0.25, 0.17], [0.05, 0.2], [0.05, 0.26], [0, 0.26]].map(([a, b]) => new THREE.Vector2(a, b));
  const cap = new THREE.Mesh(sharedGeo(`rv-cap-${r}`, () => new THREE.LatheGeometry(capP, 40)), ivory); cap.position.y = plinthH + h; group.add(cap);
  const finial = new THREE.Mesh(sharedGeo('rv-finial', () => new THREE.SphereGeometry(0.05, 12, 8)), brass); finial.position.y = plinthH + h + 0.3; group.add(finial);
  const lamp = new THREE.Mesh(sharedGeo(`rv-lamp-${r}`, () => new THREE.CircleGeometry(r * 0.35, 24).rotateX(Math.PI / 2)), galleryMaterial('lamp')); lamp.position.y = plinthH + h - 0.01; group.add(lamp);
  const deck = new THREE.Mesh(sharedGeo(`rv-deck-${r}`, () => new THREE.CylinderGeometry(r - 0.02, r - 0.02, 0.03, 40)), galleryMaterial('dark-marble')); deck.position.y = plinthH + 0.015; group.add(deck);
  group.position.set(x, 0, z);
  group.traverse((o) => { if (o.isMesh) o.userData.keep = !!o.geometry.userData.keep; }); // hình học dùng chung giữ lại; hình học riêng giải phóng khi rời phòng
  group.userData.vitrine = { shape: 'cylinder', r, h, top: plinthH + 0.03, lampY: plinthH + h - 0.03 };
  return group;
}

/** Vải nhung có nếp gấp tĩnh (lưới dịch chuyển theo sóng) — dùng cho phướn và màn rủ; không mô phỏng vải động. */
function drapedCloth(w, h, folds, depth, seg = 24) {
  const g = new THREE.PlaneGeometry(w, h, seg, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5; p.setZ(i, Math.sin(u * Math.PI * 2 * folds) * depth * (0.35 + 0.65 * (1 - v))); }
  g.computeVertexNormals(); return g;
}
let bannerTex = null;
function bannerTexture() {
  if (bannerTex) return bannerTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#5a1b26'); gr.addColorStop(1, '#4a1620'); x.fillStyle = gr; x.fillRect(0, 0, 256, 1024);
  x.strokeStyle = '#b89155'; x.lineWidth = 6; x.strokeRect(14, 14, 228, 996); x.lineWidth = 2; x.strokeRect(26, 26, 204, 972);
  // Biểu tượng khoa học trung tính: vỏ cúc đá (xoắn ốc logarit) — không dùng logo/họa tiết ngoài nhận diện.
  x.save(); x.translate(128, 330); x.strokeStyle = '#c9a463'; x.lineWidth = 5; x.beginPath(); for (let t = 0; t < Math.PI * 6; t += 0.05) { const rr = 70 * Math.exp(-0.17 * t); x.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } x.stroke();
  for (let t = 0; t < Math.PI * 4; t += 0.42) { const rr = 70 * Math.exp(-0.17 * t); x.beginPath(); x.moveTo(Math.cos(t) * rr, Math.sin(t) * rr); x.lineTo(Math.cos(t) * rr * 0.62, Math.sin(t) * rr * 0.62); x.stroke(); } x.restore();
  x.fillStyle = '#d8b878'; x.textAlign = 'center'; x.font = '600 30px "Noto Serif", Georgia, serif'; x.fillText('HPEduVerse', 128, 520);
  x.font = 'italic 22px "Noto Serif", Georgia, serif'; x.fillText('Rotunda of Life', 128, 560);
  x.strokeStyle = '#b89155'; x.lineWidth = 2; x.beginPath(); x.moveTo(70, 600); x.lineTo(186, 600); x.stroke();
  x.beginPath(); x.moveTo(26, 940); x.lineTo(128, 1000); x.lineTo(230, 940); x.stroke();
  bannerTex = new THREE.CanvasTexture(c); bannerTex.colorSpace = THREE.SRGBColorSpace; bannerTex.anisotropy = 4; bannerTex.userData.keep = true;
  return bannerTex;
}
/**
 * WP-A03 · Phướn dọc Burgundy trên cột inox đứng (phướn + màn nhung rủ trên thanh ngang = một tổng thể, không trùng lớp).
 * x,z vị trí; rotY hướng mặt phướn; ws đơn vị cảnh / mét thật (sảnh = 1).
 */
export function hallBannerStand({ x, z, rotY = 0, ws = 1 }) {
  const group = new THREE.Group(); group.name = 'hall-banner';
  const inox = v21Material('inox'), brass = v21Material('brass');
  const H = 3.6 * ws, bw = 0.78 * ws, bh = 2.35 * ws;
  const pole = new THREE.Mesh(sharedGeo(`bn-pole-${ws}`, () => new THREE.CylinderGeometry(0.03 * ws, 0.034 * ws, H, 16).translate(0, H / 2, 0)), inox); group.add(pole);
  const foot = new THREE.Mesh(sharedGeo(`bn-foot-${ws}`, () => new THREE.CylinderGeometry(0.2 * ws, 0.23 * ws, 0.035 * ws, 32).translate(0, 0.018 * ws, 0)), inox); group.add(foot);
  const bar = new THREE.Mesh(sharedGeo(`bn-bar-${ws}`, () => new THREE.CylinderGeometry(0.014 * ws, 0.014 * ws, bw + 0.14 * ws, 10).rotateZ(Math.PI / 2)), inox); bar.position.set(0, H - 0.08 * ws, 0.05 * ws); group.add(bar);
  for (const s of [-1, 1]) { const k = new THREE.Mesh(sharedGeo(`bn-knob-${ws}`, () => new THREE.SphereGeometry(0.026 * ws, 10, 8)), brass); k.position.set(s * (bw / 2 + 0.07 * ws), H - 0.08 * ws, 0.05 * ws); group.add(k); }
  const fin = new THREE.Mesh(sharedGeo(`bn-fin-${ws}`, () => new THREE.ConeGeometry(0.035 * ws, 0.12 * ws, 12)), brass); fin.position.y = H + 0.06 * ws; group.add(fin);
  const bannerMat = once('v21:banner', () => new THREE.MeshStandardMaterial({ name: 'v21:banner', map: bannerTexture(), roughness: 0.9, side: THREE.DoubleSide }));
  const banner = new THREE.Mesh(drapedCloth(bw, bh, 2.5, 0.025 * ws), bannerMat); banner.position.set(0, H - 0.1 * ws - bh / 2, 0.06 * ws); group.add(banner);
  const swag = new THREE.Mesh(drapedCloth(bw + 0.1 * ws, 0.32 * ws, 4, 0.05 * ws, 32), v21Material('velvet')); swag.position.set(0, H - 0.22 * ws, 0.085 * ws); group.add(swag);
  group.position.set(x, 0, z); group.rotation.y = rotY;
  group.traverse((o) => { if (o.isMesh) { o.userData.keep = !!o.geometry.userData.keep; o.castShadow = false; } });
  group.updateMatrixWorld(true); group.traverse((o) => { o.matrixAutoUpdate = false; });
  return group;
}

/**
 * WP-A04 · Tủ kính GLB `case.glb` (AR-09, người dùng cung cấp) cho mẫu nhỏ trong 11 phòng. Một InstancedMesh / primitive cho mọi tủ
 * của phòng. Kính gốc dùng KHR_materials_transmission (thêm một lượt render toàn cảnh — quá nặng cho UHD 620) → thay bằng vật liệu kính
 * chung của phòng (trong suốt, không ghi depth, không nhận raycast: mẫu vật bên trong vẫn chọn được). File nguồn giữ nguyên.
 * cases: [{x,z,w}] (w = bề rộng tủ, đơn vị cảnh). Trả Promise<{group, info}>.
 */
export const CASE_GLB_ID = 'AR-09';
export async function glbCases(cases, { tier = 'low' } = {}) {
  const g = await assets.gltf(CASE_GLB_ID, { tier });
  g.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g.scene), size = box.getSize(new THREE.Vector3());
  const group = new THREE.Group(); group.name = 'glb-cases';
  const parts = []; g.scene.traverse((o) => { if (o.isMesh) parts.push(o); });
  const M = new THREE.Matrix4(), S = new THREE.Matrix4();
  for (const part of parts) {
    const isGlass = part.material?.transparent || /glass|glas/i.test(part.material?.name || '') || /glas/i.test(part.parent?.name || '');
    const mat = isGlass ? galleryMaterial('glass') : part.material;
    const im = new THREE.InstancedMesh(part.geometry, mat, cases.length);
    cases.forEach((c, i) => {
      const k = c.w / Math.max(size.x, size.z);
      S.makeScale(k, k, k); M.makeTranslation(c.x, -box.min.y * k, c.z).multiply(S).multiply(part.matrixWorld); im.setMatrixAt(i, M);
    });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.userData.keep = true; // geometry/vật liệu thuộc cache AssetManager
    if (isGlass) { im.renderOrder = 2; im.raycast = () => {}; im.name = 'case-glass'; } else { im.receiveShadow = true; im.name = 'case-frame'; }
    group.add(im);
  }
  const k0 = cases[0] ? cases[0].w / Math.max(size.x, size.z) : 1;
  return { group, info: { source: CASE_GLB_ID, count: cases.length, parts: parts.length, drawCalls: parts.length, nativeSize: size.toArray().map((v) => +v.toFixed(3)), scale: +k0.toFixed(3), transmissionReplaced: true } };
}

/**
 * V2.1 WP-A09 · Gộp nội thất tĩnh theo vật liệu (một draw call / vật liệu cho mọi tủ trụ tròn + phướn của sảnh).
 * Nhận các nhóm đã dựng (roundVitrine, hallBannerStand), nướng ma trận thế giới vào hình học rồi gộp; giữ renderOrder và việc
 * tắt raycast của kính. Hình học nguồn dùng chung (keep) không bị giải phóng; hình học riêng (vải rủ) được giải phóng sau khi gộp.
 */
export function mergeStatic(groups, name = 'merged-static') {
  const out = new THREE.Group(); out.name = name;
  const byMat = new Map(), counts = {};
  for (const g of groups) {
    counts[g.name] = (counts[g.name] || 0) + 1;
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [], ro: o.renderOrder, noRay: o.raycast !== THREE.Mesh.prototype.raycast, name: o.name });
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a);
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      geo.applyMatrix4(o.matrixWorld);
      byMat.get(k).geos.push(geo);
      if (!o.geometry.userData.keep) o.geometry.dispose();
    });
  }
  for (const { mat, geos, ro, noRay, name: n } of byMat.values()) {
    const m = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(geos, false), mat);
    geos.forEach((q) => q.dispose());
    m.renderOrder = ro; m.name = n || mat.name; m.receiveShadow = true;
    if (noRay) m.raycast = () => {};
    out.add(m);
  }
  out.userData.counts = counts; out.userData.drawCalls = byMat.size;
  out.updateMatrixWorld(true); out.traverse((o) => { o.matrixAutoUpdate = false; });
  return out;
}
