/**
 * Giai đoạn 6 · Camera theo mắt người (cameraConfig trong src/data/realScale.js). 05/12 Nghia chọn phương án C.
 * - Phòng trưng bày: FOV dọc 48° (màn hình dọc 60°), tự giảm để FOV ngang ≤ 85°.
 * - Điểm vào phòng: đứng trên lối giữa, cách hiện vật chính ≥ 9 m, lùi thêm nếu cần để thấy trọn chiều cao và bề ngang hiện vật
 *   (lề 8 %), ngước lên theo tâm hiện vật (không chúc xuống).
 * - Sảnh: FOV vừa đủ để thấy trọn Brachiosaurus từ điểm vào (giới hạn 70°).
 * `?fov=` (40–75) vẫn ghi đè để so sánh.
 */
import { cameraConfig } from '../data/realScale.js';

const D2R = Math.PI / 180;

/** FOV dọc (độ) cho phòng trưng bày theo tỉ lệ khung hình. */
export function galleryFov(aspect) {
  const a = Math.max(0.2, aspect || 1);
  const v = a < 1 ? cameraConfig.vFovPortrait : cameraConfig.vFovDesktop;
  const cap = (2 * Math.atan(Math.tan((cameraConfig.maxHFov * D2R) / 2) / a)) / D2R;
  return Math.min(v, cap);
}

/** Góc dọc (rad) mà khối [bot, top] chiếm khi nhìn từ mắt ở độ cao eyeY, cách d. */
const span = (top, bot, eyeY, d) => Math.atan((top - eyeY) / d) + Math.atan((eyeY - bot) / d);

/**
 * Điểm vào phòng thấy trọn hiện vật chính.
 * @param {{top:number,bot:number,cz:number,eyeY:number,fovDeg:number,unit:number,zMax:number,halfW?:number,aspect?:number,margin?:number}} o
 *   halfW: nửa bề ngang hiện vật tính từ trục nhìn (x = 0); aspect: tỉ lệ khung hình để tính FOV ngang.
 *   top/bot: đỉnh/đáy hiện vật (đơn vị cảnh); cz: tâm hiện vật theo z; unit: số đơn vị cảnh mỗi mét.
 * @returns {{z:number, pitch:number, d_m:number, fits:boolean}}
 */
export function fitSpawn({ top, bot, cz, eyeY, fovDeg, unit, zMax, halfW = 0, aspect = 16 / 9, margin = 0.08 }) {
  const avail = fovDeg * D2R * (1 - 2 * margin);
  const hAvail = 2 * Math.atan(Math.tan((fovDeg * D2R) / 2) * aspect) * (1 - 2 * margin);
  const ok = (d) => span(top, bot, eyeY, d) <= avail && 2 * Math.atan(halfW / d) <= hAvail;
  // hiện vật chính nhỏ (vd. phòng 01, mẫu ≤ 2 m) thì đứng gần hơn mốc 9 m: 2,5 × kích thước lớn nhất, tối thiểu 3 m
  const size = Math.max(top - bot, 2 * halfW) / unit;
  const minD = Math.min(cameraConfig.spawnDistance[0], Math.max(3, size * 2.5)) * unit;
  const maxD = Math.max(minD, zMax - cz);
  let d = minD;
  while (d < maxD && !ok(d)) d += 0.25 * unit;
  d = Math.min(d, maxD);
  const up = Math.atan((top - eyeY) / d), down = Math.atan((eyeY - bot) / d);
  const fits = ok(d);
  // tâm khung = tâm hiện vật; nếu không vừa thì ưu tiên thấy đầu (đỉnh sát mép trên)
  let pitch = fits ? (up - down) / 2 : up - (fovDeg * D2R) / 2 * (1 - margin);
  pitch = Math.max(pitch, 0);
  return { z: cz + d, pitch, d_m: +(d / unit).toFixed(2), fits };
}

/** FOV sảnh: vừa đủ thấy trọn khối cao `top` (m) từ khoảng cách `d` (m), mắt `eyeY`. */
export function hallFov({ top, eyeY, d, margin = 0.08 }) {
  const need = span(top, 0, eyeY, d) / (1 - 2 * margin) / D2R;
  return Math.min(70, Math.max(cameraConfig.vFovDesktop, need));
}
