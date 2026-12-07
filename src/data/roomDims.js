/**
 * Giai đoạn 5 · Kích thước phòng trưng bày theo `roomConfig` (src/data/realScale.js).
 *
 * roomConfig ghi bằng MÉT THẬT; hình học phòng dựng bằng đơn vị cảnh, 1 m thật = WORLD_SCALE đơn vị
 * (mốc cửa 3,0 đơn vị ≙ 2,2 m). Mặt bằng phòng: nửa tròn hậu cung bán kính R (z < 0) + phần chữ nhật 2R × D (0 ≤ z ≤ D),
 * cửa ra ở z = D. Nên: rộng = 2R, sâu = R + D, tường = H, đỉnh vòm = H + vault.rise.
 *
 * Bộ số cũ (V5, định cỡ theo hiện vật 03/12) giữ trong LEGACY_GALLERY_DIMS. `?roomsize=0` trên URL quay về bộ cũ (rollback).
 * Áp dần: PHASE5_ROOMS là các phòng đã chuyển (⏸ duyệt ảnh phòng 01, 06, 07 trước khi làm các phòng còn lại).
 */
import { roomConfig } from './realScale.js';
import { WORLD_SCALE } from './exhibits.js';

/** V5 · 03/12 (đơn vị cảnh). Không xoá: là bản rollback. */
export const LEGACY_GALLERY_DIMS = {
  1: { R: 17, D: 18, H: 9 },
  2: { R: 18, D: 18, H: 9 },
  3: { R: 18, D: 18, H: 14 },
  4: { R: 20, D: 19, H: 10 },
  5: { R: 22, D: 20, H: 11 },
  6: { R: 32, D: 28, H: 16, vault: { rise: 16 } },
  7: { R: 26, D: 22, H: 12 },
  8: { R: 22, D: 19, H: 11 },
  9: { R: 16, D: 18, H: 9 },
  10: { R: 20, D: 19, H: 10 },
  11: { R: 17, D: 18, H: 9 },
};

/** Phòng đã chuyển sang roomConfig. */
export const PHASE5_ROOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

/**
 * Điều chỉnh có lý do khi roomConfig không chứa nổi hiện vật đã chốt (mét thật). Ghi rõ để người duyệt thấy.
 * Phòng 06: roomConfig giả định Brachiosaurus cao ≈ 13 m; 04/12 đã chốt bộ xương dài 22 m giữ cổ dựng → cao ≈ 22,4 m.
 * Quy tắc của roomConfig: trần ≥ hiện vật cao nhất + 3–4 m → đỉnh vòm 27 m (tường giữ 12 m như roomConfig).
 */
export const ROOM_FIT = {
  6: { depth: 53, domeTop: 27, why: 'bộ xương Brachiosaurus 22 m cổ dựng cao ≈ 22,9 m (trần ≥ hiện vật + 3–4 m → đỉnh vòm 27 m); Brachiosaurus phục dựng trưng bày ×1,5 dài 31,5 m đặt dọc lối giữa cần sâu 53 m' },
  // 05/12 (Nghia: "nhiều phòng quá rộng so với số lượng hiện vật"): thu theo số và cỡ hiện vật, không theo roomConfig chung.
  2: { width: 28, depth: 32, why: '07/12: bộ xương Dunkleosteus ×1,5 (9 m) ở hậu cung, Dunkleosteus phục dựng 9 m "đang bơi" dọc lối giữa bên trái, Tiktaalik ×2 (5,4 m) và Acanthostega ×6 (3,6 m) bên phải' },
  3: { width: 28, depth: 28, wallHeight: 10, domeTop: 14, why: 'rừng than đá: 3 cây Lepidodendron cao 9,3 m, tán ≈ 6,7 m (tường 10 m, vòm 14 m, rộng 28 m để tán không chạm tường)' },
  4: { width: 26, depth: 28, why: '5 con vật Permi + tủ: thu hẹp cho đầy phòng' },
  5: { width: 30, depth: 34, why: '07/12 phóng to: bộ xương Plateosaurus ×1,5 dài 10,5 m ở hậu cung không chạm tường; Plateosaurus phục dựng 10,5 m dọc lối giữa, Coelophysis ×2 (6 m)' },
  8: { width: 36, depth: 52, wallHeight: 9, domeTop: 14, why: '07/12: bộ xương Mosasaurus ×1,5 (18 m) ở hậu cung; Mosasaurus phục dựng 18 m và Megalodon 15 m "đang bơi" dọc hai bên lối giữa; Ichthyosaurus, Plesiosaurus' },
  9: { width: 20, depth: 22, why: 'chỉ 2 hiện vật + 1 tủ tường: phòng nhỏ nhất' },
  10: { width: 28, depth: 38, why: '07/12: voi ma mút và bộ xương ×1,35 (dài ≈ 7,3 m, cao ≈ 4,5 m); tê giác lông dài và Megatherium ×1,35, Smilodon ×2 hai bên lối giữa' },
  11: { width: 22, depth: 24, why: 'chủ yếu hộp sọ và tượng bán thân: phòng nhỏ' },
  7: { width: 40, depth: 42, why: 'trưng bày ×1,5: bộ xương T. rex dài 18,5 m đặt dọc lối giữa (sâu 42 m), Triceratops 12,8 m đặt ngang bên phải cách tường ≥ 3 m (rộng 40 m)' },
};

/**
 * Bố trí hiện vật (mét thật, gốc ở tâm hậu cung, +z hướng ra cửa; x âm = bên trái khi đứng ở cửa nhìn vào).
 * Hiện vật lớn đặt dọc hai bên lối giữa (along: 'z'; yaw ±90° chọn theo hướng gốc của từng GLB để đầu quay ra cửa), lối giữa rộng ≈ 5–7 m nhìn thẳng tới hiện vật chính ở hậu cung.
 * Khóa = id ô trưng bày (slot). Hiện vật chính và tủ hóa thạch giữ cách đặt chung.
 */
export const ROOM_LAYOUT = {
  1: {
    trilobite: { x: -4.5, z: 2 },
    hallucigenia: { x: 4.5, z: 2 },
    opabinia: { x: 4.5, z: 8 },
  },
  2: {
    dunkleosteus: { x: -6.5, z: 9, along: 'z' },
    tiktaalik: { x: 6, z: 2 },
    acanthostega: { x: 6, z: 13 },
  },
  6: {
    brachiosaurus: { x: -6, z: 13.4, along: 'z', yaw: -Math.PI / 2 },
    stegosaurus: { x: 5.8, z: 4.4, along: 'z', yaw: -Math.PI / 2 },
    ceratosaurus: { x: 5.8, z: 19.6, along: 'z' },
    archaeopteryx: { x: 13, z: 4 },
    rhamphorhynchus: { x: 14.5, z: 13 },
  },
  3: {
    'lepidodendron-grove-a': { x: -8, z: 0 },
    'lepidodendron-grove-b': { x: 8, z: 0 },
    lepidodendron: { x: 6, z: 8, w: 5 }, // cây trên bệ: bệ 5 m, tán ở trên cao
    meganeura: { x: -6.5, z: 8 },
  },
  4: {
    dimetrodon: { x: -5, z: 1 },
    edaphosaurus: { x: -5, z: 7.5 },
    lystrosaurus: { x: 5, z: 1 },
    inostrancevia: { x: 5, z: 7.5 },
  },
  5: {
    plateosaurus: { x: -5.5, z: 8, along: 'z' },
    coelophysis: { x: 6, z: 8 },
  },
  8: {
    'mosasaurus-skeleton': { bboxCenter: true }, // bộ xương bơi: căn theo hộp bao, không theo vây
    mosasaurus: { x: -8.5, z: 14, along: 'z' },
    ammonite: { x: -8.5, z: 29 },
    ichthyosaurus: { x: 7, z: 4 },
    plesiosaurus: { x: 6, z: 30 },
    megalodon: { x: 9, z: 17, along: 'z' },
  },
  10: {
    mammoth: { x: -5.5, z: 5, along: 'z' },
    'woolly-rhino': { x: -5.5, z: 17, along: 'z' },
    smilodon: { x: 6, z: 5 },
    megatherium: { x: 6, z: 16, along: 'z' },
  },
  7: {
    'trex-skeleton': { x: -5.6, z: 11, along: 'z', yaw: -Math.PI / 2 },
    triceratops: { x: 9.8, z: 3.5 },
    ankylosaurus: { x: 8.7, z: 10.8 },
    pteranodon: { x: 8, z: 18 },
    'triceratops-skull': { x: -12.5, z: 2.5 },
    quetzalcoatlus: { x: -12.6, z: 12, along: 'z' },
  },
};

/**
 * 05/12 (Nghia duyệt "phóng to có nhãn"): hệ số phóng riêng trong phòng, nhãn tự ghi "Mô hình phóng to ×N · thật dài …".
 * lift = độ cao cột đỡ (mét thật) để mẫu "đang bơi"/"đang bay". Chỉ áp trong phòng đó; sảnh và PaleoDex giữ kích thước theo realScale.
 *
 * 07/12 (Nghia: "kích thước các vật trong phòng trưng bày phải thật hoành tráng"): mọi sinh vật phục dựng / bộ xương trong
 * phòng đều to hơn người xem (dài ≥ ≈ 2 m với sinh vật nhỏ, ≥ 4–5 m với động vật cỡ vừa, khủng long lớn giữ ×1,5 của showcase).
 * Không phóng: hóa thạch thật trong tủ (hộp sọ, răng, ngà, phiến lá…), người và họ người ở phòng 11 (là thước đo cho chính
 * người xem). Kích thước thật vẫn ghi trên nhãn; PaleoDex và chế độ "So sánh với người 1,80 m" luôn dùng kích thước thật.
 * Hiện vật chưa có số đo trong realScale (mammoth, thiên thạch, lớp K-Pg) chỉ phóng cỡ hiển thị, nhãn ghi "Mô hình phóng to ×N".
 */
export const ROOM_BOOST = {
  1: {
    anomalocaris: { boost: 10, lift: 1.1 }, // 38 cm -> 3,8 m, "đang bơi" trên cột 1,1 m
    trilobite: { boost: 25 },               // 9 cm -> 2,25 m
    hallucigenia: { boost: 60 },            // 3,5 cm -> 2,1 m
    opabinia: { boost: 30 },                // 7 cm -> 2,1 m
  },
  2: {
    dunkleosteus: { boost: 1.5, lift: 1.2 }, // 6 m -> 9 m, "đang bơi" trên khung thép
    'dunkleosteus-skeleton': { boost: 1.5 },
    tiktaalik: { boost: 2 },                // 2,7 m -> 5,4 m
    acanthostega: { boost: 6 },             // 60 cm -> 3,6 m
  },
  3: {
    arthropleura: { boost: 2 },             // 2,6 m -> 5,2 m
    meganeura: { boost: 5, lift: 1.5 },     // sải cánh 70 cm -> 3,5 m, bay trên cột 1,5 m
  },
  4: {
    dimetrodon: { boost: 1.5 },             // 3,5 m -> 5,25 m
    'dimetrodon-skeleton': { boost: 1.5 },
    edaphosaurus: { boost: 1.6 },           // 3 m -> 4,8 m
    inostrancevia: { boost: 1.5 },          // 3,5 m -> 5,25 m
    lystrosaurus: { boost: 4 },             // 1 m -> 4 m
  },
  5: {
    plateosaurus: { boost: 1.5 },           // 7 m -> 10,5 m
    'plateosaurus-skeleton': { boost: 1.5 },
    coelophysis: { boost: 2 },              // 3 m -> 6 m
  },
  6: {
    archaeopteryx: { boost: 6, lift: 1.3 }, // 50 cm -> 3 m
    rhamphorhynchus: { boost: 2, lift: 1.8 }, // sải cánh 1,8 m -> 3,6 m, bay trên cột
  },
  7: {
    pteranodon: { lift: 3.2 },              // sải cánh 6 m, kích thước thật, bay trên cột
    quetzalcoatlus: { lift: 2.6 },          // sải cánh 10 m, kích thước thật
  },
  8: {
    ammonite: { boost: 8 },                 // 30 cm -> 2,4 m (mô hình cúc đá khổng lồ đứng)
    ichthyosaurus: { boost: 2.5, lift: 1.4 }, // 2 m -> 5 m, "đang bơi"
    plesiosaurus: { boost: 2, lift: 1.4 },  // 3,5 m -> 7 m
    megalodon: { lift: 1 },                 // 15 m, kích thước thật, "đang bơi" (vây lớn: đỉnh ≈ 7,5 m, dưới trần 9 m)
  },
  9: {
    meteorite: { boost: 1.6 },
  },
  10: {
    mammoth: { boost: 1.35 },
    'mammoth-skeleton': { boost: 1.35 },
    'woolly-rhino': { boost: 1.35 },        // 3,5 m -> 4,7 m
    megatherium: { boost: 1.35 },           // 6 m -> 8,1 m
    smilodon: { boost: 2 },                 // 1,75 m -> 3,5 m
  },
};

/** Vị trí đặt riêng cho một ô trưng bày (mét thật) ở phòng đã chuyển, hoặc null. */
export function roomLayout(zone, slotId) {
  if (!roomsizeEnabled() || !PHASE5_ROOMS.includes(zone)) return null;
  return ROOM_LAYOUT[zone]?.[slotId] || null;
}

export function roomsizeEnabled() {
  try { return new URLSearchParams(globalThis.location?.search || '').get('roomsize') !== '0'; } catch { return true; }
}

/** Kích thước một phòng theo roomConfig, đổi sang đơn vị cảnh. */
export function dimsFromConfig(zone, ws = WORLD_SCALE) {
  const c = { ...(roomConfig[zone] || roomConfig.default), ...(ROOM_FIT[zone] || {}) };
  const R = +(c.width / 2 * ws).toFixed(2);
  const D = +(c.depth * ws - R).toFixed(2);
  const H = +(c.wallHeight * ws).toFixed(2);
  const out = { R, D, H, config: { width: c.width, depth: c.depth, wallHeight: c.wallHeight, domeTop: c.domeTop }, fit: ROOM_FIT[zone]?.why || null };
  if (c.domeTop > c.wallHeight) out.vault = { rise: +((c.domeTop - c.wallHeight) * ws).toFixed(2) };
  return out;
}

/** Kích thước phòng đang dùng (đơn vị cảnh). */
export function galleryDims(zone) {
  if (roomsizeEnabled() && PHASE5_ROOMS.includes(zone)) return dimsFromConfig(zone);
  return { ...(LEGACY_GALLERY_DIMS[zone] || { R: 20, D: 20, H: 9.5 }) };
}
