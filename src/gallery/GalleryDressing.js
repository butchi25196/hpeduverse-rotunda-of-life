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
  const fx = fixtureLights(fixtures || [], targets || [], { room: zone });
  lights.push(...fx.lights);
  const beamList = fx.beams;
  const beams = createBeams(beamList, { strength: tier === 'high' ? 0.5 : 0.42, name: 'gallery-beams' });
  root.add(beams);
  info.beams = beamList.length;
  info.lights = lights.length;
  info.layers = lights.map((l) => l.userData.layer);
  const done = Promise.allSettled([ready, painting]).then(() => {});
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
