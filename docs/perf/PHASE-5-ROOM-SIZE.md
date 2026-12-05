# Giai đoạn 5 · Kích thước phòng (11 phòng)

Ngày 04/12/2026. Đây là điểm dừng ⏸ của brief: ảnh trước/sau phòng 01, 06, 07, chờ duyệt rồi mới làm 8 phòng còn lại.

## Phát hiện chính: số "64 m" trong brief là đơn vị cảnh, không phải mét

Hình học phòng dựng bằng đơn vị cảnh, trong đó 1 m thật = 1,364 đơn vị (mốc cửa 3,0 đơn vị ≙ 2,2 m, quyết định 03/12). Con số "≈ 64 × 63 m, tường 16 m, vòm 32 m" là phòng 06 tính bằng đơn vị cảnh. Quy ra mét thật:

| Phòng | Trước (mét thật) | roomConfig | Sau |
|---|---|---|---|
| 01 | 25 × 26 m, tường 6,6 m, trần phẳng | 22 × 26, tường 7, vòm 10 | 22 × 26 m, tường 7 m, vòm 10 m |
| 06 | 47 × 44 m, tường 11,7 m, vòm 23,5 m | 40 × 42, tường 12, vòm 19 | **40 × 48 m**, tường 12 m, **vòm 27 m** |
| 07 | 38 × 35 m, tường 8,8 m, trần phẳng | 36 × 38, tường 10, vòm 15 | 36 × **40** m, tường 10 m, vòm 15 m |

Vì vậy các phòng vốn đã gần đúng roomConfig. Cảm giác "khủng long như đồ chơi, sàn trống" chủ yếu đến từ camera: FOV dọc 68° (ngang ≈ 100°) và điểm vào cách hiện vật chính ≈ 23–30 m. Phần đó thuộc Giai đoạn 6 (FOV 48°, điểm vào cách 9–12 m).

## Đã làm

- `src/data/roomDims.js`: kích thước phòng lấy từ `roomConfig` (mét × WORLD_SCALE). Bộ số V5 giữ nguyên trong `LEGACY_GALLERY_DIMS`; `?roomsize=0` quay về bộ cũ.
- Mọi phòng đã chuyển có mái vòm khi `domeTop > wallHeight`. Phòng 01 và 07 trước đây trần phẳng, giờ có vòm. Tranh tường, cột, đèn, giếng trời, cửa và bản đồ mini đều dựng theo kích thước phòng, nên tự co giãn theo.
- **Hai chỗ lệch roomConfig (có lý do, ghi trong `ROOM_FIT`):**
  - Phòng 06, đỉnh vòm 27 m thay vì 19 m. roomConfig giả định Brachiosaurus cao ≈ 13 m, nhưng 04/12 đã chốt bộ xương dài 22 m giữ cổ dựng, cao 22,9 m. Theo quy tắc của chính roomConfig (trần ≥ hiện vật + 3–4 m), vòm phải cao 27 m. Bộ xương giờ đủ 22 m, không còn bị vòm thu nhỏ ×0,90.
  - Phòng 06 sâu 48 m, phòng 07 sâu 40 m. Brachiosaurus phục dựng dài 26 m và bộ xương T. rex dài 15,4 m được đặt dọc lối giữa, cần đủ chỗ cho lối 3 m ở hai đầu.
- **Bố trí lại hiện vật** (`ROOM_LAYOUT`, tính bằng mét):
  - Hiện vật lớn đứng dọc hai bên lối giữa rộng 5–7 m, đầu quay ra cửa, nhìn thẳng tới hiện vật chính ở hậu cung.
  - Phòng 06: Brachiosaurus phục dựng ở bên trái, Stegosaurus và Ceratosaurus ở bên phải.
  - Phòng 07: bộ xương T. rex ở bên trái, Triceratops và Ankylosaurus ở bên phải.
  - Phòng 01: các mẫu nhỏ đứng thành đảo cách nhau ≥ 3 m.
- **Audit mặt bằng** (`npm run audit:exhibits`), kiểm tra:
  - hiện vật nằm trong tường và dưới trần/vòm;
  - lối giữa các đảo trưng bày ≥ 3 m, và giữa đảo với vật sát tường ≥ 1,5 m.

  Ở phòng đã chuyển, vi phạm tính là lỗi. Ở phòng chưa chuyển, chỉ ghi cảnh báo.

## Kết quả đo (Chromium headless + SwiftShader, bản build production)

- Audit phòng 01, 06, 07: **0 lỗi**. Lối hẹp nhất giữa hai đảo trưng bày ≥ 3 m.
- Trước khi sửa, khi đo theo cùng tiêu chí:
  - Brachiosaurus phục dựng xuyên tường trái;
  - bộ xương T. rex chạm tường;
  - có lối giữa hai bệ hẹp dưới 0,6 m, có chỗ hai bệ chồng lên nhau.
- `tools/tests/phase5-rooms.cjs`: 18/18 PASS. Bộ này kiểm tra kích thước theo roomConfig, không hiện vật nào bị thu nhỏ vì trần, mọi hiện vật nằm trong tường, bản đồ mini, đặt dọc lối giữa, phòng 02 giữ nguyên, và `?roomsize=0`.
- Ảnh: `docs/perf/phase-5/truoc-sau.jpg`, `before/`, `after/`. Góc chụp từ cửa, camera hiện tại (chưa đổi FOV).

## Rủi ro và cách quay lại

- Quay lại: thêm `?roomsize=0` vào URL, hoặc đặt `PHASE5_ROOMS = []` trong `src/data/roomDims.js`.
- Phòng 01 chỉ có mẫu nhỏ kích thước thật (20–38 cm), nên vẫn trông trống. Đây là nội dung phòng, không phải kích thước; gợi ý xử lý ở Giai đoạn 7 (tủ kính, vật tham chiếu).
- Bệ của Pteranodon, Quetzalcoatlus (phòng 07) và Rhamphorhynchus (phòng 06) vẫn trống vì chưa có GLB.
- Hướng đầu con vật (yaw ±90°) chọn theo từng GLB, dựa trên ảnh chụp.

## Phần 2 · 8 phòng còn lại (05/12)

Nghia nhận xét 04/12 "nhiều phòng quá rộng so với số lượng hiện vật", nên kích thước 8 phòng này thu theo số và cỡ hiện vật, ghi lý do trong `ROOM_FIT`:

| Phòng | Trước (V5, mét thật) | Sau | Lý do |
|---|---|---|---|
| 02 | 26,4 × 26,4 m, tường 6,6 m, trần phẳng | 22 × 24 m, tường 7 m, vòm 10 m | Dunkleosteus + 2 mẫu nhỏ + 3 tủ |
| 03 | 26,4 × 26,4 m, tường 10,3 m, trần phẳng | 28 × 28 m, tường 10 m, vòm 14 m | 3 cây Lepidodendron cao 9,3 m, tán ≈ 6,7 m không chạm tường |
| 04 | 29,4 × 28,6 m, tường 7,3 m | 26 × 28 m, tường 8 m, vòm 12 m | 5 con vật Permi + tủ |
| 05 | 32,2 × 30,8 m, tường 8,1 m | 26 × 30 m, tường 8 m, vòm 12 m | Plateosaurus đặt dọc lối giữa |
| 08 | 32,2 × 30 m, tường 8,1 m | 30 × 34 m, tường 9 m, vòm 14 m | bộ xương Mosasaurus ×1,5 dài 18 m ở hậu cung; 4 bệ chờ GLB |
| 09 | 23,4 × 24,9 m, tường 6,6 m | 20 × 22 m, tường 8 m, vòm 12 m | chỉ 2 hiện vật + 1 tủ tường |
| 10 | 29,4 × 28,6 m, tường 7,3 m | 26 × 28 m, tường 8 m, vòm 12 m | voi ma mút đặt dọc lối giữa |
| 11 | 25 × 25,7 m, tường 6,6 m | 22 × 24 m, tường 7 m, vòm 10 m | chủ yếu hộp sọ, tượng bán thân |

- `ROOM_LAYOUT` cho phòng 03, 04, 05, 08, 10: hiện vật lớn hai bên lối giữa 5–10 m. Phòng 02, 09, 11 giữ bố cục chung (đã đạt audit).
- Bộ xương Mosasaurus căn theo hộp bao (`bboxCenter`), không theo vây. Trước đây căn theo vây làm bộ xương lệch 2,4 m sang phải và chạm vách hậu cung.
- Cây Lepidodendron ở góc (`lepidodendron-grove-a/b`) đặt theo `ROOM_LAYOUT`. Cây trên bệ dùng bệ 5 m (`w`), không kéo bệ dài theo chiều cao cây.
- Audit bỏ qua kiểm tra "lơ lửng" cho ảnh hóa thạch treo trong tủ tường (`wallImage`).

Kết quả: audit 8 phòng 0 lỗi; `tools/tests/phase5-rooms.cjs` 61/61 PASS (11 phòng, thêm kiểm tra FOV 48° và điểm vào thấy trọn hiện vật chính). Ảnh từ cửa, trước/sau: `docs/perf/phase-5/8-phong-a.jpg`, `8-phong-b.jpg`.

Còn trống vì chưa có GLB: phòng 08 (Mosasaurus phục dựng, Ichthyosaurus, Plesiosaurus, Megalodon), phòng 09 (hố Chicxulub, trứng khủng long), phòng 10 (Smilodon, tê giác lông mượt), phòng 02 (thực vật trên cạn), phòng 04 (ranh giới Permi).
