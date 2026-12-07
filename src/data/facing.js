// 08/12/2026 (Nghia) · Hướng đặt sinh vật và lớp trình bày cho từng hiện vật trong phòng trưng bày.
//
// 1) HƯỚNG ĐẦU. "Đầu khủng long không được quay ngược hướng khách đi từ ngoài phòng vào; không xoay đuôi ra lối đi giữa."
//    Quy tắc bố trí (v5-app, addPlinth):
//      - hiện vật đặt dọc lối giữa (ROOM_LAYOUT along: 'z')  -> đầu hướng ra cửa (+z): khách bước vào thấy mặt con vật;
//      - hiện vật đặt ngang ở hai bên                         -> đầu hướng vào lối giữa (x = 0): đuôi quay vào tường.
//    HEAD_X = hướng đầu trong KHUNG CHUẨN của GLB, tức sau khi loadModels đã đưa trục dài về X (GLB dài theo Z được quay
//    +90°, khi đó +X chuẩn = +Z của tệp): +1 / −1 = đầu ở +X / −X; 'z+' / 'z-' = đầu vuông góc trục dài (thằn lằn bay dang
//    cánh). Kiểm bằng ảnh chụp từng hiện vật trong phòng (08/12). Thiếu mục -> giữ hướng mặc định cũ (không đoán).
export const HEAD_X = {
  // 02
  dunkleosteus: -1, 'dunkleosteus-skeleton': 1, tiktaalik: 1, acanthostega: 1,
  // 03
  arthropleura: 1,
  // 04
  dimetrodon: 1, 'dimetrodon-skeleton': 1, edaphosaurus: -1, inostrancevia: 1, lystrosaurus: 1,
  // 05
  plateosaurus: -1, 'plateosaurus-skeleton': 1, coelophysis: -1,
  // 06
  // 08/12 (Nghia: "Stegosaurus đầu phải hướng ra cửa phòng"): ảnh chụp từ cửa cho thấy đầu ở +X chuẩn (−1 làm đuôi quay ra cửa).
  brachiosaurus: 1, stegosaurus: 1, ceratosaurus: -1, archaeopteryx: 1, rhamphorhynchus: 1,
  // 07
  trex: 1, 'trex-skeleton': 1, triceratops: 1, ankylosaurus: 1, pteranodon: 1, quetzalcoatlus: 'z+', 'triceratops-skull': 1,
  // 08
  mosasaurus: 1, 'mosasaurus-skeleton': 1, ichthyosaurus: 1, plesiosaurus: 1, megalodon: 1,
  // 10
  // 08/12 (Nghia: "Smilodon mặt bị hướng vào trong rồi, xoay ngược lại"): thân Smilodon trong tệp GLB nằm XIÊN ≈ 33° so với
  // trục X chuẩn (đo bằng ảnh chụp từ trên xuống), nên ±1 làm đầu chĩa chéo vào phía hậu cung. Ghi góc thật { deg } của đầu.
  mammoth: 1, 'mammoth-skeleton': 1, 'woolly-rhino': -1, megatherium: -1, smilodon: { deg: 33 },
};
/** Hướng đầu trong khung chuẩn [hx, hz]; 'z+'/'z-' = đầu VUÔNG GÓC trục dài (thằn lằn bay dang cánh: trục dài là sải cánh). */
export function headDir(id) {
  const v = HEAD_X[id];
  if (v === 1 || v === -1) return [v, 0];
  if (v === 'z+') return [0, 1];
  if (v === 'z-') return [0, -1];
  if (v && typeof v.deg === 'number') { const r = v.deg * Math.PI / 180; return [Math.cos(r), Math.sin(r)]; } // mô hình xiên trong tệp
  return null;
}
/** Đầu vuông góc trục dài: đặt dọc lối giữa thì cho đầu nhìn vào lối giữa (cánh dọc theo lối), không quay ngang chắn lối. */
export const headAcross = (id) => typeof HEAD_X[id] === 'string';

/**
 * Góc quay quanh trục đứng (rad) đưa hướng đầu h = [hx, hz] về hướng f = [fx, fz].
 * Quay quanh Y góc θ: x' = x cos θ + z sin θ, z' = −x sin θ + z cos θ, tức góc phương vị φ' = φ − θ.
 */
export function faceYaw(h, fx, fz) { return Math.atan2(h[1], h[0]) - Math.atan2(fz, fx); }

// 2) TIỂU CẢNH SINH CẢNH. "Hiện vật phục dựng sống trên cạn phải có bề mặt đất đá cây cỏ mô phỏng phù hợp, có rào chắn inox."
//    Chỉ mô hình phục dựng sinh vật sống trên cạn (không bộ xương, không sinh vật biển/bay lượn đang treo trên cột).
//    Bảng thực vật theo kỷ (không đặt cỏ hay cây có hoa vào kỷ chưa có chúng).
export const LAND_LIVING = {
  arthropleura: 'carboniferous',
  dimetrodon: 'permian', edaphosaurus: 'permian', inostrancevia: 'permian', lystrosaurus: 'permian',
  plateosaurus: 'triassic', coelophysis: 'triassic',
  brachiosaurus: 'jurassic', stegosaurus: 'jurassic', ceratosaurus: 'jurassic',
  trex: 'cretaceous-laramidia', triceratops: 'cretaceous-laramidia', ankylosaurus: 'cretaceous-laramidia', quetzalcoatlus: 'cretaceous-laramidia',
  mammoth: 'pleistocene', 'woolly-rhino': 'pleistocene', megatherium: 'pleistocene', smilodon: 'pleistocene',
  'homo-erectus': 'pleistocene',
};
export const landPalette = (id) => LAND_LIVING[id] || null;

// 3) TRANH HÓA THẠCH TREO TƯỜNG phóng riêng (Nghia 08/12: "tranh hóa thạch Stegosaurus trên tường phòng phải to gấp đôi").
export const WALL_SCALE = { 'stegosaurus-wall-fossil': 2 };
