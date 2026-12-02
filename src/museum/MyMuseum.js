// My Museum (Phase 2 · WP-D, Master Directive mục 10–11): số đo dùng chung + phần chỉ có ở lớp Three.js
// (cổng 3D trong sảnh Rotunda, vách 12 ảnh Legacy of Life). Hình học tường/tủ/bệ dựng bằng các hàm V5 trong v5-app.js.
import * as THREE from 'three';
import { assets } from '../core/AssetManager.js';
import { galleryMaterial } from '../gallery/GalleryDressing.js';
import { columnFactory } from '../architecture/ColumnFactory.js';
import { createDoorSets } from '../architecture/DoorFactory.js';
import { TREX_PARTS } from '../data/rewards.js';

/** Sảnh hình chữ nhật ±W × ±D (m), cao H; cổng ra ở +z. 12 tủ kỷ vật dọc hai tường theo thứ tự không gian 00 → 11. */
export const MUSEUM = {
  W: 14, D: 17, H: 9, trexZ: -4,
  memento(i) {
    const left = i < 6, k = left ? i : 11 - i; // trái: từ cổng vào trong; phải: từ trong ra cổng (đi vòng chữ U)
    return { x: (left ? -1 : 1) * (this.W - 3.4), z: 12.5 - k * 5 };
  },
};

/**
 * Cổng My Museum trong sảnh: đặt ở vành giữa lan can (r 8 m) và giới hạn đi lại (r 15,3 m), tại góc 345° — giữa cổng chính (0°)
 * và cổng phòng 11 (330°), không nằm trên đường từ tâm ra bất kỳ cổng nào, không che bộ xương hay panorama.
 */
const angle = -Math.PI / 12, r = 13.2;
export const PORTAL = { angle, r, x: r * Math.sin(angle), z: r * Math.cos(angle), w: 4.8, halfDoor: 1.05 };

function nameplate() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#1c2a3d'; g.fillRect(0, 0, 1024, 192);
  g.strokeStyle = '#d8bd84'; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 172);
  g.fillStyle = '#f3e7cf'; g.textAlign = 'center';
  g.font = '600 74px "Cormorant Garamond", Georgia, serif'; g.fillText('BẢO TÀNG CỦA TÔI', 512, 98);
  g.font = '500 34px "Be Vietnam Pro", system-ui, sans-serif'; g.fillStyle = '#d8bd84'; g.fillText('MY MUSEUM · LEGACY OF LIFE', 512, 152);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.6 });
}

/** Lòng cửa: dải sáng ấm gợi sảnh trưng bày phía sau (canvas, phát sáng nhẹ) thay cho mảng tối. */
function glimpse() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#3a2a1c'); v.addColorStop(0.55, '#b8946a'); v.addColorStop(0.78, '#e9d6b4'); v.addColorStop(1, '#8c6a48');
  g.fillStyle = v; g.fillRect(0, 0, 128, 256);
  g.fillStyle = 'rgba(70,45,25,.35)'; for (const x of [14, 104]) g.fillRect(x, 60, 10, 140); // hai cột xa, mờ
  g.fillStyle = 'rgba(120,70,50,.55)'; g.beginPath(); g.moveTo(52, 256); g.lineTo(60, 200); g.lineTo(68, 200); g.lineTo(76, 256); g.fill(); // thảm lối đi
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.9 });
}

/** Cổng kiểu aedicule: bậc đá, hai cột modular (ColumnFactory), tường ngà có cửa đồng (DoorFactory), entablature + trán tường. */
export function buildMuseumPortal(tier = 'low') {
  const g = new THREE.Group(); g.name = 'my-museum-portal';
  const ivory = galleryMaterial('ivory'), dark = galleryMaterial('dark-marble'), gold = galleryMaterial('gold'), stone = galleryMaterial('limestone');
  const add = (geo, m, x, y, z) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); g.add(me); return me; };
  add(new THREE.BoxGeometry(5.2, 0.16, 2.0), dark, 0, 0.08, 0.1);
  add(new THREE.BoxGeometry(4.9, 0.03, 1.8), gold, 0, 0.165, 0.1);
  add(new THREE.BoxGeometry(4.4, 4.3, 0.5), stone, 0, 2.15 + 0.16, -0.32); // tường sau (cửa gắn mặt trước)
  add(new THREE.BoxGeometry(2.5, 3.4, 0.06), glimpse(), 0, 1.86, -0.05); // ánh sáng ấm của phòng phía sau cửa (không phải ảnh chụp)
  add(new THREE.BoxGeometry(5.0, 0.42, 1.05), ivory, 0, 4.68, 0.0); // architrave + frieze
  add(new THREE.BoxGeometry(5.06, 0.05, 1.1), gold, 0, 4.47, 0.0);
  const ped = new THREE.Shape(); ped.moveTo(-2.6, 0); ped.lineTo(2.6, 0); ped.lineTo(0, 0.95); ped.closePath();
  const pg = new THREE.ExtrudeGeometry(ped, { depth: 0.9, bevelEnabled: false }); pg.translate(0, 4.89, -0.45);
  add(pg, ivory, 0, 0, 0);
  const plate = add(new THREE.PlaneGeometry(2.9, 0.54), nameplate(), 0, 4.68, 0.53);
  plate.name = 'my-museum-nameplate';
  const doorM = new THREE.Matrix4().makeTranslation(0, 0.16, -0.02);
  g.add(createDoorSets({ halfWidth: PORTAL.halfDoor, spring: 2.45, wallThick: 0.3 }, [doorM], 'my-museum-door'));
  const ready = columnFactory(tier).load().then((f) => {
    const s = 4.3 / 9.25;
    const mats = [-1, 1].map((sx) => new THREE.Matrix4().makeTranslation(sx * 1.95, 0.16, 0.25).multiply(new THREE.Matrix4().makeScale(s, s, s)));
    const cols = (f || columnFactory(tier)).create(9.25, mats, { name: 'my-museum-columns' });
    cols.traverse((o) => { if (o.isMesh) o.userData.keep = true; });
    g.add(cols);
  }).catch(() => {
    for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.26, 0.3, 4.3, 24), ivory, sx * 1.95, 2.31, 0.25);
  });
  g.position.set(PORTAL.x, 0, PORTAL.z);
  g.rotation.y = PORTAL.angle + Math.PI; // mặt trước (+z cục bộ) hướng vào tâm sảnh
  g.userData.ready = ready;
  return g;
}

/** Vách Legacy of Life (cuối phòng): 6 × 2 ô; mảnh đã mở hiện ảnh minh hoạ, mảnh chưa mở là ô tối có số — không giả lập sở hữu. */
export function museumDisplay({ group, saved }) {
  const root = new THREE.Group(); root.name = 'legacy-wall'; group.add(root);
  const z = -MUSEUM.D + 0.6, cw = 2.2, gap = 0.28; // trước mặt panel của khung (panel ở −D + 0,52)
  const locked = (n) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#1f2630'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#6d5a3c'; g.lineWidth = 4; g.strokeRect(8, 8, 240, 240);
    g.fillStyle = '#8a7a5e'; g.textAlign = 'center'; g.font = '600 72px Georgia, serif'; g.fillText(String(n).padStart(2, '0'), 128, 140);
    g.font = '500 22px system-ui, sans-serif'; g.fillText('CHƯA MỞ KHÓA', 128, 190);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const jobs = TREX_PARTS.map((p, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = (col - 2.5) * (cw + gap), y = 5.85 - row * (cw + gap);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, color: 0xffffff });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cw, cw), mat); mesh.position.set(x, y, z); mesh.name = `legacy-part-${p.n}`;
    mesh.userData.part = { n: p.n, unlocked: !!saved[p.room] };
    root.add(mesh);
    const back = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.12, cw + 0.12, 0.04), galleryMaterial('gold')); back.position.set(x, y, z - 0.03); root.add(back);
    if (!saved[p.room]) { mat.map = locked(p.n); mat.needsUpdate = true; return Promise.resolve('locked'); }
    return assets.texture(p.img).then((t) => { mat.map = t; mat.color.set(0xf4ede0); mat.needsUpdate = true; return 'shown'; })
      .catch(() => { mat.map = locked(p.n); mat.needsUpdate = true; return 'missing'; });
  });
  return Promise.all(jobs).then((r) => ({ shown: r.filter((x) => x === 'shown').length, locked: r.filter((x) => x === 'locked').length, missing: r.filter((x) => x === 'missing').length }));
}
