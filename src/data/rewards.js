// Trích nguyên văn từ Prototype V5: Legacy of Life (12 hiện vật) và 12 nhóm xương T. rex.
export const rewards=["Bản đồ Dòng thời gian", "Hóa thạch bọ ba thùy", "Hóa thạch Tiktaalik", "Lá hóa thạch", "Hộp sọ Dimetrodon", "Dấu chân khủng long cổ", "Hóa thạch Archaeopteryx", "Răng T. rex", "Hóa thạch cúc đá", "Mẫu địa tầng K–Pg", "Ngà voi ma mút", "Công cụ đá"];
export const partNames=["PART_01_PELVIS", "PART_02_LEFT_LEG", "PART_03_RIGHT_LEG", "PART_04_DORSAL_SPINE", "PART_05_RIB_CAGE", "PART_06_SHOULDER_GIRDLE", "PART_07_NECK", "PART_08_SKULL", "PART_09_MANDIBLE", "PART_10_FORELIMBS", "PART_11_TAIL_PROXIMAL", "PART_12_TAIL_DISTAL"];
// 02/12/2026 (Master Directive 11): bỏ GLB nhóm PART_xx; mảnh i (1..12) gắn với không gian i−1 (00..11) và một ảnh WebP.
// Thứ tự nhãn đổi theo bảng mới (mảnh 01 = hộp sọ ↔ sảnh 00). Tiến độ lưu theo không gian nên không mất dữ liệu cũ.
export const partLabels=["Hộp sọ", "Hàm dưới", "Đốt sống cổ", "Đốt sống lưng", "Lồng ngực", "Đai vai", "Chi trước trái", "Chi trước phải", "Khung chậu", "Chi sau trái", "Chi sau phải", "Xương đuôi"];


const PART_KEYS = ['skull', 'mandible', 'neck', 'dorsal-spine', 'rib-cage', 'shoulder-girdle', 'left-arm', 'right-arm', 'pelvis', 'left-leg', 'right-leg', 'tail'];
/** 12 mảnh Legacy of Life: ảnh minh hoạ (không phải ảnh chụp mẫu thật), mở bằng bài giám định của không gian `room`. */
export const TREX_PARTS = PART_KEYS.map((key, i) => ({ n: i + 1, room: i, key, label: partLabels[i], img: `assets/rewards/trex-parts/part-${String(i + 1).padStart(2, '0')}-${key}.webp` }));
/** GLB bộ xương hoàn chỉnh dùng khi phục dựng (không tải GLB trùng nào khác). */
export const TREX_SKELETON = 'assets/exhibits/07/trex-skeleton.glb';
/**
 * Mô hình trưng bày cho 12 kỷ vật trong My Museum: id trong REPO_MODELS (src/data/exhibits.js) hoặc null khi kho chưa có
 * tệp phù hợp (bản đồ dòng thời gian, hóa thạch Tiktaalik, hộp sọ Dimetrodon) hoặc tệp đang chờ xuất lại (phiến Archaeopteryx).
 */
export const MEMENTO_MODELS = [null, 'trilobite', null, 'fern-fossil', 'dimetrodon-skull', 'early-dino-track', 'archaeopteryx-fossil', 'trex-tooth', 'ammonite', 'kpg-layer', 'mammoth-tusk', 'stone-tool'];

// ---------------------------------------------------------------------------------------------
// V2.0 mục 7/32/34/35 — MỘT nguồn quy tắc cho tiến độ và phần thưởng. Mọi giao diện (HUD, My Museum Web UI, phòng 3D,
// Legacy of Life, chứng nhận) đọc từ đây + đối tượng `saved` (key 'rotunda-learning-v1-progress'); không lưu số đếm riêng.
//   saved[i] = true  <=> hồ sơ giám định không gian i đạt (≥ 8/10) lần đầu  => kỷ vật i + mảnh xương i+1 mở khóa.
// Giám định lại không trao lại; tham quan phòng KHÔNG tính là đạt.
// ---------------------------------------------------------------------------------------------
/** Số hồ sơ giám định đạt (0..12) — cũng là số kỷ vật và số mảnh xương đã mở khóa. */
export const passedCount = (saved) => Array.from({ length: 12 }, (_, i) => i).filter((i) => saved?.[i]).length;

/** Huy hiệu theo cột mốc 1, 3, 6, 9, 12 hồ sơ đạt (đặc tả Paleo Fieldbook đã thống nhất). */
export const BADGES = [
  { n: 1, id: 'badge-01', name: 'Nhà giám định tập sự', how: 'Đạt hồ sơ giám định đầu tiên.' },
  { n: 3, id: 'badge-03', name: 'Người ghi chép thực địa', how: 'Đạt 3 hồ sơ giám định.' },
  { n: 6, id: 'badge-06', name: 'Nửa dòng thời gian', how: 'Đạt 6 hồ sơ giám định.' },
  { n: 9, id: 'badge-09', name: 'Nhà nghiên cứu cổ sinh', how: 'Đạt 9 hồ sơ giám định.' },
  { n: 12, id: 'badge-12', name: 'Trọn vẹn dòng thời gian', how: 'Đạt cả 12 hồ sơ giám định.' },
];
export const badgesEarned = (n) => BADGES.filter((b) => n >= b.n);

/**
 * Trạng thái Legacy of Life (mục 34): collecting (< 12 mảnh) → ready (đủ 12, chưa phục dựng) → assembling (đang chạy)
 * → complete (đã phục dựng, lưu ở 'rotunda-legacy-v1'). Phục dựng chỉ do người dùng bấm, không tự kích hoạt.
 */
export function legacyPhase(saved, legacy = {}, assembling = false) {
  if (legacy?.reconstructed) return 'complete';
  if (assembling) return 'assembling';
  return passedCount(saved) >= 12 ? 'ready' : 'collecting';
}

/**
 * Quy tắc chứng nhận ĐANG ÁP DỤNG (có từ V5, không tự thêm điều kiện): đạt 12/12 hồ sơ giám định.
 * Phục dựng T. rex là bước trình diễn, KHÔNG phải điều kiện kiến thức — thiếu tài nguyên kỹ thuật không làm mất quyền nhận.
 * Đề xuất bổ sung (chờ người dùng duyệt) ghi ở docs/IMPLEMENTATION-REPORT.md §18.
 */
export const CERTIFICATE_RULE = { passes: 12 };
export function certificateStatus(saved) {
  const n = passedCount(saved), missing = Array.from({ length: 12 }, (_, i) => i).filter((i) => !saved?.[i]);
  return { eligible: n >= CERTIFICATE_RULE.passes, passed: n, missing };
}
