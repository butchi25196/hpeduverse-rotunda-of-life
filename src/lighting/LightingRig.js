// Hệ chiếu sáng lập trình cho sảnh Rotunda (độc lập với mesh đèn GLB — GLB chỉ là hình dáng).
// Đơn vị vật lý của three r160 (useLegacyLights = false): SpotLight tính bằng candela, decay 2.
// V2.0 (03/12): mọi preset = Hemisphere + 1 Directional (giếng trời) + 12 đèn rọi ray + 1 hắt mái + 8 đèn sàn (đủ mọi bộ đèn có chức năng
// chiếu sáng); High thêm bóng đổ giếng trời. 24 đèn tường là nguồn điểm trong shader kiến trúc (HallOrnament).
import * as THREE from 'three';
import { createBeams, beamRadius } from './LightBeams.js';

/** Kelvin -> màu RGB tuyến tính gần đúng (Tanner Helland), dùng cho đèn. */
export function kelvin(k) {
  const t = k / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); }
  if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = (v) => Math.min(255, Math.max(0, v)) / 255;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}

export const LIGHT_PRESETS = {
  // Phase 1: bớt ngả vàng — nền 4800K, đèn rọi hiện vật 3900–4300K, giếng trời 5600K; vật liệu đá được tint trung hoà.
  hall: {
    exposure: 1.0,
    // Final Delta — phân tầng: môi trường thấp hơn, nhấn hiện vật mạnh hơn, kiến trúc do dải hắt (shader cove) đảm nhận.
    hemi: { sky: 4800, ground: 0x3a3532, intensity: { hybrid: 0.55, gallery: 0.42 } },
    sky: { k: 5600, intensity: { hybrid: 1.25, gallery: 0.35 }, from: [3, 40, 6], to: [0, 0, 0] },
    keys: [
      // [phân khu có đèn trên ray (tâm phân khu), mục tiêu, candela, Kelvin] — bộ xương ×1.8 cao ≈ 22 m
      // V2.0 mục 20: CẢ 12 đầu đèn rọi trên ray là nguồn sáng thật ở mọi preset (trước đây Low 2 / High 4, 8–10 đầu đèn tối).
      // Bốn đèn chính giữ nguyên mục tiêu/cường độ đã chốt; 8 đèn còn lại chiếu phần bộ xương gần phía mình, cường độ thấp hơn.
      { bay: 0, target: [0, 8.0, 0], cd: 4200, k: 4300 },
      { bay: 11, target: [0, 4.0, 0], cd: 2700, k: 4300 },
      { bay: 5, target: [0, 12.0, 0], cd: 3400, k: 4100 },
      { bay: 6, target: [0, 4.0, 0], cd: 2000, k: 3900 },
    ],
    fill: { cd: 1250, k: 4200, heights: [6.5, 10.5, 5.0, 9.0], reach: [3.4, 1.3] },
    // Đèn hắt sáng mái vòm: từ trên đỉnh bộ xương chiếu lên làm nổi gờ bậc coffer.
    domeWash: { from: [0, 12.5, 0], to: [0, 30, 0], cd: 460, k: 5000, angle: 1.15 },
    // Đèn sàn quanh bệ hoá thạch (02/12 đợt 2, thay đèn hắt cũ): 8 cụm floor-uplight.glb trên mặt bệ, đầu đèn hướng tâm.
    // Hướng chiếu = pháp tuyến mặt kính đo trên GLB (ngóc 19.3°) -> chùm sáng khớp đúng độ nghiêng cụm đèn.
    // Nguồn sáng thật: Low 4 (xen kẽ), High 8; các cụm còn lại chỉ có kính phát sáng + chùm nhìn thấy.
    // V2.0 mục 20: mỗi cụm đèn sàn là một nguồn sáng thật ở mọi preset (trước đây Low chỉ 4/8 cụm).
    floor: { count: 8, radius: 6.55, height: 0.5, cd: 1050, k: 3300, angle: 0.42, penumbra: 0.75, distance: 18, real: { low: 8, high: 8 }, beamLength: 7.5 },
    // Giếng trời đóng: ánh sáng trời qua oculus tắt, nền (hemi) còn 30 %.
    skylightClosed: { sky: 0, hemi: 0.3 },
    // Chùm sáng nhìn thấy (additive, không phải nguồn sáng): độ đậm theo preset.
    beams: { low: 0.6, high: 0.7 },
  },
};

export class LightingRig {
  constructor(tier = 'low') {
    this.tier = tier;
    this.group = new THREE.Group();
    this.group.name = 'hall-lighting';
    this.mode = 'hybrid';
    const P = LIGHT_PRESETS.hall;
    this.hemi = new THREE.HemisphereLight(kelvin(P.hemi.sky), P.hemi.ground, P.hemi.intensity.hybrid);
    this.sky = new THREE.DirectionalLight(kelvin(P.sky.k), P.sky.intensity.hybrid);
    this.sky.position.set(...P.sky.from);
    this.sky.target.position.set(...P.sky.to);
    this.group.add(this.hemi, this.sky, this.sky.target);
    if (tier === 'high') {
      this.sky.castShadow = true;
      this.sky.shadow.mapSize.set(1024, 1024);
      const c = this.sky.shadow.camera;
      c.left = -14; c.right = 14; c.top = 14; c.bottom = -14; c.near = 15; c.far = 70;
      this.sky.shadow.bias = -0.0008;
      this.sky.shadow.normalBias = 0.04;
    }
    this.spots = [];
    this.switch = { spots: true, skylight: true };
  }

  /** fixtures: vị trí thế giới của đầu đèn rọi theo bay (mảng 12 Vector3). */
  placeSpots(fixtures) {
    const P = LIGHT_PRESETS.hall;
    for (const s of this.spots.filter((x) => !x.userData.floor)) this.group.remove(s, s.target);
    this.spots = this.spots.filter((x) => x.userData.floor);
    for (let bay = 0; bay < fixtures.length; bay++) {
      const key = P.keys.find((k) => k.bay === bay);
      const a = Math.atan2(fixtures[bay].x, fixtures[bay].z), F = P.fill;
      const tgt = key ? key.target : [Math.sin(a) * F.reach[0], F.heights[bay % F.heights.length], Math.cos(a) * F.reach[1]];
      const cd = key ? key.cd : F.cd;
      const l = new THREE.SpotLight(kelvin(key ? key.k : F.k), cd, 45, 0.2, 0.55, 2);
      l.position.copy(fixtures[bay]);
      l.target.position.set(...tgt);
      l.userData.cd = cd;
      l.userData.fixture = { id: `hall-track-${String(bay).padStart(2, '0')}`, room: 0, kind: 'đèn rọi ray', target: key ? 'bộ xương (đèn chính)' : 'bộ xương (đèn phụ)' };
      this.group.add(l, l.target);
      this.spots.push(l);
    }
    {
      const w = P.domeWash;
      const d = new THREE.SpotLight(kelvin(w.k), w.cd, 0, w.angle, 1, 2);
      d.position.set(...w.from); d.target.position.set(...w.to);
      d.userData.cd = w.cd; d.userData.wash = true;
      d.userData.fixture = { id: 'hall-dome-wash', room: 0, kind: 'đèn hắt mái (ẩn trên đỉnh bộ xương)', target: 'mái vòm coffer' };
      this.group.add(d, d.target);
      this.spots.push(d);
    }
    this.#buildBeams();
    this.#apply();
  }

  /**
   * Đèn sàn quanh bệ: fixtures = [{pos, dir}] (vị trí tâm mặt kính và hướng chiếu, toạ độ thế giới).
   * Tạo SpotLight thật cho một phần cụm (theo tier), mọi cụm đều có chùm nhìn thấy theo đúng hướng đầu đèn.
   */
  setFloorLights(fixtures) {
    const F = LIGHT_PRESETS.hall.floor;
    for (const s of this.spots.filter((x) => x.userData.floor)) this.group.remove(s, s.target);
    this.spots = this.spots.filter((x) => !x.userData.floor);
    const nReal = F.real[this.tier] ?? F.real.low, step = Math.max(1, Math.round(fixtures.length / nReal));
    const beams = [];
    fixtures.forEach((f, i) => {
      const to = f.pos.clone().addScaledVector(f.dir, F.beamLength);
      if (i % step === 0 && this.spots.filter((x) => x.userData.floor).length < nReal) {
        const l = new THREE.SpotLight(kelvin(F.k), F.cd, F.distance, F.angle, F.penumbra, 2);
        l.position.copy(f.pos); l.target.position.copy(f.pos.clone().addScaledVector(f.dir, 10));
        l.userData.cd = F.cd; l.userData.floor = true;
        l.userData.fixture = { id: `hall-floor-${String(i).padStart(2, '0')}`, room: 0, kind: 'đèn sàn quanh bệ', target: 'bộ xương Brachiosaurus' };
        this.group.add(l, l.target);
        this.spots.push(l);
      }
      beams.push({ from: f.pos.clone(), to, radius: beamRadius(F.angle, F.beamLength, 0.62), color: kelvin(F.k), gain: 0.5 });
    });
    this.extraBeams = beams;
    this.floorInfo = { fixtures: fixtures.length, realLights: this.spots.filter((x) => x.userData.floor).length, elevationDeg: +(Math.asin(fixtures[0]?.dir.y ?? 0) * 180 / Math.PI).toFixed(1) };
    this.#buildBeams();
    this.#apply();
  }

  /** Chùm sáng: đèn rọi ray (xuống) + chùm của mọi cụm đèn sàn (theo hướng đầu đèn). */
  #buildBeams(extra = this.extraBeams || []) {
    const P = LIGHT_PRESETS.hall;
    if (this.beams) { this.group.remove(this.beams); this.beams.geometry.dispose(); this.beams.material.dispose(); }
    const list = [];
    for (const s of this.spots) {
      if (s.userData.wash || s.userData.floor) continue;
      const L = s.position.distanceTo(s.target.position) * 0.9;
      const to = s.target.position.clone().sub(s.position).setLength(L).add(s.position);
      list.push({ from: s.position, to, radius: beamRadius(s.angle, L, 0.8), color: s.color, gain: 1 });
    }
    list.push(...extra);
    this.beams = createBeams(list, { strength: P.beams[this.tier] ?? P.beams.low, name: 'hall-beams' });
    this.beams.visible = this.switch.spots;
    this.group.add(this.beams);
    this.beamInfo = { rail: list.length - extra.length, floor: extra.length, strength: this.beams.material.uniforms.strength.value, drawCalls: 1 };
  }

  /** 'hybrid' = giếng trời + đèn; 'gallery' = giảm giếng trời, tăng đèn rọi (nút V5 "Giếng trời + đèn"). */
  setMode(mode) {
    this.mode = mode === 'gallery' ? 'gallery' : 'hybrid';
    this.#apply();
  }

  /** Công tắc: { spots: bật/tắt toàn bộ đèn chiếu, skylight: giếng trời mở/đóng }. */
  setSwitch(sw) {
    this.switch = { ...this.switch, ...sw };
    this.#apply();
  }

  #apply() {
    const P = LIGHT_PRESETS.hall, on = this.switch.spots, open = this.switch.skylight;
    this.hemi.intensity = P.hemi.intensity[this.mode] * (open ? 1 : P.skylightClosed.hemi);
    this.sky.intensity = open ? P.sky.intensity[this.mode] : P.skylightClosed.sky;
    for (const s of this.spots) s.intensity = on ? s.userData.cd * (this.mode === 'gallery' && !s.userData.wash ? 1.35 : 1) : 0;
    if (this.beams) this.beams.visible = on;
  }

  get activeLightCount() { return 2 + this.spots.length; }

  get layers() {
    return { ambient: ['hemi', 'sky'], accent: this.spots.filter((s) => !s.userData.wash && !s.userData.floor).length, architectural: 'domeWash + cove shader', floor: this.floorInfo || null, beams: this.beamInfo, switch: { ...this.switch } };
  }
}
