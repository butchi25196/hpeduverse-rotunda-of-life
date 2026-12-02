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
export const MEMENTO_MODELS = [null, 'trilobite', null, 'fern-fossil', null, 'early-dino-track', 'archaeopteryx-fossil', 'trex-tooth', 'ammonite', 'kpg-layer', 'mammoth-tusk', 'stone-tool'];
