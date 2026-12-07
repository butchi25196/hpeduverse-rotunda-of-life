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
  10: { width: 30, depth: 44, wallHeight: 10, domeTop: 14, why: '08/12 (Nghia): voi ma mút phục dựng ×1,7 so với trước (dài ≈ 11,5 m, cao ≈ 6–7 m) dọc lối giữa bên trái — sâu 44 m, tường 10 m. Trước đó: ' + '07/12: voi ma mút và bộ xương ×1,35 (dài ≈ 7,3 m, cao ≈ 4,5 m); tê giác lông dài và Megatherium ×1,35, Smilodon ×2 hai bên lối giữa' },
  11: { width: 22, depth: 24, why: 'chủ yếu hộp sọ và tượng bán thân: phòng nhỏ' },
  7: { width: 46, depth: 60, wallHeight: 11, domeTop: 17, why: '08/12 (Nghia): T. rex ×1,875 (23 m) trên tiểu cảnh hậu cung; Triceratops ×1,875 (16 m) và Ankylosaurus ×1,725 (12 m) đặt ngang bên phải; Quetzalcoatlus ×2 (sải cánh 20 m) đứng trên bệ dọc vách trái; bộ xương T. rex 18,5 m dọc lối giữa — sâu 60 m, rộng 46 m' },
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
    brachiosaurus: { x: -6, z: 13.4, along: 'z' },
    stegosaurus: { x: 6.4, z: 6.5, along: 'z' },   // 08/12: ×2,25 (20 m) — lùi khỏi bệ chính ở hậu cung
    ceratosaurus: { x: 6.4, z: 24, along: 'z' },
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
    ichthyosaurus: { x: 8, z: 4 },                 // 08/12: dài 7,5 m -> lùi ra 1 m để lối giữa vẫn thoáng
    plesiosaurus: { x: 6, z: 30 },
    megalodon: { x: 9, z: 17, along: 'z' },
  },
  10: {
    mammoth: { x: -6, z: 8, along: 'z' },           // 08/12: dài ≈ 11,5 m
    'woolly-rhino': { x: -6, z: 21, along: 'z' },
    smilodon: { x: 6.5, z: 5, face: [-0.94, 0.34] }, // 08/12: mặt nhìn ra lối giữa, chếch ≈ 20° về phía cửa (khách bước vào thấy mặt)
    megatherium: { x: 6.5, z: 17, along: 'z' },
  },
  7: {
    'trex-skeleton': { x: -6.5, z: 13, along: 'z' },
    triceratops: { x: 11.5, z: 4 },                 // ngang, đầu hướng lối giữa
    ankylosaurus: { x: 11, z: 15.5 },
    pteranodon: { x: 11, z: 26 },
    'triceratops-skull': { x: -15.5, z: 32 },
    quetzalcoatlus: { x: -15.5, z: 11, along: 'z' }, // sải cánh 20 m dọc vách trái, hai chân chạm mặt bệ
  },
  9: {
    'dino-eggs': { x: 7.4, z: 7.2 },                // 08/12: tách khỏi máy quay phim ở góc cửa trái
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
    stegosaurus: { boost: 2.25 },           // 08/12 (Nghia): ×1,5 so với trước (×1,5 -> ×2,25) · 9 m -> 20,3 m
    archaeopteryx: { boost: 6, ground: true }, // 50 cm -> 3 m · 08/12 (Nghia): chân chạm mặt bệ (bỏ cột nâng 1,3 m)
    rhamphorhynchus: { boost: 2, lift: 1.8 }, // sải cánh 1,8 m -> 3,6 m, bay trên cột
  },
  7: {
    // 08/12 (Nghia): tăng so với trước — T. rex ×1,25, Triceratops ×1,25, Ankylosaurus ×1,15 (trên nền ×1,5 của chế độ trưng bày),
    // hộp sọ Triceratops ×2,5, răng T. rex ×1,5, Quetzalcoatlus ×2 và hai chân chạm mặt bệ (ground: không cột đỡ).
    trex: { boost: 1.875 },                 // 12,3 m -> 23 m
    triceratops: { boost: 1.875 },          // 8,5 m -> 15,9 m
    ankylosaurus: { boost: 1.725 },         // 7 m -> 12,1 m
    'triceratops-skull': { boost: 2.5 },    // 2 m -> 5 m
    'trex-tooth': { boost: 1.5 },           // 30 cm -> 45 cm
    pteranodon: { lift: 3.2 },              // sải cánh 6 m, kích thước thật, bay trên cột
    quetzalcoatlus: { boost: 2, ground: true }, // sải cánh 10 m -> 20 m, đứng trên bệ
  },
  8: {
    ammonite: { boost: 8 },                 // 30 cm -> 2,4 m (mô hình cúc đá khổng lồ đứng)
    ichthyosaurus: { boost: 3.75, lift: 1.4 }, // 08/12 (Nghia): ×1,5 so với trước (×2,5 -> ×3,75) · 2 m -> 7,5 m, "đang bơi"
    plesiosaurus: { boost: 2, lift: 1.4 },  // 3,5 m -> 7 m
    megalodon: { lift: 1 },                 // 15 m, kích thước thật, "đang bơi" (vây lớn: đỉnh ≈ 7,5 m, dưới trần 9 m)
  },
  9: {
    meteorite: { boost: 1.6 },
  },
  10: {
    mammoth: { boost: 2.3 },                // 08/12 (Nghia): ×1,7 so với trước (×1,35 -> ×2,3)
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
