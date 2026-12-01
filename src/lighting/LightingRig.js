// Hệ chiếu sáng lập trình cho sảnh Rotunda (độc lập với mesh đèn GLB — GLB chỉ là hình dáng).
// Đơn vị vật lý của three r160 (useLegacyLights = false): SpotLight tính bằng candela, decay 2.
// Low: Hemisphere + 1 Directional (giếng trời) + 2 SpotLight + 1 hắt mái. High: thêm 2 SpotLight + 1 hắt dưới + 1 bóng đổ.
import * as THREE from 'three';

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
  // Low: Hemisphere + giếng trời + 2 đèn rọi từ trên xuống + 1 đèn hắt mái vòm = 5 nguồn, không bóng động.
  // High: thêm 2 đèn rọi + 1 đèn hắt từ dưới bệ lên bộ xương + 1 bóng đổ (giếng trời) = 8 nguồn.
  hall: {
    exposure: 1.0,
    // Final Delta — phân tầng: môi trường thấp hơn, nhấn hiện vật mạnh hơn, kiến trúc do dải hắt (shader cove) đảm nhận.
    hemi: { sky: 4800, ground: 0x3a3532, intensity: { hybrid: 0.55, gallery: 0.42 } },
    sky: { k: 5600, intensity: { hybrid: 1.25, gallery: 0.35 }, from: [3, 40, 6], to: [0, 0, 0] },
    keys: [
      // [phân khu có đèn trên ray (tâm phân khu), mục tiêu, candela, Kelvin] — bộ xương ×1.8 cao ≈ 22 m
      { bay: 0, target: [0, 8.0, 0], cd: 4200, k: 4300 },
      { bay: 11, target: [0, 4.0, 0], cd: 2700, k: 4300 },
      { bay: 5, target: [0, 12.0, 0], cd: 3400, k: 4100, high: true },
      { bay: 6, target: [0, 4.0, 0], cd: 2000, k: 3900, high: true },
    ],
    // Đèn hắt sáng mái vòm: từ trên đỉnh bộ xương chiếu lên làm nổi gờ bậc coffer.
    domeWash: { from: [0, 12.5, 0], to: [0, 30, 0], cd: 460, k: 5000, angle: 1.15 },
    uplight: { from: [0, 0.7, 3.75], to: [0, 12, -0.5], cd: 320, k: 3600, high: true },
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
  }

  /** fixtures: vị trí thế giới của đầu đèn rọi theo bay (mảng 12 Vector3). */
  placeSpots(fixtures) {
    const P = LIGHT_PRESETS.hall;
    for (const s of this.spots) this.group.remove(s, s.target);
    this.spots = [];
    for (const key of P.keys) {
      if (key.high && this.tier !== 'high') continue;
      const l = new THREE.SpotLight(kelvin(key.k), key.cd, 45, 0.2, 0.55, 2);
      l.position.copy(fixtures[key.bay]);
      l.target.position.set(...key.target);
      l.userData.cd = key.cd;
      this.group.add(l, l.target);
      this.spots.push(l);
    }
    {
      const w = P.domeWash;
      const d = new THREE.SpotLight(kelvin(w.k), w.cd, 0, w.angle, 1, 2);
      d.position.set(...w.from); d.target.position.set(...w.to);
      d.userData.cd = w.cd; d.userData.wash = true;
      this.group.add(d, d.target);
      this.spots.push(d);
    }
    if (P.uplight.high && this.tier === 'high') {
      const u = new THREE.SpotLight(kelvin(P.uplight.k), P.uplight.cd, 14, 0.55, 0.8, 2);
      u.position.set(...P.uplight.from);
      u.target.position.set(...P.uplight.to);
      u.userData.cd = P.uplight.cd;
      this.group.add(u, u.target);
      this.spots.push(u);
    }
  }

  /** 'hybrid' = giếng trời + đèn; 'gallery' = giảm giếng trời, tăng đèn rọi (nút V5 "Giếng trời + đèn"). */
  setMode(mode) {
    const P = LIGHT_PRESETS.hall;
    this.mode = mode === 'gallery' ? 'gallery' : 'hybrid';
    this.hemi.intensity = P.hemi.intensity[this.mode];
    this.sky.intensity = P.sky.intensity[this.mode];
    for (const s of this.spots) s.intensity = s.userData.cd * (this.mode === 'gallery' && !s.userData.wash ? 1.35 : 1);
  }

  get activeLightCount() { return 2 + this.spots.length; }
}
