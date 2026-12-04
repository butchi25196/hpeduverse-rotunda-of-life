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
  // Cột modular (ColumnFactory, scale 7 = đúng tỉ lệ cột liền của arch.glb): đỉnh abacus đỡ đáy architrave.
  columnScale: 7,
  columnHeight: 9.25,
  wallTop: 10.3,
  // Entablature tròn liên tục: architrave 9.25–9.64, frieze 9.64–9.92, cornice 9.92–10.30 (nhô tối đa 0.84 m).
  entablature: { base: 9.25, top: 10.3 },
  // Khối nhô (ressaut) của entablature phía trên mỗi cột: đỡ abacus đầu cột.
  ressaut: { width: 1.8, depth: 1.0, top: 9.98 },
  domeBase: 10.3,
  domeRim: 16.9,
  // Mái vòm procedural: bán cầu Rd, 5 hàng × 28 ô coffer, 3 bậc lõm (tỉ lệ co tích luỹ, độ sâu m), oculus r = 3.3 m.
  dome: {
    radius: 16.9, base: 10.3, oculus: 3.3, columns: 28,
    rows: [0.12, 0.3317, 0.5332, 0.7168, 0.8775, 1.0137],
    insets: [0.12, 0.26, 0.4], depths: [0.18, 0.32, 0.42], rib: 0.2,
  },
  // Bộ xương: kích thước thật (xem skeleton bên dưới).
  // Bệ TRÒN chính giữa sảnh (Final Delta): bộ xương căn theo 4 chân vào tâm bệ.
  plinth: { rx: 7.2, rz: 7.2, top: 0.6 },
  rail: { rx: 8.0, rz: 8.0, h: 0.95, posts: 28 },
  // Giai đoạn 4 (04/12): kích thước thật, dài = realScale['brachiosaurus-skeleton'].realSize (22 m). final = 1: không phóng thêm,
  // #fitScale chỉ còn là lưới an toàn (thu nhỏ nếu xuyên mái/cột, khoảng hở ≥ clearance).
  skeleton: { final: 1, clearance: 1.0 },
  walkRadius: 15.3,
  mural: { w: 4.5, h: 1.5, y: 8.12, border: 0.12 }, // tỉ lệ 3:1 đúng ảnh 2172×724; ngay trên đỉnh vòm (7.0), dưới architrave (9.25)
  plaque: { w: 2.5, h: 0.42, y: 4.3 }, // biển tên treo trong lòng vòm, ngay dưới chân vòm
  // Ray đèn rọi ngay dưới mặt dưới corona (y 10.08), đèn treo ở tâm mỗi phân khu.
  track: { radius: 16.5, y: 10.06 },
  // Cổng chính phóng ĐỀU so với cổng phòng (yêu cầu ~×1.5 "nếu kiến trúc cho phép"). Trần kiến trúc: đỉnh arch.glb phải nằm
  // dưới đáy architrave (9.25 m) và chân vòm không chạm khối chân cột hai bên -> tối đa ≈ ×1.3; chọn ×1.28 (đỉnh 8.96 m).
  gate: { scale: 1.28 },
  sconceTangent: 3.15,
  sconceY: 3.75,
};

/** Thông số dùng chung với logic V5 (click cổng, va chạm, bệ). */
export const HALL_SPEC = {
  portal: { rad: HALL.archCenter, aw: HALL.openHalf - 0.03, sy: HALL.spring },
  gate: { rad: HALL.wallInner - (HALL.archDepth * HALL.gate.scale / 2 - HALL.archEmbed), aw: HALL.openHalf * HALL.gate.scale - 0.03, sy: HALL.spring * HALL.gate.scale },
  walkRadius: HALL.walkRadius,
  plinth: { rx: HALL.rail.rx + 0.35, rz: HALL.rail.rz + 0.35 },
  skeletonLabel: { x: 0, y: 1.6, z: HALL.rail.rz + 0.55 },
};
