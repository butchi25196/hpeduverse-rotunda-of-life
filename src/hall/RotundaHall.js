// Sảnh chính Rotunda — GLB thực tế (arch, column, cornice, coffer, main-door, wall-sconce, track-spot,
// brachiosaurus-skeleton) + kiến trúc procedural (sàn, tường, bệ, khung tranh, ray đèn) + ánh sáng lập trình.
// Toạ độ: mét, Y-up, tâm sảnh tại gốc; phân khu i có tâm tại góc a = i·30° theo hướng (sin a, 0, cos a);
// phân khu 0 = cổng chính (+Z) như V5. Mỗi phân khu có hệ cục bộ: +X tiếp tuyến, +Z hướng vào tâm.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { assets } from '../core/AssetManager.js';
import { material, scaledMaterial } from '../materials/MaterialLibrary.js';
import { LightingRig } from '../lighting/LightingRig.js';
import { HALL, HALL_SPEC, BAY, TAU } from './hallConfig.js';

export { HALL_SPEC };

const BRAND = {
  navy: '#0B2B4D', coral: '#FF6036',
  logo: 'brand/01_Logo_PNG_Trong_Suot/HPEduVerse_Horizontal_Slogan_Transparent.png',
  symbol: 'brand/01_Logo_PNG_Trong_Suot/HP_Symbol_Navy_Coral_Transparent.png',
};

/** Ma trận hệ cục bộ của phân khu i, gốc trên mặt trong tường (hoặc khoảng cách d). */
function bayMatrix(i, d = HALL.wallInner) {
  const a = i * BAY;
  return new THREE.Matrix4().makeRotationY(a + Math.PI).setPosition(Math.sin(a) * d, 0, Math.cos(a) * d);
}
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const S = (s) => new THREE.Matrix4().makeScale(s, s, s);
const RY = (r) => new THREE.Matrix4().makeRotationY(r);
const mul = (...ms) => ms.reduce((acc, m) => acc.multiply(m), new THREE.Matrix4());

function mergeTransformed(geometry, matrices) {
  const parts = matrices.map((m) => geometry.clone().applyMatrix4(m));
  const g = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return g;
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.redraw = (fn) => { fn(g, w, h); t.needsUpdate = true; };
  return t;
}

function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Không tải được ' + src)); im.src = src; });
}

function fitText(g, text, maxW, size, weight = '600', family = 'Georgia, "Times New Roman", serif') {
  let s = size;
  do { g.font = `${weight} ${s}px ${family}`; s -= 2; } while (g.measureText(text).width > maxW && s > 10);
}

function labelSprite(text, color = '#ffd27a') {
  const tex = canvasTexture(1024, 128, (g, w, h) => {
    g.fillStyle = 'rgba(20,16,12,.82)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = color; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, text, w - 40, 44, '600', 'system-ui, Segoe UI, sans-serif'); g.fillText(text, w / 2, h / 2);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(4, 0.5, 1); s.renderOrder = 10;
  s.userData.placeholderLabel = true;
  return s;
}

/** Tạo InstancedMesh cho mọi mesh trong cảnh GLB (dùng chung geometry/material của cache, không sửa bản gốc). */
function instanceGLB(root, normalize, matrices, { castShadow = false, materialFor = null } = {}) {
  root.updateMatrixWorld(true);
  const group = new THREE.Group();
  const tmp = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, materialFor ? materialFor(o) : o.material, matrices.length);
    matrices.forEach((m, k) => im.setMatrixAt(k, tmp.copy(m).multiply(normalize).multiply(o.matrixWorld)));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = castShadow; im.receiveShadow = false;
    im.name = o.name;
    group.add(im);
  });
  return group;
}

/**
 * Đặt GLB thành các Mesh riêng (dùng chung geometry/material) để frustum culling theo từng bản —
 * hợp với mô hình nặng như vòm/cột: chỉ các bản trong tầm nhìn được vẽ (đổi lại vài draw call).
 */
function placeGLB(root, normalize, matrices, { castShadow = false, materialFor = null } = {}) {
  root.updateMatrixWorld(true);
  const group = new THREE.Group();
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  matrices.forEach((m) => {
    for (const o of meshes) {
      const mesh = new THREE.Mesh(o.geometry, materialFor ? materialFor(o) : o.material);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(m).multiply(normalize).multiply(o.matrixWorld);
      mesh.castShadow = castShadow;
      mesh.name = o.name;
      group.add(mesh);
    }
  });
  return group;
}

function preciseBox(root) { return new THREE.Box3().setFromObject(root, true); }

export class RotundaHall {
  constructor({ renderer, scene, tier = 'low', getRoomInfo = () => [], onStatus = () => {} }) {
    this.renderer = renderer;
    this.scene = scene;
    this.tier = tier;
    this.getRoomInfo = getRoomInfo;
    this.onStatus = onStatus;
    this.root = new THREE.Group(); this.root.name = 'rotunda-hall';
    this.proxies = new THREE.Group(); this.proxies.name = 'hall-proxies';
    this.placeholders = new Map();
    this.plaques = [];
    this.loaded = []; this.failed = [];
    this.lighting = new LightingRig(tier);
    this.root.add(this.lighting.group);
    this.env = null;
    this.attached = false;
    this.saved = null;
    this.skeletonInfo = null;
    this.ownedGeometries = new Set();
    this.ownedMaterials = new Set();
    this.ownedTextures = new Set();
  }

  #own(mesh) {
    if (mesh.geometry) this.ownedGeometries.add(mesh.geometry);
    return mesh;
  }

  #status(msg) { try { this.onStatus(msg, this.loaded.length, this.failed.length); } catch { /* bỏ qua */ } }

  /** Dựng phần procedural ngay, sau đó nạp GLB song song; trả Promise khi tất cả đã xong (thành công hoặc lỗi). */
  build() {
    if (this.building) return this.building;
    assets.setRenderer(this.renderer);
    this.#buildFloor();
    this.#buildWalls();
    this.#buildLedge();
    this.#buildMurals();
    this.#buildPlinth();
    this.#buildTrack();
    this.#placeholdersInit();
    const jobs = [
      this.#job('AR-05', () => this.#loadDome()),
      this.#job('AR-02', () => this.#loadArches()),
      this.#job('AR-01', () => this.#loadColumns()),
      this.#job('AR-04', () => this.#loadCornice()),
      this.#job('AR-03', () => this.#loadDoor()),
      this.#job('AR-07', () => this.#loadSconces()),
      this.#job('AR-08', () => this.#loadTrackSpots()),
      this.#job('SK-01', () => this.#loadSkeleton()),
      this.#job('LT-01', () => this.#loadEnvironment()),
    ];
    this.building = Promise.allSettled(jobs).then(() => {
      this.#status(this.failed.length ? `Sảnh: ${this.loaded.length} tài nguyên, ${this.failed.length} lỗi` : `Sảnh: đã nạp ${this.loaded.length} tài nguyên`);
      return this;
    });
    return this.building;
  }

  async #job(id, fn) {
    try { await fn(); this.loaded.push(id); this.#status(`Đang nạp sảnh… ${this.loaded.length}/9`); }
    catch (e) { this.failed.push({ id, error: e.message }); console.warn(`[RotundaHall] ${id}:`, e.message); this.#status(`Thiếu/hỏng ${id}`); throw e; }
  }

  // ---------- Procedural ----------
  #buildFloor() {
    const g = new THREE.Group(); g.name = 'floor';
    const flat = (geo) => geo.rotateX(-Math.PI / 2);
    const med = this.#own(new THREE.Mesh(flat(new THREE.CircleGeometry(10.45, 128)), material('medallion')));
    med.receiveShadow = true; g.add(med);
    const band = this.#own(new THREE.Mesh(flat(new THREE.RingGeometry(10.45, 11.7, 128, 1)), scaledMaterial('floor-burgundy', 23.4, 23.4)));
    band.receiveShadow = true; g.add(band);
    const sectors = [[], []];
    for (let i = 0; i < 12; i++) {
      const a = i * BAY;
      sectors[i % 2].push(flat(new THREE.RingGeometry(11.7, 17.95, 12, 1, a - Math.PI / 2 - BAY / 2, BAY)));
    }
    [['floor-ivory', sectors[0]], ['floor-limestone', sectors[1]]].forEach(([name, parts]) => {
      const m = this.#own(new THREE.Mesh(mergeGeometries(parts), scaledMaterial(name, 35.9, 35.9)));
      m.receiveShadow = true; g.add(m);
    });
    // Chỉ đồng khảm sàn: vòng tròn đồng tâm + đường phân khu.
    const inlay = [];
    for (const [r, w] of [[10.45, 0.07], [11.7, 0.07], [12.2, 0.05], [16.95, 0.05]]) inlay.push(flat(new THREE.RingGeometry(r - w / 2, r + w / 2, 160, 1)));
    for (let i = 0; i < 12; i++) {
      const b = (i + 0.5) * BAY;
      const strip = flat(new THREE.PlaneGeometry(0.045, 5.2)).translate(0, 0, 14.55);
      inlay.push(strip.applyMatrix4(RY(b)));
    }
    const inl = this.#own(new THREE.Mesh(mergeGeometries(inlay), material('bronze')));
    inl.position.y = 0.004; g.add(inl);
    this.root.add(g);
  }

  #buildWalls() {
    const { openHalf: oh, spring, H, wallThick, wallInner } = HALL;
    const hw = (wallInner + wallThick) * Math.tan(BAY / 2);
    const s = new THREE.Shape();
    s.moveTo(-hw, 0); s.lineTo(-oh, 0); s.lineTo(-oh, spring);
    s.absarc(0, spring, oh, Math.PI, 0, true);
    s.lineTo(oh, 0); s.lineTo(hw, 0); s.lineTo(hw, H); s.lineTo(-hw, H); s.lineTo(-hw, 0);
    const bayGeo = new THREE.ExtrudeGeometry(s, { depth: wallThick, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -wallThick);
    const mats = Array.from({ length: 12 }, (_, i) => bayMatrix(i));
    const wall = this.#own(new THREE.Mesh(mergeTransformed(bayGeo, mats), scaledMaterial('wall-stone', 1, 1)));
    wall.name = 'walls'; wall.receiveShadow = true;
    bayGeo.dispose();
    // Chân tường cẩm thạch tối hai bên cổng.
    const skirtW = hw - oh - 0.1;
    const skirt = new THREE.BoxGeometry(skirtW, 0.34, 0.07);
    const skirtParts = [];
    for (const m of mats) for (const side of [-1, 1]) skirtParts.push(skirt.clone().applyMatrix4(mul(m.clone(), T(side * (oh + 0.1 + skirtW / 2), 0.17, 0.035))));
    const sk = this.#own(new THREE.Mesh(mergeGeometries(skirtParts), scaledMaterial('marble-black', 1, 1)));
    // Hành lang tối phía sau mỗi khoảng mở (BackSide: nhìn từ sảnh thấy lòng hành lang, không chặn lối).
    const vest = new THREE.BoxGeometry(2 * oh + 0.3, HALL.openTop + 0.4, 2.8);
    const vestGeo = mergeTransformed(vest, mats.map((m) => mul(m.clone(), T(0, (HALL.openTop + 0.4) / 2, -wallThick - 1.4))));
    const vm = scaledMaterial('vestibule', 3, 3).clone(); vm.side = THREE.BackSide; this.ownedMaterials.add(vm);
    const ve = this.#own(new THREE.Mesh(vestGeo, vm));
    // Ngưỡng đồng tại mỗi cổng.
    const sill = new THREE.BoxGeometry(2 * oh, 0.02, wallThick + 0.1);
    const sillGeo = mergeTransformed(sill, mats.map((m) => mul(m.clone(), T(0, 0.01, -wallThick / 2))));
    const si = this.#own(new THREE.Mesh(sillGeo, material('bronze')));
    [skirt, vest, sill].forEach((x) => x.dispose());
    this.root.add(wall, sk, ve, si);
  }

  #buildLedge() {
    // Gờ đỡ chân mái (che khe giữa tường 12 cạnh và vành mái tròn) + băng phù điêu (ornament).
    const ring = new THREE.RingGeometry(16.85, 17.9, 120, 1).rotateX(Math.PI / 2);
    const ledge = this.#own(new THREE.Mesh(ring, material('plaster')));
    ledge.position.y = HALL.ledgeY;
    const drum = new THREE.CylinderGeometry(16.95, 16.95, HALL.domeBase - HALL.ledgeY, 120, 1, true);
    const frieze = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.BackSide, envMapIntensity: 0.5 });
    this.ownedMaterials.add(frieze);
    assets.texture('TX-08').then((t0) => {
      const t = t0.clone(); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
      // Băng hoa văn chiếm ~42% giữa ảnh: lặp theo chu vi để giữ tỉ lệ không méo.
      const bandH = HALL.domeBase - HALL.ledgeY; t.repeat.set(Math.round((TAU * 16.95) / (bandH / 0.42)), 0.42); t.offset.set(0, 0.29);
      t.needsUpdate = true; frieze.map = t; frieze.needsUpdate = true; this.ownedTextures.add(t);
    }).catch(() => frieze.color.set(0xd9ccb3));
    const dr = this.#own(new THREE.Mesh(drum, frieze));
    dr.position.y = (HALL.domeBase + HALL.ledgeY) / 2;
    this.root.add(ledge, dr);
  }

  #buildMurals() {
    const { w, h, y, border: b } = HALL.mural;
    const frameParts = [];
    const frameBox = (fw, fh, x, yy) => new THREE.BoxGeometry(fw, fh, 0.09).translate(x, yy, 0.045);
    const oneFrame = mergeGeometries([frameBox(w + 2 * b, b, 0, y + h / 2 + b / 2), frameBox(w + 2 * b, b, 0, y - h / 2 - b / 2), frameBox(b, h, -w / 2 - b / 2, y), frameBox(b, h, w / 2 + b / 2, y)]);
    const plaqueZ = (HALL.archDepth - HALL.archEmbed) / 2;
    const plaqueFrame = new THREE.BoxGeometry(HALL.plaque.w + 0.1, HALL.plaque.h + 0.1, 0.05).translate(0, HALL.plaque.y, plaqueZ - 0.03);
    for (let i = 0; i < 12; i++) { frameParts.push(oneFrame.clone().applyMatrix4(bayMatrix(i))); if (i) frameParts.push(plaqueFrame.clone().applyMatrix4(bayMatrix(i))); }
    const frames = this.#own(new THREE.Mesh(mergeGeometries(frameParts), material('bronze')));
    frames.name = 'mural-frames';
    this.root.add(frames);
    oneFrame.dispose(); plaqueFrame.dispose();
    const muralGeo = new THREE.PlaneGeometry(w, h); this.ownedGeometries.add(muralGeo);
    const plaqueGeo = new THREE.PlaneGeometry(HALL.plaque.w, HALL.plaque.h); this.ownedGeometries.add(plaqueGeo);
    const rooms = this.getRoomInfo();
    for (let i = 1; i <= 11; i++) {
      const id = String(i).padStart(2, '0');
      const m = new THREE.MeshStandardMaterial({ color: 0x8d8478, roughness: 0.82, envMapIntensity: 0.3 });
      this.ownedMaterials.add(m);
      const mesh = new THREE.Mesh(muralGeo, m);
      mesh.applyMatrix4(mul(bayMatrix(i), T(0, y, 0.095)));
      mesh.name = `mural-${id}`;
      this.root.add(mesh);
      // Tranh cổng theo manifest MU-Pxx; nếu đường dẫn manifest không tồn tại, dùng tranh panorama cùng phòng (MU-xx).
      assets.texture(`MU-P${id}`).catch(() => assets.texture(`MU-${id}`).then((t) => { mesh.userData.fallback = `MU-${id}`; return t; }))
        .then((t) => { m.map = t; m.color.set(0xffffff); m.needsUpdate = true; mesh.userData.source = mesh.userData.fallback || `MU-P${id}`; })
        .catch(() => { mesh.add(Object.assign(labelSprite(`PLACEHOLDER · thiếu tranh cổng ${id}`), { position: new THREE.Vector3(0, 0, 0.3) })); });
      const pt = canvasTexture(1024, 160, () => {});
      this.ownedTextures.add(pt);
      const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5, metalness: 0.2, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: 0.12 });
      this.ownedMaterials.add(pm);
      const plaque = new THREE.Mesh(plaqueGeo, pm);
      plaque.applyMatrix4(mul(bayMatrix(i), T(0, HALL.plaque.y, plaqueZ)));
      plaque.userData.room = i;
      this.plaques.push({ i, tex: pt, info: rooms[i - 1] });
      this.root.add(plaque);
    }
    this.refreshPlaques();
    this.#buildMainBay(muralGeo, plaqueGeo);
  }

  /** Vẽ lại nhãn tiếng Việt + trạng thái từng phòng (gọi khi tiến độ thay đổi). */
  refreshPlaques() {
    const rooms = this.getRoomInfo();
    for (const p of this.plaques) {
      const r = rooms[p.i - 1] || {};
      p.tex.userData.redraw((g, w, h) => {
        const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#3a3024'); grd.addColorStop(1, '#231d16');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#b89356'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ecd9ac';
        const title = `${String(p.i).padStart(2, '0')} · ${(r.title || '').toUpperCase()}`;
        fitText(g, title, w - 70, 54); g.fillText(title, w / 2, 62);
        const sub = `${r.date || ''}   ·   ${r.done ? '✓ ĐÃ GIÁM ĐỊNH' : 'CHƯA GIÁM ĐỊNH'}`;
        g.fillStyle = r.done ? '#c9e0a5' : '#c8b58e';
        fitText(g, sub, w - 90, 30, '500', 'system-ui, Segoe UI, sans-serif'); g.fillText(sub, w / 2, 118);
      });
    }
  }

  #buildMainBay(muralGeo, plaqueGeo) {
    const M = bayMatrix(0);
    // Bảng thương hiệu thay vị trí tranh phía trên cổng chính (nền trắng, Deep Navy/Coral theo bộ nhận diện V1.3).
    const tex = canvasTexture(1530, 510, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); });
    this.ownedTextures.add(tex);
    const mm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.08 });
    this.ownedMaterials.add(mm);
    const panel = new THREE.Mesh(muralGeo, mm);
    panel.applyMatrix4(mul(M.clone(), T(0, HALL.mural.y, 0.095)));
    panel.name = 'brand-panel';
    this.root.add(panel);
    loadImage(BRAND.logo).then((im) => tex.userData.redraw((g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      const lw = w * 0.62, lh = lw * im.height / im.width;
      const lh2 = Math.min(lh, h * 0.62), lw2 = lh2 * im.width / im.height;
      g.drawImage(im, (w - lw2) / 2, h * 0.08, lw2, lh2);
      g.fillStyle = BRAND.navy; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, 'THE ROTUNDA OF LIFE  ·  BẢO TÀNG SỰ SỐNG TIỀN SỬ', w - 120, 50, '600', 'system-ui, Segoe UI, sans-serif');
      g.fillText('THE ROTUNDA OF LIFE  ·  BẢO TÀNG SỰ SỐNG TIỀN SỬ', w / 2, h * 0.84);
    })).catch(() => tex.userData.redraw((g, w, h) => {
      g.fillStyle = BRAND.navy; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 120px system-ui, sans-serif';
      g.fillText('HPEduVerse', w / 2, h * 0.42); g.font = '600 48px system-ui, sans-serif'; g.fillText('THE ROTUNDA OF LIFE', w / 2, h * 0.75);
    }));
    const doorTop = this.#doorHeight(), doorTopPlaque = doorTop + 0.38;
    // Biển cổng chính (không lẫn nhãn phòng), đặt ngay trên cửa trong ô bán nguyệt.
    const pt = canvasTexture(1024, 160, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#3a3024'); grd.addColorStop(1, '#231d16');
      g.fillStyle = grd; g.fillRect(0, 0, w, h); g.strokeStyle = '#b89356'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ecd9ac';
      fitText(g, 'CỔNG CHÍNH · LỐI RA', w - 70, 56); g.fillText('CỔNG CHÍNH · LỐI RA', w / 2, 62);
      g.fillStyle = '#c8b58e'; fitText(g, 'Bấm cửa để lưu tiến độ và trở về sách khảo cổ', w - 90, 30, '500', 'system-ui, Segoe UI, sans-serif');
      g.fillText('Bấm cửa để lưu tiến độ và trở về sách khảo cổ', w / 2, 118);
    });
    this.ownedTextures.add(pt);
    const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5, metalness: 0.2, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: 0.12 });
    this.ownedMaterials.add(pm);
    const plaque = new THREE.Mesh(plaqueGeo, pm);
    plaque.applyMatrix4(mul(M.clone(), T(0, doorTopPlaque, 0.16)));
    this.root.add(plaque);
    // Ô bán nguyệt phía trên cửa (cửa GLB thấp hơn khoảng mở của vòm): đá kem + biểu tượng HP.
    const { openHalf: oh, spring } = HALL;
    const lun = new THREE.Shape();
    lun.moveTo(-oh, doorTop); lun.lineTo(oh, doorTop); lun.lineTo(oh, spring); lun.absarc(0, spring, oh, 0, Math.PI, false); lun.lineTo(-oh, doorTop);
    const lunGeo = new THREE.ShapeGeometry(lun, 24);
    const lunette = this.#own(new THREE.Mesh(lunGeo, scaledMaterial('column-stone', 1, 1)));
    lunette.applyMatrix4(mul(M.clone(), T(0, 0, 0.12)));
    this.root.add(lunette);
    const st = canvasTexture(512, 512, (g, w, h) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 6, 0, TAU); g.fill(); });
    this.ownedTextures.add(st);
    const sm = new THREE.MeshStandardMaterial({ map: st, transparent: true, roughness: 0.6, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.08 });
    this.ownedMaterials.add(sm);
    const roundel = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), sm);
    this.ownedGeometries.add(roundel.geometry);
    roundel.applyMatrix4(mul(M.clone(), T(0, HALL.spring + 0.25, 0.14)));
    this.root.add(roundel);
    loadImage(BRAND.symbol).then((im) => st.userData.redraw((g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 6, 0, TAU); g.fill();
      g.strokeStyle = '#b89356'; g.lineWidth = 10; g.stroke();
      const s = w * 0.62, r = im.width / im.height; const dw = r >= 1 ? s : s * r, dh = r >= 1 ? s / r : s;
      g.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
    })).catch(() => {});
  }

  #doorHeight() { return (2 * HALL.openHalf) * (2.667 / 2.124); } // theo tỉ lệ bounds main-door.glb (rộng 2.124, cao 2.667)

  #buildPlinth() {
    const { rx, rz, top } = HALL.plinth;
    const g = new THREE.Group(); g.name = 'skeleton-plinth';
    const ell = (ex, ez, h, y, mat, seg = 96) => {
      const geo = new THREE.CylinderGeometry(1, 1, h, seg, 1).applyMatrix4(new THREE.Matrix4().makeScale(ex, 1, ez));
      const m = this.#own(new THREE.Mesh(geo, mat)); m.position.y = y; m.receiveShadow = true; g.add(m); return m;
    };
    const per = (ex, ez) => Math.PI * (3 * (ex + ez) - Math.sqrt((3 * ex + ez) * (ex + 3 * ez)));
    ell(rx + 0.32, rz + 0.32, 0.14, 0.07, scaledMaterial('marble-black', per(rx + 0.32, rz + 0.32), 0.14));
    ell(rx, rz, 0.36, 0.14 + 0.18, scaledMaterial('pedestal', per(rx, rz), 0.36));
    ell(rx + 0.03, rz + 0.03, 0.05, 0.49, material('bronze'));
    ell(rx + 0.12, rz + 0.12, top - 0.515, (top + 0.515) / 2, scaledMaterial('floor-ivory', per(rx, rz), 0.1));
    // Rào chắn: trụ đồng + tay vịn elip.
    const { rx: Rx, rz: Rz, h, posts } = HALL.rail;
    const post = new THREE.CylinderGeometry(0.035, 0.045, h, 12).translate(0, h / 2, 0);
    const knob = new THREE.SphereGeometry(0.06, 12, 8).translate(0, h + 0.03, 0);
    const postGeo = mergeGeometries([post, knob]); post.dispose(); knob.dispose();
    const pm = new THREE.InstancedMesh(postGeo, material('bronze'), posts);
    this.ownedGeometries.add(postGeo);
    for (let k = 0; k < posts; k++) { const t = k / posts * TAU; pm.setMatrixAt(k, T(Rx * Math.cos(t), 0, Rz * Math.sin(t))); }
    pm.computeBoundingSphere(); g.add(pm);
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, k) => { const t = k / 64 * TAU; return new THREE.Vector3(Rx * Math.cos(t), h - 0.06, Rz * Math.sin(t)); }), true);
    g.add(this.#own(new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 0.022, 6, true), material('bronze'))));
    // Bảng tên trên mép trước bệ (hướng cửa chính).
    const tex = canvasTexture(1024, 256, (c, w, hh) => {
      c.fillStyle = '#211c16'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#b89356'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, hh - 20);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#efdcb0'; c.font = '700 74px Georgia, serif'; c.fillText('BRACHIOSAURUS', w / 2, 74);
      c.fillStyle = '#d8c59c'; fitText(c, 'Bộ xương trưng bày · Kỷ Jura muộn · Bắc Mỹ', w - 80, 38, '500', 'system-ui, Segoe UI, sans-serif'); c.fillText('Bộ xương trưng bày · Kỷ Jura muộn · Bắc Mỹ', w / 2, 150);
      c.fillStyle = '#a99c80'; fitText(c, 'Mô hình 3D · quy mô tạm (cao ~12 m), chưa đối chiếu số đo mẫu gốc', w - 80, 26, '400', 'system-ui, Segoe UI, sans-serif');
      c.fillText('Mô hình 3D · quy mô tạm (cao ~12 m), chưa đối chiếu số đo mẫu gốc', w / 2, 205);
    });
    this.ownedTextures.add(tex);
    const lm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1 });
    this.ownedMaterials.add(lm);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), lm);
    this.ownedGeometries.add(label.geometry);
    label.position.set(0, top + 0.17, rz - 0.05); label.rotation.x = -Math.PI / 3.2;
    g.add(label);
    this.root.add(g);
    // Proxy va chạm/che khuất (không dùng mesh GLB chi tiết).
    const proxy = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h + 0.1, 32).applyMatrix4(new THREE.Matrix4().makeScale(Rx, 1, Rz)).translate(0, (h + 0.1) / 2, 0), new THREE.MeshBasicMaterial());
    proxy.userData.kind = 'plinth';
    this.ownedGeometries.add(proxy.geometry);
    this.proxies.add(proxy);
  }

  #trackFixtureMatrix(i) {
    const b = (i + 0.5) * BAY;
    const p = new THREE.Vector3(Math.sin(b) * HALL.track.radius, HALL.track.y, Math.cos(b) * HALL.track.radius);
    return mul(T(p.x, p.y, p.z), RY(b + Math.PI / 2), S(1.6));
  }

  #buildTrack() {
    const ring = new THREE.TorusGeometry(HALL.track.radius, 0.035, 6, 180).rotateX(Math.PI / 2);
    const rail = this.#own(new THREE.Mesh(ring, material('bronze')));
    rail.position.y = HALL.track.y + 0.02;
    this.root.add(rail);
    // Nguồn sáng thật đặt tại đầu đèn rọi (độc lập với mesh GLB).
    const heads = Array.from({ length: 12 }, (_, i) => new THREE.Vector3(0.05, -0.3, 0).applyMatrix4(this.#trackFixtureMatrix(i)));
    this.lighting.placeSpots(heads);
  }

  #placeholdersInit() {
    const add = (key, obj, labelText, labelPos) => {
      obj.userData.placeholder = key;
      if (labelText) { const l = labelSprite(labelText); l.position.copy(labelPos); l.visible = false; obj.add(l); obj.userData.label = l; }
      this.placeholders.set(key, obj); this.root.add(obj);
    };
    const dome = this.#own(new THREE.Mesh(new THREE.SphereGeometry(HALL.domeRim, 48, 16, 0, TAU, 0, Math.PI / 2), material('plaster').clone()));
    dome.material.side = THREE.BackSide; this.ownedMaterials.add(dome.material);
    dome.position.y = HALL.domeBase;
    add('AR-05', dome, 'PLACEHOLDER · mái vòm procedural (coffer.glb chưa nạp)', new THREE.Vector3(0, 9, 0));
    const pier = new THREE.BoxGeometry(0.7, HALL.spring, 0.8).translate(0, HALL.spring / 2, 0.4);
    const head = new THREE.BoxGeometry(HALL.archWidth, HALL.archH - HALL.spring, 0.8).translate(0, (HALL.archH + HALL.spring) / 2, 0.4);
    const frameGeo = mergeGeometries([pier.clone().translate(-HALL.openHalf - 0.35, 0, 0), pier.clone().translate(HALL.openHalf + 0.35, 0, 0), head]);
    const arches = new THREE.InstancedMesh(frameGeo, material('column-stone'), 12);
    this.ownedGeometries.add(frameGeo);
    for (let i = 0; i < 12; i++) arches.setMatrixAt(i, bayMatrix(i));
    arches.computeBoundingSphere();
    add('AR-02', arches, null);
    const col = new THREE.CylinderGeometry(0.7, 0.78, HALL.H, 20).translate(0, HALL.H / 2, 0);
    const cols = new THREE.InstancedMesh(col, material('column-stone'), 12);
    this.ownedGeometries.add(col);
    for (let i = 0; i < 12; i++) { const b = (i + 0.5) * BAY; cols.setMatrixAt(i, T(Math.sin(b) * HALL.columnRadius, 0, Math.cos(b) * HALL.columnRadius)); }
    cols.computeBoundingSphere();
    add('AR-01', cols, null);
    const door = this.#own(new THREE.Mesh(new THREE.BoxGeometry(2 * HALL.openHalf, this.#doorHeight(), 0.12).translate(0, this.#doorHeight() / 2, 0.25), material('walnut')));
    door.applyMatrix4(bayMatrix(0));
    add('AR-03', door, 'PLACEHOLDER · cửa chính (main-door.glb chưa nạp)', new THREE.Vector3(0, 2, 0.6));
    const skel = new THREE.Group();
    add('SK-01', skel, 'Đang nạp bộ xương Brachiosaurus…', new THREE.Vector3(0, 3, 0));
    skel.userData.label.visible = true;
    [pier, head].forEach((x) => x.dispose());
  }

  #resolvePlaceholder(key, ok) {
    const p = this.placeholders.get(key);
    if (!p) return;
    if (ok) { this.root.remove(p); this.placeholders.delete(key); }
    else if (p.userData.label) {
      p.userData.label.visible = true;
      if (key === 'SK-01') p.userData.label.material.map.userData.redraw((g, w, h) => {
        g.fillStyle = 'rgba(20,16,12,.85)'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb27a'; g.textAlign = 'center'; g.textBaseline = 'middle';
        fitText(g, 'PLACEHOLDER · thiếu/hỏng brachiosaurus-skeleton.glb · bệ để trống', w - 40, 40, '600', 'system-ui, sans-serif');
        g.fillText('PLACEHOLDER · thiếu/hỏng brachiosaurus-skeleton.glb · bệ để trống', w / 2, h / 2);
      });
    }
  }

  // ---------- GLB ----------
  async #withPlaceholder(key, fn) {
    try { await fn(); this.#resolvePlaceholder(key, true); }
    catch (e) { this.#resolvePlaceholder(key, false); throw e; }
  }

  #loadDome() {
    return this.#withPlaceholder('AR-05', async () => {
      const g = await assets.gltf('AR-05', { tier: this.tier });
      const dome = g.scene.clone();
      const box = preciseBox(g.scene);
      // Kiểm tra: coffer.glb là mái Pantheon trọn vẹn (360°, có oculus), không phải module -> dùng một lần, không dựng mái procedural.
      const rim = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
      const s = HALL.domeRim / rim;
      const c = box.getCenter(new THREE.Vector3());
      dome.scale.setScalar(s);
      dome.position.set(-c.x * s, HALL.domeBase - box.min.y * s, -c.z * s);
      dome.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = true; } });
      dome.name = 'dome-coffer';
      this.root.add(dome);
      const height = (box.max.y - box.min.y) * s;
      this.domeInfo = { scale: +s.toFixed(4), rimRadius: HALL.domeRim, base: HALL.domeBase, top: +(HALL.domeBase + height).toFixed(2), sourceSize: box.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3)), triangles: g.userData.triangles, url: g.userData.url };
      // Kính giếng trời phía trên oculus (oculus đo được r ≈ 2.4 đơn vị gốc).
      const sky = new THREE.Mesh(new THREE.CircleGeometry(2.6 * s, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe9f1f4 }));
      this.ownedGeometries.add(sky.geometry); this.ownedMaterials.add(sky.material);
      sky.position.y = HALL.domeBase + height + 0.4;
      sky.name = 'oculus-sky';
      this.root.add(sky);
    });
  }

  #loadArches() {
    return this.#withPlaceholder('AR-02', async () => {
      const g = await assets.gltf('AR-02', { tier: this.tier });
      const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const s = HALL.archH / size.y;
      const N = mul(T(0, 0, HALL.archDepth / 2 - HALL.archEmbed), S(s), T(-c.x, -box.min.y, -c.z));
      const inst = placeGLB(g.scene, N, Array.from({ length: 12 }, (_, i) => bayMatrix(i)), { castShadow: this.tier === 'high' });
      inst.name = 'arches'; this.root.add(inst);
      this.archInfo = { scale: +s.toFixed(3), size: size.toArray().map((v) => +(v * s).toFixed(2)), opening: { width: +(2 * HALL.openHalf).toFixed(2), spring: +HALL.spring.toFixed(2), top: +HALL.openTop.toFixed(2) }, triangles: g.userData.triangles, url: g.userData.url };
    });
  }

  #loadColumns() {
    return this.#withPlaceholder('AR-01', async () => {
      const g = await assets.gltf('AR-01', { tier: this.tier });
      const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const s = HALL.H / size.y;
      const N = mul(S(s), T(-c.x, -box.min.y, -c.z));
      // column.glb chỉ có màu xám phẳng (không texture): tint sang đá kem trên bản sao vật liệu, file nguồn giữ nguyên.
      const tinted = new Map();
      const materialFor = (o) => {
        if (!tinted.has(o.material)) { const m = o.material.clone(); m.color.set(0xd9ccb2); m.roughness = 0.62; m.metalness = 0; tinted.set(o.material, m); this.ownedMaterials.add(m); }
        return tinted.get(o.material);
      };
      const mats = Array.from({ length: 12 }, (_, i) => { const b = (i + 0.5) * BAY; return mul(T(Math.sin(b) * HALL.columnRadius, 0, Math.cos(b) * HALL.columnRadius), RY(b)); });
      const inst = placeGLB(g.scene, N, mats, { materialFor, castShadow: this.tier === 'high' });
      inst.name = 'columns'; this.root.add(inst);
      this.columnInfo = { scale: +s.toFixed(3), diameter: +(size.x * s).toFixed(2), triangles: g.userData.triangles, url: g.userData.url };
    });
  }

  #loadCornice() {
    return (async () => {
      const g = await assets.gltf('AR-04', { tier: this.tier });
      const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3());
      const half = HALL.wallInner * Math.tan(BAY / 2);
      const s = half / size.x; // 2 đoạn/phân khu, scale đồng nhất (không kéo méo hoa văn)
      const N = mul(T(0, HALL.ledgeY - size.y * s, 0), S(s), T(-box.min.x, -box.min.y, -box.min.z));
      const mats = [];
      for (let i = 0; i < 12; i++) for (const x0 of [-half, 0]) mats.push(mul(bayMatrix(i), T(x0, 0, 0)));
      const tinted = new Map();
      const materialFor = (o) => {
        if (!tinted.has(o.material)) { const m = o.material.clone(); m.color.set(0xe2d6bf); m.roughness = 0.7; tinted.set(o.material, m); this.ownedMaterials.add(m); }
        return tinted.get(o.material);
      };
      const inst = instanceGLB(g.scene, N, mats, { materialFor });
      inst.name = 'cornice'; this.root.add(inst);
      this.corniceInfo = { scale: +s.toFixed(3), segments: mats.length, height: +(size.y * s).toFixed(2), triangles: g.userData.triangles, url: g.userData.url };
    })();
  }

  #loadDoor() {
    return this.#withPlaceholder('AR-03', async () => {
      const g = await assets.gltf('AR-03', { tier: this.tier });
      const door = g.scene.clone();
      const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const s = (2 * HALL.openHalf) / size.x;
      door.applyMatrix4(mul(bayMatrix(0), T(0, 0, 0.25), S(s), T(-c.x, -box.min.y, -c.z)));
      door.name = 'main-door';
      // Kính cửa dùng KHR_materials_transmission -> three tạo thêm một lượt render toàn cảnh (gấp đôi draw call).
      // Trên bản sao vật liệu: thay bằng kính trong suốt thường (file nguồn giữ nguyên).
      door.traverse((o) => {
        if (!o.isMesh || !(o.material.transmission > 0)) return;
        const m = o.material.clone(); m.transmission = 0; m.transparent = true; m.opacity = 0.35; m.depthWrite = false; m.roughness = 0.08;
        this.ownedMaterials.add(m); o.material = m;
      });
      // Cổng đóng nguyên khối: không tách cánh, không animation.
      this.root.add(door);
      this.doorInfo = { scale: +s.toFixed(3), size: size.toArray().map((v) => +(v * s).toFixed(2)), triangles: g.userData.triangles };
    });
  }

  #loadSconces() {
    return (async () => {
      const g = await assets.gltf('AR-07', { tier: this.tier });
      const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3());
      const s = 0.95 / size.y;
      // Tấm đế ở -X của GLB -> quay để tay đèn hướng vào tâm (+Z cục bộ), đế áp mặt tường.
      const N = mul(T(0, 0, -box.min.x * s), RY(-Math.PI / 2), S(s));
      const mats = [];
      for (let i = 0; i < 12; i++) for (const side of [-1, 1]) mats.push(mul(bayMatrix(i), T(side * HALL.sconceTangent, HALL.sconceY, 0)));
      const glassMat = new Map();
      const materialFor = (o) => {
        if (!/Cylinder\.010/.test(o.name)) return o.material;
        // Kính chụp đèn: phát sáng trang trí (không chiếu sáng cảnh).
        if (!glassMat.has(o.material)) { const m = o.material.clone(); m.emissive.set(0xffc98a); m.emissiveIntensity = 0.9; glassMat.set(o.material, m); this.ownedMaterials.add(m); }
        return glassMat.get(o.material);
      };
      const inst = instanceGLB(g.scene, N, mats, { materialFor });
      inst.name = 'sconces'; this.root.add(inst);
      this.sconceInfo = { scale: +s.toFixed(3), count: mats.length, triangles: g.userData.triangles };
    })();
  }

  #loadTrackSpots() {
    return (async () => {
      const g = await assets.gltf('AR-08', { tier: this.tier });
      const box = preciseBox(g.scene);
      const N = T(0, -box.max.y, 0); // đế đèn chạm ray
      const inst = instanceGLB(g.scene, N, Array.from({ length: 12 }, (_, i) => this.#trackFixtureMatrix(i)));
      inst.name = 'track-spots'; this.root.add(inst);
    })();
  }

  #loadSkeleton() {
    return this.#withPlaceholder('SK-01', async () => {
      const g = await assets.gltf('SK-01', { tier: this.tier });
      const skel = g.scene.clone();
      // Căn trục dài theo X (bệ elip dài theo X) bằng PCA trên mặt phẳng XZ.
      const pts = [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position, v = new THREE.Vector3(), step = Math.max(1, Math.floor(p.count / 6000));
        for (let k = 0; k < p.count; k += step) pts.push(v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).clone());
      });
      let mx = 0, mz = 0; for (const p of pts) { mx += p.x; mz += p.z; } mx /= pts.length; mz /= pts.length;
      let sxx = 0, szz = 0, sxz = 0; for (const p of pts) { const dx = p.x - mx, dz = p.z - mz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
      const angle = 0.5 * Math.atan2(2 * sxz, sxx - szz);
      const wrap = new THREE.Group(); wrap.add(skel);
      skel.rotation.y = angle;
      wrap.updateMatrixWorld(true);
      let box = preciseBox(wrap), size = box.getSize(new THREE.Vector3());
      const L = HALL.skeleton;
      const s = Math.min(L.targetHeight / size.y, (2 * L.maxHalfLen) / size.x, (2 * L.maxHalfWid) / size.z);
      wrap.scale.setScalar(s);
      wrap.updateMatrixWorld(true);
      box = preciseBox(wrap); const c = box.getCenter(new THREE.Vector3());
      wrap.position.set(-c.x, HALL.plinth.top - box.min.y, -c.z);
      wrap.updateMatrixWorld(true);
      wrap.traverse((o) => { if (o.isMesh) { o.castShadow = this.tier === 'high'; } });
      wrap.name = 'brachiosaurus-skeleton';
      this.root.add(wrap);
      box = preciseBox(wrap); size = box.getSize(new THREE.Vector3());
      this.skeletonInfo = { scale: +s.toFixed(3), rotationY: +angle.toFixed(3), size: size.toArray().map((v) => +v.toFixed(2)), triangles: g.userData.triangles, url: g.userData.url };
      this.#skeletonProxies(wrap, box);
    });
  }

  /** Proxy chọn/che khuất bộ xương: lưới ô hộp thô từ mật độ đỉnh (không raycast mesh chi tiết). */
  #skeletonProxies(obj, box) {
    const nx = 14, ny = 10, nz = 4, size = box.getSize(new THREE.Vector3());
    const cell = new THREE.Vector3(size.x / nx, size.y / ny, size.z / nz);
    const occ = new Uint16Array(nx * ny * nz);
    const v = new THREE.Vector3();
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 20000));
      for (let k = 0; k < p.count; k += step) {
        v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).sub(box.min);
        const ix = Math.min(nx - 1, Math.floor(v.x / cell.x)), iy = Math.min(ny - 1, Math.floor(v.y / cell.y)), iz = Math.min(nz - 1, Math.floor(v.z / cell.z));
        occ[ix + nx * (iy + ny * iz)]++;
      }
    });
    const parts = [];
    for (let iz = 0; iz < nz; iz++) for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      if (occ[ix + nx * (iy + ny * iz)] < 4) continue;
      parts.push(new THREE.BoxGeometry(cell.x, cell.y, cell.z).translate(box.min.x + (ix + 0.5) * cell.x, box.min.y + (iy + 0.5) * cell.y, box.min.z + (iz + 0.5) * cell.z));
    }
    if (!parts.length) return;
    const proxy = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial());
    parts.forEach((p) => p.dispose());
    proxy.userData.kind = 'skeleton';
    this.ownedGeometries.add(proxy.geometry);
    this.proxies.add(proxy);
    this.proxies.updateMatrixWorld(true);
  }

  async #loadEnvironment() {
    this.env = await assets.environment('LT-01');
    if (this.attached) this.scene.environment = this.env;
  }

  // ---------- Vòng đời ----------
  attach() {
    if (this.attached) return;
    this.attached = true;
    this.saved = { environment: this.scene.environment, background: this.scene.background, exposure: this.renderer.toneMappingExposure, shadow: this.renderer.shadowMap.enabled };
    this.scene.add(this.root);
    if (this.env) this.scene.environment = this.env;
    this.scene.background = new THREE.Color(0x1c1a17);
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = this.tier === 'high';
  }

  detach() {
    if (!this.attached) return;
    this.attached = false;
    this.scene.remove(this.root);
    if (this.saved) {
      this.scene.environment = this.saved.environment; this.scene.background = this.saved.background;
      this.renderer.toneMappingExposure = this.saved.exposure; this.renderer.shadowMap.enabled = this.saved.shadow;
    }
  }

  setLightingMode(mode) { this.lighting.setMode(mode); }

  /** Đối tượng proxy gần nhất trúng tia (kind: 'skeleton' | 'plinth'). */
  pick(raycaster) {
    const hit = raycaster.intersectObjects(this.proxies.children, false)[0];
    return hit ? { kind: hit.object.userData.kind, distance: hit.distance, point: hit.point } : null;
  }

  /** Tia từ mắt tới điểm sàn có bị bệ/bộ xương che không (dùng cho click-to-move). */
  occluded(origin, dir, maxT) {
    const rc = new THREE.Raycaster(new THREE.Vector3(...origin), new THREE.Vector3(...dir).normalize(), 0.06, Math.max(0.1, maxT - 0.08));
    return rc.intersectObjects(this.proxies.children, false).length > 0;
  }

  info() {
    return {
      tier: this.tier, loaded: [...this.loaded], failed: [...this.failed],
      dome: this.domeInfo, arch: this.archInfo, column: this.columnInfo, cornice: this.corniceInfo, door: this.doorInfo, sconce: this.sconceInfo, skeleton: this.skeletonInfo,
      lights: this.lighting.activeLightCount, placeholders: [...this.placeholders.keys()],
    };
  }

  dispose() {
    this.detach();
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedTextures.forEach((t) => t.dispose());
    this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    // Geometry/material/texture GLB và MaterialLibrary thuộc cache dùng chung -> không dispose ở đây.
  }
}
