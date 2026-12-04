// Sảnh chính Rotunda — GLB thực tế (arch, cột modular qua ColumnFactory, main-door, wall-sconce, track-spot,
// brachiosaurus-skeleton) + kiến trúc procedural (sàn, tường tròn, entablature tròn, mái vòm coffer + oculus,
// bệ, rào đồng thau dây nhung, khung tranh, ray đèn) + ánh sáng lập trình.
// Phase 1: coffer.glb và cornice.glb KHÔNG còn đặt vào sảnh (03/12/2026: đã loại bỏ khỏi repo theo yêu cầu người dùng).
// Toạ độ: mét, Y-up, tâm sảnh tại gốc; phân khu i có tâm tại góc a = i·30° theo hướng (sin a, 0, cos a);
// phân khu 0 = cổng chính (+Z) như V5. Mỗi phân khu có hệ cục bộ: +X tiếp tuyến, +Z hướng vào tâm.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { assets } from '../core/AssetManager.js';
import { material, scaledMaterial } from '../materials/MaterialLibrary.js';
import { LightingRig, LIGHT_PRESETS, kelvin } from '../lighting/LightingRig.js';
import { lightSwitch, scaleEnvironment } from '../lighting/LightSwitch.js';
import { HALL, HALL_SPEC, BAY, TAU } from './hallConfig.js';
import { realScale } from '../data/realScale.js';
import { captureView, onView, passage, seeThroughInfo } from '../architecture/SeeThrough.js';
import { bend, bendMatrix, wallBayGeometry, flatBox, flatStrip, entablatureProfile, stringCourseProfile, latheRing, cofferedDome, stanchionGeometry, ropeGeometry, contactShadowTexture } from './HallArchitecture.js';
import { columnFactory } from '../architecture/ColumnFactory.js';
import { createDoorSets } from '../architecture/DoorFactory.js';
import { applyCove, setCove, setSconces, COVE, friezeTextures, FRIEZE_TILES, rosetteGeometry, ammoniteGeometry, pateraGeometry, ressautPanelGeometry, eggDartGeometry, acanthusLeafGeometry, Batch, ringFrame, thinRing } from './HallOrnament.js';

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

function fitText(g, text, maxW, size, weight = '600', family = '"Noto Serif", Georgia, serif') {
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

/**
 * Hình học floor-uplight.glb (đo 02/12 trên lưới đã giải nén Draco; gốc node quay −90°X rồi +90°X = đơn vị):
 * cao 1.09 đv (y −1 → 0.09), chân đế tâm (0, −1, −0.5); mặt kính (vùng emissive) tâm (0, −0.105, −0.327), bán kính 0.158,
 * pháp tuyến (0, 0.330, 0.944) -> đầu đèn chiếu về +z và NGÓC LÊN 19.3°. Chùm sáng lập trình dùng đúng trục này.
 */
const FLOOR_LIGHT = { foot: new THREE.Vector3(0, -1, -0.5), lens: new THREE.Vector3(0, -0.105, -0.327), normal: new THREE.Vector3(0, 0.3298, 0.944).normalize(), units: 1.09, bounds: [-1, 0.09] };

/** Khung nhìn hành lang phía phòng (cửa ra trong phòng: rộng 4.8, chân vòm 3.0) — dùng chung khi chụp sảnh. */
export const HALL_VIEW = { halfW: 2.33, yBottom: -2.2, yTop: 5.27 - 2.2, d: 2.27, size: [0, 512] };

/** Phối cảnh phòng trước khi ghé: tường trát ấm, sàn tối, tranh phục dựng MU-xx treo ở vách xa có khung vàng. */
function roomGlimpse(g, w, h, img) {
  const wall = g.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, '#8d8070'); wall.addColorStop(0.55, '#b9ab95'); wall.addColorStop(1, '#6f6253');
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  const yF = h * 0.74; // chân vách xa
  g.fillStyle = '#4a3b30'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.18, yF); g.lineTo(w * 0.82, yF); g.lineTo(w, h); g.fill();
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w * 0.18, h); g.fillRect(w * 0.82, 0, w * 0.18, h);
  g.fillStyle = '#6c5c4a'; g.fillRect(w * 0.18, yF - 6, w * 0.64, 6);
  const pw = w * 0.62, ph = pw / 3 * 1.6, px = (w - pw) / 2, py = yF - ph - h * 0.12;
  g.fillStyle = '#b08a3e'; g.fillRect(px - 6, py - 6, pw + 12, ph + 12);
  if (img) { const sw = img.width / 1.9; g.drawImage(img, (img.width - sw) / 2, 0, sw, img.height, px, py, pw, ph); }
  else { g.fillStyle = '#5d6b63'; g.fillRect(px, py, pw, ph); }
  const v = g.createRadialGradient(w / 2, h * 0.5, w * 0.2, w / 2, h * 0.5, h * 0.65); v.addColorStop(0, 'rgba(255,240,215,.12)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
}

const SCONCE_LIGHT = new THREE.Color(1.0, 0.7, 0.42).multiplyScalar(5.5), SCONCE_OFF = new THREE.Color(0, 0, 0);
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
    this.offSwitch = lightSwitch.on((sw) => this.#applySwitch(sw));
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
    this.#buildRoomDoors();
    this.#buildPassages();
    this.#buildEntablature();
    this.#buildDome();
    this.#applySwitch();
    this.#buildOrnaments();
    this.#buildMurals();
    this.#buildPlinth();
    this.#buildTrack();
    this.#placeholdersInit();
    this.jobTotal = 8;
    const jobs = [
      this.#job('AR-02', () => this.#loadArches()),
      this.#job('AR-01', () => this.#loadColumns()),
      this.#job('AR-03', () => this.#loadDoor()),
      this.#job('AR-07', () => this.#loadSconces()),
      this.#job('AR-08', () => this.#loadTrackSpots()),
      this.#job('AR-06', () => this.#loadFloorLights()),
      this.#job('SK-01', () => this.#loadSkeleton()),
      this.#job('LT-01', () => this.#loadEnvironment()),
    ];
    this.building = Promise.allSettled(jobs).then(() => {
      this.#coveAll();
      this.#applySwitch();
      this.#scheduleCaptures();
      this.#status(this.failed.length ? `Sảnh: ${this.loaded.length} tài nguyên, ${this.failed.length} lỗi` : `Sảnh: đã nạp ${this.loaded.length} tài nguyên`);
      return this;
    });
    return this.building;
  }

  async #job(id, fn) {
    try { await fn(); this.loaded.push(id); this.#status(`Đang nạp sảnh… ${this.loaded.length}/${this.jobTotal}`); }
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
    // Tường TRÒN liền khối (12 phân khu uốn lên trụ R = wallInner, gặp nhau đúng tại ±15°): khoảng mở cuốn vòm
    // trùng khoảng mở thật của arch.glb (rộng 2·openHalf, chân vòm spring), má cửa + mặt dưới cuốn xuyên hết bề dày tường.
    const { openHalf: oh, wallThick } = HALL;
    const R = HALL.wallInner, hw = (R * BAY) / 2;
    const mats = Array.from({ length: 12 }, (_, i) => bayMatrix(i));
    // Phân khu 0 (cổng chính) có khoảng mở phóng đều ×gate.scale; 11 phân khu cổng phòng giữ nguyên.
    const k = HALL.gate.scale;
    const bayGeo = wallBayGeometry(), gateGeo = wallBayGeometry({ oh: oh * k, sp: HALL.spring * k });
    const wallGeo = mergeGeometries([mergeTransformed(gateGeo, [mats[0]]), mergeTransformed(bayGeo, mats.slice(1))]);
    const wall = this.#own(new THREE.Mesh(wallGeo, scaledMaterial('wall-stone', 1, 1)));
    wall.name = 'walls'; wall.receiveShadow = true;
    bayGeo.dispose(); gateGeo.dispose();
    // Chân tường cẩm thạch tối: chạy theo cung giữa chân vòm và chân cột (bị khối chân cột/chân vòm che mép).
    const archHalf = HALL.archWidth / 2;
    const skirtParts = [];
    mats.forEach((m, i) => { const ah = i ? archHalf : archHalf * k; for (const [a, b] of [[-hw, -ah + 0.05], [ah - 0.05, hw]]) skirtParts.push(bend(flatBox(a, b, 0, 0.34, 0, 0.07, 0.25)).applyMatrix4(m)); });
    const sk = this.#own(new THREE.Mesh(mergeGeometries(skirtParts), scaledMaterial('marble-black', 1, 1)));
    sk.name = 'skirting';
    skirtParts.forEach((g) => g.dispose());
    // Hành lang tối phía sau mỗi khoảng mở (BackSide: nhìn từ sảnh thấy lòng hành lang, không chặn lối).
    const vest = new THREE.BoxGeometry(2 * oh + 0.3, HALL.openTop + 0.4, 2.8);
    const vest0 = new THREE.BoxGeometry(2 * oh * k + 0.3, HALL.openTop * k + 0.4, 2.8);
    const vestGeo = mergeGeometries([
      mergeTransformed(vest0, [mul(mats[0].clone(), T(0, (HALL.openTop * k + 0.4) / 2, -wallThick - 1.4))]),
      mergeTransformed(vest, mats.slice(1).map((m) => mul(m.clone(), T(0, (HALL.openTop + 0.4) / 2, -wallThick - 1.4)))),
    ]);
    const vm = scaledMaterial('vestibule', 3, 3).clone(); vm.side = THREE.BackSide; this.ownedMaterials.add(vm);
    const ve = this.#own(new THREE.Mesh(vestGeo, vm));
    // Ngưỡng đồng tại mỗi cổng (mặt sàn, bám đúng bề dày tường cong).
    const sill = bend(flatBox(-oh, oh, 0, 0.02, -wallThick - 0.05, 0.05, 0.2)), sill0 = bend(flatBox(-oh * k, oh * k, 0, 0.02, -wallThick - 0.05, 0.05, 0.2));
    const sillGeo = mergeGeometries([mergeTransformed(sill0, [mats[0]]), mergeTransformed(sill, mats.slice(1))]);
    const si = this.#own(new THREE.Mesh(sillGeo, material('bronze')));
    [vest, vest0, sill, sill0].forEach((x) => x.dispose());
    this.root.add(wall, sk, ve, si);
  }

  /** Mục 3.3: vách cuối hành lang sau 11 cổng phòng hiện ảnh chụp thật của phòng (khi đã ghé) hoặc phối cảnh phòng
   *  dựng từ tranh MU-xx (trước khi ghé) — cửa không còn bị chặn bởi mảng tối. */
  #buildPassages() {
    const oh = HALL.openHalf, depth = HALL.wallThick + 2.79, height = HALL.openTop + 0.4;
    this.passages = [];
    for (let i = 1; i <= 11; i++) {
      const id = String(i).padStart(2, '0');
      const fb = canvasTexture(256, 512, (g, w, h) => roomGlimpse(g, w, h, null));
      fb.colorSpace = THREE.SRGBColorSpace; this.ownedTextures.add(fb);
      const p = passage({ halfW: oh + 0.15, height, depth, fallback: fb });
      p.group.applyMatrix4(bayMatrix(i));
      p.panel.geometry && this.ownedGeometries.add(p.panel.geometry); this.ownedMaterials.add(p.panel.material);
      this.root.add(p.group);
      assets.texture(`MU-${id}`).then((t) => { if (!p.panel.userData.live) fb.userData.redraw((g, w, h) => roomGlimpse(g, w, h, t.image)); }).catch(() => {});
      const off = onView(`room:${i}`, (t) => p.setTexture(t));
      this.passages.push({ i, ...p, off, source: () => (p.panel.userData.live ? 'captured' : 'glimpse') });
    }
  }

  /** Chụp nền ảnh sảnh nhìn từ 11 cổng (cho vách sau cửa trong phòng). Mỗi cổng 1 lượt render, cách nhau 350 ms, chỉ khi sảnh đang hiển thị. */
  #scheduleCaptures() {
    if (this.captureTimer || this.disposed) return;
    const todo = Array.from({ length: 11 }, (_, k) => k + 1);
    const step = () => {
      this.captureTimer = null;
      if (this.disposed) return;
      if (!this.attached) { this.captureTimer = setTimeout(step, 1500); return; }
      const i = todo.shift(); if (i == null) return;
      const M = bayMatrix(i), eye = new THREE.Vector3(0, 2.2, 1.6).applyMatrix4(M), dir = new THREE.Vector3(0, 0, 1).transformDirection(M);
      try { captureView(this.renderer, this.scene, `hall:${i}`, { eye, dir, ...HALL_VIEW }); } catch (e) { console.warn('[RotundaHall] chụp cổng', i, e.message); }
      if (todo.length) this.captureTimer = setTimeout(step, 350);
    };
    this.captureTimer = setTimeout(step, 600);
  }

  /** Final Delta (mục 1): cửa vòm hai cánh gỗ pano + ô kính quạt cho 11 cổng phòng (bộ cửa dùng chung với cửa ra trong phòng). */
  #buildRoomDoors() {
    const mats = Array.from({ length: 11 }, (_, k) => bayMatrix(k + 1));
    const doors = createDoorSets({ halfWidth: HALL.openHalf, spring: HALL.spring, wallThick: HALL.wallThick }, mats, 'room-doors');
    doors.traverse((o) => { if (o.isMesh) this.ownedGeometries.add(o.geometry); });
    this.roomDoorInfo = doors.userData.door;
    this.root.add(doors);
  }

  /** Entablature tròn liên tục (architrave – frieze – cornice + dentil) và khối nhô phía trên mỗi cột. */
  #buildEntablature() {
    const prof = entablatureProfile();
    const R = HALL.wallInner;
    const stone = applyCove(scaledMaterial('column-stone', 1, 1));
    const archi = this.#own(new THREE.Mesh(latheRing([...prof.architrave, ...prof.cornice], 240), stone));
    archi.name = 'entablature'; archi.receiveShadow = true;
    // Frieze: phù điêu acanthus + đường cuộn procedural (normal map + albedo hốc tối), 96 ô lặp/vòng;
    // tâm mỗi ô trùng một huy chương 3D (#buildOrnaments). Trước đây dùng ảnh phẳng TX-08 (đã loại bỏ 03/12/2026).
    const friezeGeo = latheRing(prof.frieze, 360);
    const ft = friezeTextures(this.tier === 'high' ? 2048 : 1024);
    const [fy0, fy1] = [prof.frieze[0][0][0], prof.frieze[0][1][0]];
    for (const tx of [ft.normal, ft.albedo]) { tx.repeat.set(FRIEZE_TILES / (TAU * R), 1 / (fy1 - fy0)); tx.offset.set(0.5, 0); this.ownedTextures.add(tx); }
    const frieze = applyCove(new THREE.MeshStandardMaterial({ name: 'hall:frieze-relief', color: 0xffffff, map: ft.albedo, normalMap: ft.normal, normalScale: new THREE.Vector2(2.0, 2.0), roughness: 0.66, envMapIntensity: 0.55 }));
    this.ownedMaterials.add(frieze);
    const fr = this.#own(new THREE.Mesh(friezeGeo, frieze));
    fr.name = 'frieze';
    // Răng cưa (dentil): một InstancedMesh quanh chu vi.
    const d = prof.dentil, rr = R - (d.d0 + d.d1) / 2, count = Math.floor((TAU * rr) / d.pitch);
    const dg = new THREE.BoxGeometry(d.w, d.h, d.d1 - d.d0);
    this.ownedGeometries.add(dg);
    const dent = new THREE.InstancedMesh(dg, stone, count);
    for (let k = 0; k < count; k++) { const a = (k / count) * TAU; dent.setMatrixAt(k, mul(T(Math.sin(a) * rr, d.y + d.h / 2, Math.cos(a) * rr), RY(a))); }
    dent.computeBoundingSphere(); dent.name = 'dentils';
    // Ressaut: khối entablature nhô ra trên mỗi cột (đỡ abacus), mặt trước phẳng, uốn theo tường ở mặt sau.
    const rs = HALL.ressaut, eb = HALL.entablature.base;
    const block = new THREE.BoxGeometry(rs.width, rs.top - eb, rs.depth + 0.3).translate(0, (rs.top + eb) / 2, rs.depth / 2 - 0.15);
    const cap = new THREE.BoxGeometry(rs.width + 0.12, 0.1, rs.depth + 0.36).translate(0, rs.top + 0.05, rs.depth / 2 - 0.12);
    const one = mergeGeometries([block, cap]);
    const blocks = mergeTransformed(one, Array.from({ length: 12 }, (_, i) => bayMatrix(i + 0.5)));
    [block, cap, one].forEach((g) => g.dispose());
    const rb = this.#own(new THREE.Mesh(blocks, stone));
    rb.name = 'ressauts';
    this.root.add(archi, fr, dent, rb);
    this.entablatureInfo = { base: eb, top: HALL.entablature.top, maxProjection: 0.84, dentils: count, ressauts: 12, triangles: (archi.geometry.index.count + friezeGeo.index.count) / 3 + count * 12 };
  }

  /** Mái vòm procedural: bán cầu coffer 5 hàng × 28 ô, 3 bậc lõm, gờ đồng tâm, oculus mở trời. */
  #buildDome() {
    const D = cofferedDome();
    const plaster = new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.86, metalness: 0, vertexColors: true, envMapIntensity: 0.55 });
    const smooth = new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.86, metalness: 0, envMapIntensity: 0.55 });
    const molding = new THREE.MeshStandardMaterial({ color: 0xede5d5, roughness: 0.7, metalness: 0, envMapIntensity: 0.6 });
    [plaster, smooth, molding].forEach((m) => { applyCove(m); this.ownedMaterials.add(m); });
    // Final Delta: mái vòm dùng CÙNG đá ngà với cổng vòm/cột/entablature (TX-06, tông trắng ngà trung tính) thay thạch cao
    // TX-07 ngả vàng ô liu -> đồng bộ màu toàn kiến trúc.
    assets.texture('TX-06').then((t0) => {
      for (const m of [plaster, smooth, molding]) {
        const t = t0.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2, 1 / 2); t.needsUpdate = true;
        this.ownedTextures.add(t); m.map = t; m.color.set(m === molding ? 0xf6f4ef : 0xf1efea); m.needsUpdate = true;
      }
    }).catch(() => {});
    const g = new THREE.Group(); g.name = 'dome';
    const add = (geo, mat, name) => { const m = this.#own(new THREE.Mesh(geo, mat)); m.name = name; g.add(m); return m; };
    add(D.coffers, plaster, 'dome-coffers');
    add(D.bands, smooth, 'dome-bands');
    add(D.rings, molding, 'dome-moldings');
    add(D.oculusRim, molding, 'oculus-rim');
    // Bầu trời phía trên oculus (không chiếu sáng; ánh sáng giếng trời là DirectionalLight lập trình).
    const sky = new THREE.Mesh(new THREE.CircleGeometry(HALL.dome.oculus + 0.4, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdfeaf0 }));
    this.ownedGeometries.add(sky.geometry); this.ownedMaterials.add(sky.material);
    sky.position.y = D.info.oculusY + 1.2; sky.name = 'oculus-sky';
    g.add(sky);
    // Nắp giếng trời (02/12 đợt 2): đóng -> che kín oculus (mặt dưới thạch cao, gờ đồng), tắt ánh sáng trời.
    const lidMat = new THREE.MeshStandardMaterial({ name: 'hall:oculus-lid', color: 0xd9d2c4, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
    applyCove(lidMat); this.ownedMaterials.add(lidMat);
    const lid = this.#own(new THREE.Mesh(new THREE.CircleGeometry(HALL.dome.oculus + 0.35, 64).rotateX(Math.PI / 2), lidMat));
    lid.position.y = D.info.oculusY + 0.35; lid.name = 'oculus-lid'; lid.visible = false;
    g.add(lid);
    this.oculus = { sky, lid };
    this.root.add(g);
    this.domeInfo = { kind: 'procedural', ...D.info, triangles: Math.round(D.info.triangles + D.bands.index.count / 3 + D.rings.index.count / 3 + D.oculusRim.index.count / 3) };
  }

  /**
   * Hoa văn kiến trúc (bổ sung Phase 1): huy chương hoa thị/ammonite trên frieze, hàng trứng-mũi tên, hoa thị lớn trên ressaut,
   * vòng lá acanthus chân vòm, gờ chỉ trên đỉnh vòm cổng, viền đồng mảnh. Gộp thành 3 mesh tĩnh: gờ chỉ (đá entablature),
   * chi tiết đá ngà (vertex AO) và chi tiết đồng -> +3 draw call cho toàn bộ hoa văn.
   */
  #buildOrnaments() {
    const R = HALL.wallInner, prof = entablatureProfile(), y0 = HALL.entablature.base;
    const q = this.tier === 'high' ? 1.3 : 0.75; // Low: lưới nhẹ hơn cho UHD 620
    const stoneB = new Batch(), brassB = new Batch();
    const nearRessaut = (a, half) => { const f = a / BAY - 0.5; return Math.abs(f - Math.round(f)) < half; };
    // 1) Huy chương frieze: tâm mỗi ô lặp (8 ô/phân khu). Trên tâm vòm cổng: ammonite; còn lại: hoa thị; bỏ ô trùng ressaut.
    const rFace = R - prof.friezeFace, yMed = y0 + 0.53, rosR = 0.114, ammR = 0.12;
    const ros = [], amm = [], boss = [];
    for (let j = 0; j < FRIEZE_TILES; j++) {
      if (j % 8 === 4) continue;
      const a = (j / FRIEZE_TILES) * TAU, m = ringFrame(a, rFace - 0.002, yMed);
      if (j % 8 === 0) amm.push(m.clone().multiply(new THREE.Matrix4().makeRotationZ(-0.35)));
      else { ros.push(m); boss.push(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, rosR * 0.1).scale(new THREE.Vector3(rosR * 0.26, rosR * 0.26, rosR * 0.3)))); }
    }
    // 2) Khối vuông trên đầu cột (ressaut): panel chìm viền bolection + chuỗi hạt chỉ, giữa là phù điêu ammonite
    //    (biểu tượng bảo tàng cổ sinh, kiểu tân cổ điển) — thay hoa thị lớn (02/12).
    const rs = HALL.ressaut, bigR = 0.235, yRs = (rs.top + y0) / 2;
    const panels = [], ammBig = [];
    for (let i = 0; i < 12; i++) {
      const m = mul(bayMatrix(i + 0.5), T(0, yRs, rs.depth + 0.002));
      panels.push(m);
      ammBig.push(m.clone().multiply(new THREE.Matrix4().makeRotationZ(-0.35 + (i % 2) * Math.PI)));
    }
    this.ressautOrnament = { kind: 'ammonite-relief + bolection panel + beads', count: panels.length };
    stoneB.add(rosetteGeometry(rosR, q), ros);
    stoneB.add(ressautPanelGeometry(Math.min(1.5, rs.width - 0.3), Math.min(0.6, rs.top - y0 - 0.14), q), panels);
    stoneB.add(ammoniteGeometry(bigR, q * 1.2), ammBig);
    stoneB.add(ammoniteGeometry(ammR, q), amm);
    // 3) Trứng-mũi tên trên ovolo (dưới răng cưa), bỏ đoạn nằm trong khối ressaut.
    const e = prof.egg, rEgg = R - e.d, nEgg = Math.round((TAU * rEgg) / e.pitch), eggs = [];
    for (let k = 0; k < nEgg; k++) { const a = (k / nEgg) * TAU; if (nearRessaut(a, 0.106)) continue; eggs.push(mul(ringFrame(a, rEgg, e.y), new THREE.Matrix4().makeRotationX(e.tilt))); }
    stoneB.add(eggDartGeometry((TAU * rEgg) / nEgg, q), eggs);
    // 4) Vòng lá acanthus quanh chân mái vòm: 2 lớp so le (lớp sau cao hơn, ló lên giữa các lá trước), 4 lá/ô coffer.
    const D = HALL.dome, nLeaf = D.columns * 4, leaves = [], leavesBack = [];
    for (let k = 0; k < nLeaf; k++) {
      const a = ((k + 0.5) / nLeaf) * TAU;
      leaves.push(ringFrame(a, D.radius - 0.05, D.base + 0.03));
      leavesBack.push(mul(ringFrame(a + Math.PI / nLeaf, D.radius - 0.012, D.base + 0.03), new THREE.Matrix4().makeScale(0.78, 1.22, 0.7)));
    }
    const leafW = (TAU * D.radius) / nLeaf * 1.02;
    // Vòng lá là mesh RIÊNG: khi có texture dải nối mái vòm (dome-frieze) thì ẩn vòng lá, hiện dải texture.
    const leafB = new Batch();
    leafB.add(acanthusLeafGeometry(leafW, 1.1, q), leaves);
    leafB.add(acanthusLeafGeometry(leafW, 1.1, q), leavesBack);
    // 4b) 02/12 đợt 2: BỎ toàn bộ hoa văn trong ô coffer (patera + núm đồng) theo yêu cầu — ô coffer chỉ còn các bậc lõm.
    this.domeRosettes = 0; this.domePaterae = 0;
    // 5) Viền đồng mảnh (tiết chế): chân frieze, hạt chỉ trên đỉnh vòm cổng, trên vòng lá chân vòm; núm hoa thị.
    const yLeafTop = D.base + 1.42;
    brassB.add(thinRing(R - prof.friezeFace - 0.012, y0 + 0.39 + 0.013, 0.013), [new THREE.Matrix4()]);
    brassB.add(thinRing(R - 0.06, HALL.archH + 0.06, 0.012, 384, this.#gateGap()), [new THREE.Matrix4()]);
    brassB.add(thinRing(Math.sqrt(D.radius ** 2 - (yLeafTop - D.base) ** 2) - 0.012, yLeafTop, 0.016), [new THREE.Matrix4()]);
    brassB.add(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), boss);

    const ivory = applyCove(new THREE.MeshStandardMaterial({ name: 'hall:ornament-ivory', color: 0xe8e1d4, roughness: 0.6, metalness: 0, vertexColors: true, envMapIntensity: 0.6 }));
    const brass = new THREE.MeshStandardMaterial({ name: 'hall:ornament-brass', color: 0xd7b469, metalness: 1, roughness: 0.32, envMapIntensity: 1.1 });
    this.ownedMaterials.add(ivory); this.ownedMaterials.add(brass);
    const orn = this.#own(new THREE.Mesh(stoneB.build(), ivory)); orn.name = 'ornament-ivory'; orn.receiveShadow = true;
    const br = this.#own(new THREE.Mesh(brassB.build(), brass)); br.name = 'ornament-brass';
    // Gờ chỉ liên tục trên đỉnh vòm cổng (cùng vật liệu đá entablature).
    const sc = this.#own(new THREE.Mesh(latheRing(stringCourseProfile(), 360, HALL.wallInner, this.#gateGap()), applyCove(scaledMaterial('column-stone', 1, 1))));
    sc.name = 'string-course'; sc.receiveShadow = true;
    const leafMesh = this.#own(new THREE.Mesh(leafB.build(), ivory)); leafMesh.name = 'dome-base-acanthus'; leafMesh.receiveShadow = true;
    this.root.add(orn, br, sc, leafMesh);
    this.#buildDomeFrieze(leafMesh, yLeafTop);
    const tri = (m) => m.geometry.attributes.position.count / 3 + (m.geometry.index ? 0 : 0);
    this.ornamentInfo = {
      drawCalls: 4, rosettes: ros.length, ressautPanels: panels.length, ammonites: amm.length, eggs: eggs.length, leaves: leaves.length + leavesBack.length,
      brassRings: 3, triangles: Math.round(tri(orn) + tri(br) + sc.geometry.index.count / 3),
      cove: 'shader (3 dải đèn vòng lập trình, không thêm nguồn sáng)', domeRosettes: this.domeRosettes, domePaterae: this.domePaterae, domeFrieze: this.domeFriezeInfo, ressaut: this.ressautOrnament,
    };
  }

  /**
   * Dải nối mái vòm – kiến trúc bên dưới (02/12 đợt 2): dải texture `dome-frieze` (manifest TX-19) bám mặt cầu từ chân vòm
   * lên viền đồng. Chỉ dựng khi texture có thật (manifest không đánh dấu available:false và ảnh nạp được); nếu chưa có,
   * giữ vòng lá acanthus procedural hiện tại. Lặp ngang theo tỉ lệ ảnh để hoa văn không bị kéo giãn.
   */
  #buildDomeFrieze(leafMesh, yTop) {
    const D = HALL.dome, id = 'TX-19';
    this.domeFriezeInfo = { id, state: 'pending' };
    let entry = null;
    assets.ready.then(() => {
      entry = assets.byId.get(id);
      if (!entry || entry.available === false) { this.domeFriezeInfo = { id, state: 'missing', fallback: 'acanthus procedural' }; return null; }
      return assets.texture(id);
    }).then((t0) => {
      if (!t0) return;
      if (this.disposed) return;
      const a0 = Math.asin(0.02 / D.radius), a1 = Math.asin((yTop - D.base - 0.02) / D.radius), r = D.radius - 0.015, seg = 12;
      const pts = [];
      for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * (i / seg); pts.push(new THREE.Vector2(r * Math.cos(a), D.base + r * Math.sin(a))); }
      const geo = new THREE.LatheGeometry(pts, 512);
      const img = t0.image, aspect = img?.width && img?.height ? img.width / img.height : 4;
      // Ảnh 2172×724 không liền mép tuyệt đối (lệch mép trái/phải ~4× lệch giữa hai cột liền kề) -> lặp GƯƠNG theo chiều ngang
      // với số lần CHẴN: mọi mối nối là ảnh soi chính nó (hoạ tiết palmette đối xứng nên không đổi nghĩa), không lật dọc.
      const bandH = (a1 - a0) * r, repeat = Math.max(2, 2 * Math.round((TAU * r) / (bandH * aspect) / 2));
      const t = t0.clone(); t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(repeat, 1); t.needsUpdate = true;
      this.ownedTextures.add(t);
      const mat = applyCove(new THREE.MeshStandardMaterial({ name: 'hall:dome-frieze', map: t, color: 0xffffff, roughness: 0.72, metalness: 0, envMapIntensity: 0.6, side: THREE.DoubleSide }));
      this.ownedMaterials.add(mat);
      const band = this.#own(new THREE.Mesh(geo, mat)); band.name = 'dome-frieze'; band.receiveShadow = true;
      this.root.add(band);
      leafMesh.visible = false;
      this.domeFriezeInfo = { id, state: 'applied', path: entry.path, size: [img?.width, img?.height], repeat, wrap: 'mirrored-even', bandHeight: +bandH.toFixed(2), bandFrom: +(D.base + 0.02).toFixed(2), bandTo: +(yTop - 0.02).toFixed(2), replaced: 'vòng lá acanthus chân vòm', maps: ['basecolor'] };
    }).catch((e) => { this.domeFriezeInfo = { id, state: 'failed', error: e.message, fallback: 'acanthus procedural' }; });
  }

  #buildMurals() {
    const { w, h, y, border: b } = HALL.mural;
    const frameParts = [];
    // Khung + tranh uốn theo mặt tường tròn (không hở mép như tấm phẳng đặt trên tường cong).
    const frameBox = (x0, x1, y0, y1) => flatBox(x0, x1, y0, y1, 0, 0.09, 0.2);
    const oneFrame = bend(mergeGeometries([frameBox(-w / 2 - b, w / 2 + b, y + h / 2, y + h / 2 + b), frameBox(-w / 2 - b, w / 2 + b, y - h / 2 - b, y - h / 2), frameBox(-w / 2 - b, -w / 2, y - h / 2, y + h / 2), frameBox(w / 2, w / 2 + b, y - h / 2, y + h / 2)]));
    const plaqueZ = (HALL.archDepth - HALL.archEmbed) / 2;
    const plaqueFrame = new THREE.BoxGeometry(HALL.plaque.w + 0.1, HALL.plaque.h + 0.1, 0.05).translate(0, HALL.plaque.y, plaqueZ - 0.03);
    for (let i = 1; i < 12; i++) { frameParts.push(oneFrame.clone().applyMatrix4(bayMatrix(i))); frameParts.push(plaqueFrame.clone().applyMatrix4(bayMatrix(i))); } // phân khu 0: cổng chính phóng to chiếm chỗ tranh
    const frames = this.#own(new THREE.Mesh(mergeGeometries(frameParts), material('bronze')));
    frames.name = 'mural-frames';
    this.root.add(frames);
    oneFrame.dispose(); plaqueFrame.dispose();
    const muralGeo = bend(flatStrip(-w / 2, w / 2, y - h / 2, y + h / 2, 0.06, 0.15)); this.ownedGeometries.add(muralGeo);
    const plaqueGeo = new THREE.PlaneGeometry(HALL.plaque.w, HALL.plaque.h); this.ownedGeometries.add(plaqueGeo);
    const rooms = this.getRoomInfo();
    for (let i = 1; i <= 11; i++) {
      const id = String(i).padStart(2, '0');
      const m = new THREE.MeshStandardMaterial({ color: 0x8d8478, roughness: 0.82, envMapIntensity: 0.3 });
      this.ownedMaterials.add(m);
      const mesh = new THREE.Mesh(muralGeo, m);
      mesh.applyMatrix4(bayMatrix(i));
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

  /** Hở góc (rad) của gờ chỉ ngang tại cổng chính phóng to (nửa bề rộng arch + 5 cm). */
  #gateGap() { return (HALL.archWidth * HALL.gate.scale / 2 + 0.05) / HALL.wallInner; }

  /** Ma trận phân khu 0 phóng đều ×gate.scale quanh chân cổng; giữ arch.glb lồng vào tường đúng archEmbed. */
  #gateMatrix() { const k = HALL.gate.scale; return mul(bayMatrix(0), T(0, 0, HALL.archEmbed * (k - 1)), S(k)); }

  #buildMainBay(muralGeo, plaqueGeo) {
    // Mọi chi tiết trong lòng cổng chính dựng ở tỉ lệ cổng phòng rồi phóng ĐỀU cùng arch.glb (không méo, không hở).
    const M = this.#gateMatrix();
    // Bảng thương hiệu thay vị trí tranh phía trên cổng chính (nền trắng, Deep Navy/Coral theo bộ nhận diện V1.3).
    const tex = canvasTexture(1530, 510, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); });
    this.ownedTextures.add(tex);
    const mm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.08 });
    this.ownedMaterials.add(mm);
    // Cổng phóng to chiếm chỗ tranh phía trên -> bảng thương hiệu chuyển vào ô bán nguyệt (trên biển cổng), khung đồng.
    const bw = 1.95, bh = bw / 3, by = HALL.spring + 0.18;
    const panelGeo = new THREE.PlaneGeometry(bw, bh); this.ownedGeometries.add(panelGeo);
    const panel = new THREE.Mesh(panelGeo, mm);
    panel.applyMatrix4(mul(M.clone(), T(0, by, 0.16)));
    panel.name = 'brand-panel';
    const bf = this.#own(new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, bh + 0.08, 0.03), material('bronze')));
    bf.applyMatrix4(mul(M.clone(), T(0, by, 0.14))); bf.name = 'brand-panel-frame'; this.root.add(bf);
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
    // Final Delta: mép dưới ô bán nguyệt đi theo ĐỈNH VÒM của cửa (bán kính = nửa bề rộng cửa) — không còn ô mở vuông
    // phía trên cửa; cửa nằm gọn trong lòng cổng vòm, có gờ archivolt đá ngà ôm đỉnh cửa.
    const ydc = doorTop - oh; // tâm cung đỉnh cửa
    const lun = new THREE.Shape();
    lun.moveTo(-oh, ydc); lun.lineTo(-oh, spring); lun.absarc(0, spring, oh, Math.PI, 0, true); lun.lineTo(oh, ydc);
    lun.absarc(0, ydc, oh, 0, Math.PI, false);
    const lunGeo = new THREE.ShapeGeometry(lun, 32);
    const lunette = this.#own(new THREE.Mesh(lunGeo, scaledMaterial('column-stone', 1, 1)));
    lunette.applyMatrix4(mul(M.clone(), T(0, 0, 0.12)));
    const arcMold = new THREE.TorusGeometry(oh + 0.02, 0.055, 10, 64, Math.PI).translate(0, ydc, 0);
    const jambs = [-1, 1].map((sx) => new THREE.CylinderGeometry(0.055, 0.055, ydc, 10).translate(sx * (oh + 0.02), ydc / 2, 0));
    const moldGeo = mergeGeometries([arcMold, ...jambs]); [arcMold, ...jambs].forEach((g) => g.dispose());
    const mold = this.#own(new THREE.Mesh(moldGeo, scaledMaterial('column-stone', 1, 1)));
    mold.applyMatrix4(mul(M.clone(), T(0, 0, 0.17)));
    mold.name = 'main-gate-archivolt';
    this.root.add(lunette, mold);
  }

  /** Đo cổng chính (arch.glb, hệ phân khu, tỉ lệ cổng phòng) — so trước/sau khi phóng. */
  #measureGate(scene, N, s) {
    const b = preciseBox(scene).applyMatrix4(N);
    this.gateRaw = { halfW: Math.max(-b.min.x, b.max.x), top: b.max.y, front: b.max.z, back: b.min.z, scale: s };
  }

  #gateReport() {
    const k = HALL.gate.scale, g = this.gateRaw, r2 = (v) => +v.toFixed(2);
    if (!g) return { scale: k, status: 'chưa nạp arch.glb' };
    const xc = HALL.columnRadius * Math.sin(BAY / 2), base = this.columnInfo?.baseHalf ?? 0.65, cap = this.columnInfo?.capitalHalf ?? 0.75;
    const at = (f) => ({ archW: r2(2 * g.halfW * f), archH: r2(g.top * f), openW: r2(2 * HALL.openHalf * f), openTop: r2(HALL.openTop * f), spring: r2(HALL.spring * f), doorW: r2(2 * HALL.openHalf * f), doorH: r2(this.#doorHeight() * f),
      clearArchitrave: r2(HALL.entablature.base - g.top * f), clearColumnBase: r2(xc - base - g.halfW * f), clearCapital: r2(xc - cap - g.halfW * f) });
    // Hệ số lớn nhất vẫn dưới architrave (≥ 5 cm) và không chạm chân cột:
    const maxArch = (HALL.entablature.base - 0.05) / g.top, maxCol = (xc - base - 0.02) / g.halfW;
    return { scale: k, requested: 1.5, roomGate: at(1), mainGate: at(k), ratio: { w: k, h: k }, requested150: at(1.5),
      maxByArchitrave: r2(maxArch), maxByColumns: r2(maxCol), limitedBy: maxArch < maxCol ? 'architrave 9.25 m' : 'chân cột' };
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
    // Rào chắn: trụ đồng thau tiện (đế tròn, chóp cầu) + dây nhung đỏ đô võng giữa các trụ. Không phát sáng.
    const { rx: Rx, rz: Rz, h, posts } = HALL.rail;
    const postGeo = stanchionGeometry(h);
    this.ownedGeometries.add(postGeo);
    // Đồng thau ĐÁNH BÓNG thật (PBR kim loại, không emissive): F0 vàng đồng, nhám thấp, phản chiếu env map rõ.
    const brass = new THREE.MeshPhysicalMaterial({ name: 'hall:polished-brass', color: 0xffd36a, metalness: 1, roughness: 0.09, envMapIntensity: 2.1, clearcoat: 0.85, clearcoatRoughness: 0.05 });
    this.ownedMaterials.add(brass);
    const pm = new THREE.InstancedMesh(postGeo, brass, posts);
    for (let k = 0; k < posts; k++) { const t = k / posts * TAU; pm.setMatrixAt(k, T(Rx * Math.cos(t), 0, Rz * Math.sin(t))); }
    pm.computeBoundingSphere(); pm.name = 'stanchions'; g.add(pm);
    // Nhung đỏ tươi (02/12: tươi hơn nhưng vẫn sang, không emissive): sheen (ánh lông nhung ở mép) + vân TX-13; võng catenary tự nhiên giữa các trụ.
    // 02/12 (sách & UI): TX-13 là ảnh XÁM tối (trung bình 46/255 ≈ 0.03 tuyến tính) -> dùng làm map nhân màu khiến dây thành
    // đỏ đô gần đen. Nay: màu đỏ tươi đặt trực tiếp, TX-13 chỉ làm bump (vân sợi nhung); nhám cao + sheen -> không bóng nhựa.
    const velvet = new THREE.MeshPhysicalMaterial({ name: 'hall:velvet', color: 0xd01530, roughness: 0.88, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0xff6a78), sheenRoughness: 0.5, envMapIntensity: 0.35 });
    this.ownedMaterials.add(velvet);
    assets.texture('TX-13', { color: false }).then((t0) => { const t = t0.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 1); t.needsUpdate = true; this.ownedTextures.add(t); velvet.bumpMap = t; velvet.bumpScale = 0.6; velvet.needsUpdate = true; }).catch(() => {});
    this.velvetInfo = { color: '#d01530', map: null, bump: 'TX-13', roughness: 0.88, sheen: '#ff6a78', emissive: false };
    const rope = this.#own(new THREE.Mesh(ropeGeometry(Rx, Rz, posts, h - 0.075, 0.17, 0.028), velvet));
    rope.name = 'velvet-rope'; g.add(rope);
    // Bóng tiếp xúc giả dưới bộ xương (decal trên mặt bệ) — thay bóng động ở Low.
    const cst = contactShadowTexture(); this.ownedTextures.add(cst);
    const cs = this.#own(new THREE.Mesh(new THREE.PlaneGeometry(2 * rx * 0.95, 2 * rz * 0.95).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: cst, transparent: true, depthWrite: false, opacity: 0.9 })));
    this.ownedMaterials.add(cs.material);
    cs.position.y = top + 0.004; cs.name = 'contact-shadow'; cs.renderOrder = 1; g.add(cs);
    // Bảng tên trên mép trước bệ (hướng cửa chính).
    const tex = canvasTexture(1024, 256, (c, w, hh) => {
      c.fillStyle = '#211c16'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#b89356'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, hh - 20);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#efdcb0'; c.font = '700 74px "Noto Serif", Georgia, serif'; c.fillText('BRACHIOSAURUS', w / 2, 74);
      c.fillStyle = '#d8c59c'; fitText(c, 'Bộ xương trưng bày · Kỷ Jura muộn · Bắc Mỹ', w - 80, 38, '500', 'system-ui, Segoe UI, sans-serif'); c.fillText('Bộ xương trưng bày · Kỷ Jura muộn · Bắc Mỹ', w / 2, 150);
      const note = `Kích thước thật: dài ${String(realScale['brachiosaurus-skeleton'].realSize).replace('.', ',')} m · tư thế cổ dựng`;
      c.fillStyle = '#a99c80'; fitText(c, note, w - 80, 26, '400', 'system-ui, Segoe UI, sans-serif');
      c.fillText(note, w / 2, 205);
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

  /** Lớp ánh sáng kiến trúc: vá dải hắt (cove) vào mọi vật liệu kiến trúc đã nạp (tường, tranh, khung, cột, cổng vòm, cửa).
   *  Bỏ qua bộ xương (đã có đèn nhấn riêng), vật liệu trong suốt, kim loại thuần và vật liệu không chiếu sáng. */
  #coveAll() {
    const skel = this.root.getObjectByName('brachiosaurus-skeleton');
    let n = 0;
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      for (let p = o; p; p = p.parent) if (p === skel) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m?.isMeshStandardMaterial || m.transparent || m.metalness >= 0.9 || m.userData.cove) continue;
        applyCove(m); n++;
      }
    });
    this.coveMaterials = n;
  }

  #trackFixtureMatrix(i) {
    const b = i * BAY; // tâm phân khu (khối ressaut trên cột chiếm các góc (i+0.5)·30°)
    const p = new THREE.Vector3(Math.sin(b) * HALL.track.radius, HALL.track.y, Math.cos(b) * HALL.track.radius);
    return mul(T(p.x, p.y, p.z), RY(b + Math.PI / 2), S(1.6));
  }

  #buildTrack() {
    const ring = new THREE.TorusGeometry(HALL.track.radius, 0.03, 6, 240).rotateX(Math.PI / 2);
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
    const pier = new THREE.BoxGeometry(0.7, HALL.spring, 0.8).translate(0, HALL.spring / 2, 0.4);
    const head = new THREE.BoxGeometry(HALL.archWidth, HALL.archH - HALL.spring, 0.8).translate(0, (HALL.archH + HALL.spring) / 2, 0.4);
    const frameGeo = mergeGeometries([pier.clone().translate(-HALL.openHalf - 0.35, 0, 0), pier.clone().translate(HALL.openHalf + 0.35, 0, 0), head]);
    const arches = new THREE.InstancedMesh(frameGeo, material('column-stone'), 12);
    this.ownedGeometries.add(frameGeo);
    for (let i = 0; i < 12; i++) arches.setMatrixAt(i, bayMatrix(i));
    arches.computeBoundingSphere();
    add('AR-02', arches, null);
    const col = new THREE.CylinderGeometry(0.43, 0.6, HALL.columnHeight, 20).translate(0, HALL.columnHeight / 2, 0);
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

  #loadArches() {
    return this.#withPlaceholder('AR-02', async () => {
      const g = await assets.gltf('AR-02', { tier: this.tier });
      const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const s = HALL.archH / size.y;
      const N = mul(T(0, 0, HALL.archDepth / 2 - HALL.archEmbed), S(s), T(-c.x, -box.min.y, -c.z));
      const inst = placeGLB(g.scene, N, Array.from({ length: 12 }, (_, i) => (i ? bayMatrix(i) : this.#gateMatrix())), { castShadow: this.tier === 'high' });
      inst.name = 'arches'; this.root.add(inst);
      this.#measureGate(g.scene, N, s);
      this.archInfo = { scale: +s.toFixed(3), size: size.toArray().map((v) => +(v * s).toFixed(2)), opening: { width: +(2 * HALL.openHalf).toFixed(2), spring: +HALL.spring.toFixed(2), top: +HALL.openTop.toFixed(2) }, triangles: g.userData.triangles, url: g.userData.url };
    });
  }

  #loadColumns() {
    return this.#withPlaceholder('AR-01', async () => {
      const mats = Array.from({ length: 12 }, (_, i) => { const b = (i + 0.5) * BAY; return mul(T(Math.sin(b) * HALL.columnRadius, 0, Math.cos(b) * HALL.columnRadius), RY(b)); });
      try {
        // Cột MODULAR dùng chung (chân + thân kéo theo chiều cao + đầu cột), 1 GLB dẫn xuất cho cả 12 cột.
        const f = columnFactory(this.tier);
        f.scale = HALL.columnScale;
        await f.load();
        const grp = f.create(HALL.columnHeight, mats, { castShadow: this.tier === 'high', name: 'columns' });
        this.root.add(grp);
        this.columnInfo = { kind: 'modular', ...grp.userData.column, source: f.source, joints: f.dims.joints, baseHalf: +(f.dims.baseHalf * f.scale).toFixed(3), capitalHalf: +(f.dims.capitalHalf * f.scale).toFixed(3) };
      } catch (e) {
        // Fallback: column.glb cũ (scale đồng nhất theo chiều cao) — chỉ khi bộ modular hỏng/thiếu.
        console.warn('[RotundaHall] Cột modular lỗi, dùng column.glb:', e.message);
        const g = await assets.gltf('AR-01', { tier: this.tier });
        const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
        const s = HALL.columnHeight / size.y;
        const inst = placeGLB(g.scene, mul(S(s), T(-c.x, -box.min.y, -c.z)), mats, { castShadow: this.tier === 'high' });
        inst.name = 'columns'; this.root.add(inst);
        this.columnInfo = { kind: 'legacy column.glb', error: e.message, scale: +s.toFixed(3), triangles: g.userData.triangles };
      }
    });
  }

  #loadDoor() {
    return this.#withPlaceholder('AR-03', async () => {
      const g = await assets.gltf('AR-03', { tier: this.tier });
      const door = g.scene.clone();
      const box = preciseBox(g.scene), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const s = (2 * HALL.openHalf) / size.x;
      door.applyMatrix4(mul(this.#gateMatrix(), T(0, 0, 0.25), S(s), T(-c.x, -box.min.y, -c.z)));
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
      this.doorInfo = { scale: +(s * HALL.gate.scale).toFixed(3), gateScale: HALL.gate.scale, size: size.toArray().map((v) => +(v * s * HALL.gate.scale).toFixed(2)), sizeRoomScale: size.toArray().map((v) => +(v * s).toFixed(2)), triangles: g.userData.triangles };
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
      for (let i = 0; i < 12; i++) for (const side of [-1, 1]) mats.push(mul(bayMatrix(i), bendMatrix(side * (i ? HALL.sconceTangent : this.gateSconceX ?? HALL.sconceTangent), HALL.sconceY, 0)));
      const glassMat = new Map();
      const materialFor = (o) => {
        if (!/Cylinder\.010/.test(o.name)) return o.material;
        // Kính chụp đèn: phát sáng trang trí (không chiếu sáng cảnh).
        if (!glassMat.has(o.material)) { const m = o.material.clone(); m.emissive.set(0xffc98a); m.emissiveIntensity = lightSwitch.state.spots ? 0.9 : 0; glassMat.set(o.material, m); this.ownedMaterials.add(m); (this.sconceGlass ||= []).push(m); }
        return glassMat.get(o.material);
      };
      const inst = instanceGLB(g.scene, N, mats, { materialFor });
      inst.name = 'sconces'; this.root.add(inst);
      // Tâm chụp đèn (Cylinder.010) -> 24 nguồn sáng điểm trong shader kiến trúc (HallOrnament.setSconces).
      let glass = null; g.scene.traverse((o) => { if (!glass && o.isMesh && /Cylinder\.010/.test(o.name)) glass = o; });
      const c0 = glass ? preciseBox(glass).getCenter(new THREE.Vector3()) : box.getCenter(new THREE.Vector3());
      const lampPos = mats.map((M) => c0.clone().applyMatrix4(N).applyMatrix4(M));
      setSconces(lampPos);
      this.sconceInfo = { scale: +s.toFixed(3), count: mats.length, triangles: g.userData.triangles, lights: lampPos.length, lightKind: 'nguồn điểm trong shader kiến trúc' };
      this.#applySwitch();
    })();
  }

  /**
   * Đèn sàn quanh bệ hoá thạch (02/12 đợt 2; thay đèn hắt cũ trên bệ + 12 đèn chân cột): N cụm floor-uplight.glb trên mặt bệ,
   * mỗi cụm quay để đầu đèn HƯỚNG TÂM bệ; nguồn sáng + chùm nhìn thấy đi đúng trục mặt kính (ngóc 19.3°) của cụm đèn.
   */
  #loadFloorLights() {
    return (async () => {
      const F = LIGHT_PRESETS.hall.floor;
      const g = await assets.gltf('AR-06', { tier: this.tier });
      const box = preciseBox(g.scene);
      if (Math.abs(box.min.y - FLOOR_LIGHT.bounds[0]) > 0.02 || Math.abs(box.max.y - FLOOR_LIGHT.bounds[1]) > 0.02) console.warn('[RotundaHall] floor-uplight.glb khác số đo, kiểm tra lại hướng đầu đèn', box);
      const s = F.height / FLOOR_LIGHT.units;
      const N = mul(S(s), T(-FLOOR_LIGHT.foot.x, -FLOOR_LIGHT.foot.y, -FLOOR_LIGHT.foot.z));
      const mats = [], fixtures = [];
      for (let i = 0; i < F.count; i++) {
        const phi = ((i + 0.5) / F.count) * TAU; // lệch nửa ô: không chắn trục cổng chính
        const P = new THREE.Vector3(Math.sin(phi) * F.radius, HALL.plinth.top, Math.cos(phi) * F.radius);
        const M = mul(T(P.x, P.y, P.z), RY(phi + Math.PI)); // +z cục bộ (hướng đầu đèn) -> hướng về tâm
        mats.push(M);
        const lens = FLOOR_LIGHT.lens.clone().sub(FLOOR_LIGHT.foot).multiplyScalar(s).applyMatrix4(M);
        const dir = FLOOR_LIGHT.normal.clone().transformDirection(M);
        fixtures.push({ pos: lens.addScaledVector(dir, 0.01), dir });
      }
      this.floorLensMats = [];
      const inst = instanceGLB(g.scene, N, mats, { materialFor: (o) => {
        const m = o.material.clone(); m.emissiveIntensity = 2.2; this.ownedMaterials.add(m); this.floorLensMats.push(m); return m;
      } });
      inst.name = 'floor-lights'; this.root.add(inst);
      this.lighting.setFloorLights(fixtures);
      this.#applySwitch();
      this.floorLightInfo = { fixtures: mats.length, radius: F.radius, onPlinth: true, aim: 'tâm bệ', scale: +s.toFixed(3), triangles: g.userData.triangles, ...this.lighting.floorInfo };
    })();
  }

  #loadTrackSpots() {
    return (async () => {
      const g = await assets.gltf('AR-08', { tier: this.tier });
      const box = preciseBox(g.scene);
      const N = T(0, -box.max.y, 0); // đế đèn chạm ray
      this.trackLensMats = [];
      const lens = new Map();
      const inst = instanceGLB(g.scene, N, Array.from({ length: 12 }, (_, i) => this.#trackFixtureMatrix(i)), { materialFor: (o) => {
        if (!o.material?.emissiveMap) return o.material;
        if (!lens.has(o.material)) { const m = o.material.clone(); this.ownedMaterials.add(m); this.trackLensMats.push(m); lens.set(o.material, m); }
        return lens.get(o.material);
      } });
      inst.name = 'track-spots'; this.root.add(inst);
      this.#applySwitch();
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
      // Giai đoạn 4 (04/12/2026, Nghia chốt): kích thước THẬT — dài đúng realScale (22 m) theo trục dài sau PCA, giữ tư thế
      // cổ dựng của GLB (không chặn chiều cao). Một hệ số duy nhất, đồng nhất 3 trục; thay cho Phase 1A × enlarge 1.8 × final.
      const realLen = realScale['brachiosaurus-skeleton'].realSize;
      const s = realLen / size.x;
      const sBase = s;
      wrap.scale.setScalar(s);
      wrap.updateMatrixWorld(true);
      box = preciseBox(wrap); const c = box.getCenter(new THREE.Vector3());
      wrap.position.set(-c.x, HALL.plinth.top - box.min.y, -c.z);
      wrap.updateMatrixWorld(true);
      // Căn theo 4 CHÂN (không theo hộp bao): lấy các đỉnh sát đáy (≤ 0,35 m trên mặt bệ), tâm hộp XZ của chúng -> tâm bệ.
      const feet = this.#footprint(wrap, HALL.plinth.top + 0.35);
      if (feet) { wrap.position.x -= feet.cx; wrap.position.z -= feet.cz; wrap.updateMatrixWorld(true); }
      // Lưới an toàn: không phóng thêm (L.final = 1); chỉ thu nhỏ nếu một đỉnh nào đó xuyên mái vòm/hàng cột (khoảng hở
      // ≥ L.clearance m). Đo 04/12: 22 m vừa, không cần thu.
      const sizeBefore = preciseBox(wrap).getSize(new THREE.Vector3());
      const fit = this.#fitScale(wrap, L.final, L.clearance);
      if (fit.applied !== 1) {
        wrap.scale.multiplyScalar(fit.applied);
        wrap.position.x *= fit.applied; wrap.position.z *= fit.applied;
        wrap.position.y = HALL.plinth.top + (wrap.position.y - HALL.plinth.top) * fit.applied;
        wrap.updateMatrixWorld(true);
        const f2 = this.#footprint(wrap, HALL.plinth.top + 0.35);
        if (f2) { wrap.position.x -= f2.cx; wrap.position.z -= f2.cz; wrap.updateMatrixWorld(true); }
      }
      wrap.traverse((o) => { if (o.isMesh) { o.castShadow = this.tier === 'high'; } });
      wrap.name = 'brachiosaurus-skeleton';
      this.root.add(wrap);
      box = preciseBox(wrap); size = box.getSize(new THREE.Vector3());
      const fp = this.#footprint(wrap, HALL.plinth.top + 0.35, true);
      this.skeletonInfo = { feet: fp, scale: +(s * fit.applied).toFixed(3), baseScale: +sBase.toFixed(3), realLength: realLen, enlarge: 1, final: { requested: L.final, applied: +fit.applied.toFixed(3), maxFit: +fit.max.toFixed(3), limitedBy: fit.limitedBy, extentsBefore: this.skeletonExtents, sizeBefore: sizeBefore.toArray().map((v) => +v.toFixed(2)), clearance: L.clearance }, top: +box.max.y.toFixed(2), rotationY: +angle.toFixed(3), size: size.toArray().map((v) => +v.toFixed(2)), triangles: g.userData.triangles, url: g.userData.url };
      this.#skeletonProxies(wrap, box);
    });
  }

  /** Hệ số phóng lớn nhất (≤ want) quanh tâm mặt bệ mà mọi đỉnh còn cách mặt trong mái vòm và vòng cột ≥ gap mét. */
  #fitScale(obj, want, gap) {
    const pts = [], v = new THREE.Vector3(), y0 = HALL.plinth.top;
    obj.updateMatrixWorld(true);
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 20000));
      for (let k = 0; k < p.count; k += step) pts.push(v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).clone());
    });
    const Rd = HALL.dome.radius - HALL.dome.depths[2] - gap, rCol = HALL.columnRadius - 1.0 - gap; // trừ độ sâu coffer, nửa đầu cột
    const ok = (f) => {
      for (const q of pts) {
        const x = q.x * f, z = q.z * f, y = y0 + (q.y - y0) * f, r = Math.hypot(x, z);
        if (y > HALL.domeBase) { if (Math.hypot(r, y - HALL.domeBase) > Rd) return `dome@r${r.toFixed(1)},y${y.toFixed(1)}`; }
        else if (y > HALL.entablature.base - 0.3 ? r > rCol - 0.84 : r > rCol) return `columns@r${r.toFixed(1)},y${y.toFixed(1)}`;
      }
      return null;
    };
    const ext = { rLow: 0, rEnt: 0, dDome: 0, yTop: 0 };
    for (const q of pts) { const r = Math.hypot(q.x, q.z); if (q.y > HALL.domeBase) ext.dDome = Math.max(ext.dDome, Math.hypot(r, q.y - HALL.domeBase)); else if (q.y > HALL.entablature.base - 0.3) ext.rEnt = Math.max(ext.rEnt, r); else ext.rLow = Math.max(ext.rLow, r); ext.yTop = Math.max(ext.yTop, q.y); }
    this.skeletonExtents = Object.fromEntries(Object.entries(ext).map(([k, x]) => [k, +x.toFixed(2)]));
    if (!ok(want)) return { applied: want, max: want, limitedBy: null };
    let lo = 1, hi = want, by = ok(want);
    if (ok(1)) return { applied: 1, max: 1, limitedBy: ok(1) };
    for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
    return { applied: lo, max: lo, limitedBy: ok(Math.min(want, lo + 0.01)) || by };
  }

  /** Dấu chân bộ xương: hộp XZ của các đỉnh thấp hơn yCut; full=true đo thêm bán kính chân xa nhất và phần nhô thấp nhất ngoài rào. */
  #footprint(obj, yCut, full = false) {
    const v = new THREE.Vector3(); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, n = 0, rMax = 0, lowOut = Infinity;
    const rail = HALL.rail.rx;
    obj.updateMatrixWorld(true);
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 40000));
      for (let k = 0; k < p.count; k += step) {
        v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
        const r = Math.hypot(v.x, v.z);
        if (r > rail - 0.2) lowOut = Math.min(lowOut, v.y);
        if (v.y > yCut) continue;
        n++; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); rMax = Math.max(rMax, r);
      }
    });
    if (!n) return null;
    const out = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, samples: n };
    if (full) Object.assign(out, { size: [+(x1 - x0).toFixed(2), +(z1 - z0).toFixed(2)], center: [+out.cx.toFixed(3), +out.cz.toFixed(3)], footRadius: +rMax.toFixed(2), lowestOutsideRail: Number.isFinite(lowOut) ? +lowOut.toFixed(2) : null });
    return out;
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

  setLightingMode(mode) { this.lighting.setMode(mode); this.#applySwitch(); }

  /** Trạng thái bề mặt phát sáng của các bộ đèn sảnh (kiểm tra đồng bộ nguồn sáng ↔ bóng đèn, V2.0 mục 21). */
  lensState() {
    const v = (a) => (a?.length ? +a[0].emissiveIntensity.toFixed(2) : null);
    return { track: v(this.trackLensMats), floor: v(this.floorLensMats), sconce: v(this.sconceGlass), sconceLights: this.sconceInfo?.lights ?? 0, sconceLightOn: COVE.uSconceCol.value.r > 0, beams: !!this.lighting.beams?.visible };
  }

  /** Công tắc đèn chiếu / giếng trời (src/lighting/LightSwitch.js) áp lên sảnh: nguồn sáng, chùm, dải cove, kính đèn sàn, nắp oculus. */
  #applySwitch(sw = lightSwitch.state) {
    this.lighting.setSwitch(sw);
    setCove(4300, sw.spots ? [2.4, 1.25, 1.7] : [0, 0, 0]);
    for (const m of this.floorLensMats || []) m.emissiveIntensity = sw.spots ? 2.2 : 0;
    for (const m of this.sconceGlass || []) m.emissiveIntensity = sw.spots ? 0.9 : 0; // đèn tường cũng tắt
    setSconces(null, sw.spots ? SCONCE_LIGHT : SCONCE_OFF); // ánh sáng thật của 24 đèn tường bật/tắt cùng bề mặt kính
    for (const m of this.trackLensMats || []) m.emissiveIntensity = sw.spots ? 1 : 0; // mặt kính 12 đèn rọi ray
    if (this.oculus) { this.oculus.sky.visible = sw.skylight; this.oculus.lid.visible = !sw.skylight; }
    scaleEnvironment(this.root, sw);
  }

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
      tier: this.tier, jobs: this.jobTotal, loaded: [...this.loaded], failed: [...this.failed],
      dome: this.domeInfo, arch: this.archInfo, column: this.columnInfo, entablature: this.entablatureInfo, ornament: this.ornamentInfo, door: this.doorInfo, gate: this.#gateReport(), seeThrough: { ...seeThroughInfo(), passages: this.passages?.map((p) => p.source()) }, roomDoors: this.roomDoorInfo, sconce: this.sconceInfo, skeleton: this.skeletonInfo,
      lights: this.lighting.activeLightCount, lightLayers: this.lighting.layers, floorLights: this.floorLightInfo, velvet: this.velvetInfo, lightSwitch: lightSwitch.state, domeFrieze: this.domeFriezeInfo, placeholders: [...this.placeholders.keys()],
    };
  }

  dispose() {
    this.offSwitch?.();
    this.disposed = true; clearTimeout(this.captureTimer); this.passages?.forEach((p) => p.off());
    this.detach();
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedTextures.forEach((t) => t.dispose());
    this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    // Geometry/material/texture GLB và MaterialLibrary thuộc cache dùng chung -> không dispose ở đây.
  }
}
