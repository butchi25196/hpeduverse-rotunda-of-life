// My Museum: số đo dùng chung + vách 12 ảnh Legacy of Life của phòng trưng bày 3D (chế độ xem phụ).
// Master Directive V2.0 mục 29: đã bỏ cổng vật lý trong sảnh (mesh, vật liệu phát sáng, va chạm, kích hoạt, nhãn, điểm bản đồ);
// My Museum mở bằng Web UI. Hình học tường/tủ/bệ dựng bằng các hàm V5 trong v5-app.js.
import * as THREE from 'three';
import { assets } from '../core/AssetManager.js';
import { galleryMaterial } from '../gallery/GalleryDressing.js';
import { TREX_PARTS } from '../data/rewards.js';

/** Sảnh hình chữ nhật ±W × ±D (m), cao H; cổng ra ở +z. 12 tủ kỷ vật dọc hai tường theo thứ tự không gian 00 → 11. */
export const MUSEUM = {
  W: 14, D: 17, H: 9, trexZ: -4,
  memento(i) {
    const left = i < 6, k = left ? i : 11 - i; // trái: từ cổng vào trong; phải: từ trong ra cổng (đi vòng chữ U)
    return { x: (left ? -1 : 1) * (this.W - 3.4), z: 12.5 - k * 5 };
  },
};

/** Vách Legacy of Life (cuối phòng): 6 × 2 ô; mảnh đã mở hiện ảnh minh hoạ, mảnh chưa mở là ô tối có số — không giả lập sở hữu. */
export function museumDisplay({ group, saved }) {
  const root = new THREE.Group(); root.name = 'legacy-wall'; group.add(root);
  const z = -MUSEUM.D + 0.6, cw = 2.2, gap = 0.28; // trước mặt panel của khung (panel ở −D + 0,52)
  const locked = (n) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#1f2630'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#6d5a3c'; g.lineWidth = 4; g.strokeRect(8, 8, 240, 240);
    g.fillStyle = '#8a7a5e'; g.textAlign = 'center'; g.font = '600 72px "Noto Serif", Georgia, serif'; g.fillText(String(n).padStart(2, '0'), 128, 140);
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
