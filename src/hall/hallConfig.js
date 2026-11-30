// Kích thước sảnh Rotunda (mét, Y-up), suy ra từ bounds thực đo của GLB (docs/asset-inspection.json)
// và thông số V5 (R = 18, tường 10 m, 12 phân khu × 30°, cổng chính ở phân khu 0 hướng +Z).
export const TAU = Math.PI * 2;
export const BAY = TAU / 12;

// arch.glb chuẩn hoá cao 1: rộng 0.788, sâu 0.222; khoảng mở rộng 0.38 (±0.19), chân vòm 0.672, đỉnh mở 0.862.
const ARCH_NORM = { wHalf: 0.394, dHalf: 0.111, openHalf: 0.19, spring: 0.672 };
const archH = 7.0;
const wallInner = 17.09; // = 18·cos15° − 0.3 (mặt trong tường V5)
const archDepth = 2 * ARCH_NORM.dHalf * archH;
const archEmbed = 0.6; // phần sau của vòm lồng vào bề dày tường -> vòm nhô 0.96 m, không che tranh phía trên

export const HALL = {
  H: 10,
  wallInner,
  wallThick: 0.6,
  archH,
  archWidth: 2 * ARCH_NORM.wHalf * archH,
  openHalf: ARCH_NORM.openHalf * archH,
  spring: ARCH_NORM.spring * archH,
  openTop: (ARCH_NORM.spring + ARCH_NORM.openHalf) * archH,
  archDepth,
  archEmbed,
  archCenter: wallInner - (archDepth / 2 - archEmbed),
  columnRadius: 16.9,
  ledgeY: 9.94,
  domeBase: 10.3,
  domeRim: 17.0,
  plinth: { rx: 7.0, rz: 2.9, top: 0.6 },
  rail: { rx: 7.8, rz: 3.6, h: 0.95, posts: 26 },
  skeleton: { targetHeight: 12.0, maxHalfLen: 6.5, maxHalfWid: 2.45 },
  walkRadius: 15.3,
  mural: { w: 4.5, h: 1.5, y: 8.55, border: 0.12 }, // tỉ lệ 3:1 đúng ảnh 2172×724
  plaque: { w: 2.5, h: 0.42, y: 4.3 }, // biển tên treo trong lòng vòm, ngay dưới chân vòm
  track: { radius: 15.55, y: 9.3 },
  sconceTangent: 3.15,
  sconceY: 3.75,
};

/** Thông số dùng chung với logic V5 (click cổng, va chạm, bệ). */
export const HALL_SPEC = {
  portal: { rad: HALL.archCenter, aw: HALL.openHalf - 0.03, sy: HALL.spring },
  walkRadius: HALL.walkRadius,
  plinth: { rx: HALL.rail.rx + 0.35, rz: HALL.rail.rz + 0.35 },
  skeletonLabel: { x: 0, y: 1.6, z: HALL.rail.rz + 0.55 },
};
