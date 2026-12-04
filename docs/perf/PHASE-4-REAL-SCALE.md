# Giai đoạn 4 · Tỷ lệ thật, hướng đặt, giá đỡ

Ngày 04/12/2026. Hướng đã chốt: **"theo realScale.js cho tất cả"**, với tiêu chí của Nghia là "cảm nhận thị giác thật hoành tráng bằng mọi cách".

## Kết quả

| | Trước (đo lại sau PR 5) | Sau |
|---|---|---|
| `npm run audit:exhibits` | 67 mô hình, **64 lỗi** | 72 mô hình, **0 lỗi** (1 mục chờ Giai đoạn 5, xem dưới) |
| T. rex phòng 07 | dài 25,2 m (×1,08 × pilot ×2,0) | 15,4 m = 12,3 m × trưng bày ×1,25 |
| Anomalocaris / Hallucigenia | 2,6 m / 1,3 m | 0,38 m / 3,5 cm × 6 (nhãn "Mô hình phóng to ×6") |
| Bọ ba thùy, dấu chân, cúc đá ở sảnh | đều rộng 0,79 m (co theo tủ) | 20 / 35 / 30 cm, đặt đúng tư thế |
| Phiến hóa thạch (Glossopteris, Lepidodendron, lá) | dựng đứng 90°, không giá | nằm trên giá nghiêng 22° có gờ đỡ |
| Ngà voi ma mút | 1,17 m trong tủ | 2,6 m trên bệ mở, hai giá chữ U |
| Răng T. rex, công cụ đá | nghiêng, dựng đứng | nằm ngang trên chốt / đế mica |
| Giá đỡ | không có | khung thép bộ xương, đế mica, giá nghiêng, chốt, giá chữ U, bóng tiếp xúc dưới mọi hiện vật |

## Cách làm

- `src/scene/normalizeExhibit.js` là hàm chung. Nó đọc `realScale[id]`, rồi:
  - xoay theo `pose` (PCA cộng quét hướng, chọn hộp bao mỏng nhất cho phiến hoặc mẫu nằm);
  - tính `scale = realSize × boost / số đo theo axis × WORLD_SCALE`, chỉ nhân một lần;
  - chặn `maxHeight`, nghiêng giá 22°;
  - đặt đáy chạm mặt đỡ cộng độ nâng của giá đỡ;
  - căn bộ xương theo bàn chân, dựng giá đỡ theo `mount`, thêm bóng tiếp xúc.
- Với mục có trong realScale, các hệ số sau **không còn áp**: `DISPLAY_GRANDEUR` 1,08, `REPO_MODELS.size`, `displaySizes`, pilot ×2,0, cỡ tủ cố định 0,85/0,6. Mục chưa có số đo giữ cách cũ.
- **Chế độ trưng bày** (`grandeurConfig.showcaseMode`, bật mặc định theo tiêu chí hoành tráng):
  - Khủng long lớn (boost = `BIG_ANIMAL_BOOST`) hiển thị ×1,25. Biển tên ghi "Kích thước thật: dài 12,3 m · Trưng bày ×1,25".
  - URL `?showcase=0` cho chế độ học tập, đúng `realScale.boost` (×1,1).
- Biển tên, thẻ tủ và PaleoDex (so sánh người 1,80 m) dùng chung `realSize`.
- Bộ xương chưa có mục riêng (mosasaurus-skeleton) dùng số đo của chính loài đó, với khung thép.
- Hộp sọ tách từ `hominin-skull.glb`:
  - phòng 11: 7 hominin;
  - sảnh: 3 hominin;
  - Thrinaxodon ở phòng 04;
  - Morganucodon ở phòng 05, phóng ×3 có nhãn vì chỉ dài 3,1 cm;
  - Notharctus, Aegyptopithecus, Proconsul ở phòng 10.

## Còn lại / chờ quyết định

- **Brachiosaurus phòng 06**: realScale 22 m, nhưng vòm phòng chỉ đủ khoảng 0,9×. `fitCeiling` thu nhỏ để không xuyên vòm, và audit ghi mục này là "chờ Giai đoạn 5" (nâng vòm hoặc theo `roomConfig`). Mục này không bị đếm thành lỗi.
- Phòng hiện vẫn rộng khoảng 64 m, nên hiện vật kích thước thật trông nhỏ hơn trước. Giai đoạn 5 (thu phòng) và Giai đoạn 6 (camera mắt 1,6 m, FOV 48°) mới tạo phần lớn cảm giác hoành tráng, theo đúng thứ tự trong `grandeurConfig`.
- Giá đỡ dựng bằng hình học đơn giản, dùng chung vật liệu và hình. Brief nhắc InstancedMesh; số lượng giá đỡ mỗi phòng nhỏ (≤ 12), nên mình chưa gộp instancing.
- Đo bằng hộp bao trên SwiftShader. Chưa kiểm tra trên GPU thật.

## Mục 4.6 · Hiện vật chưa có số đo (cần bạn bổ sung, mình không tự điền)

**Có mô hình đang hiển thị nhưng không có trong realScale.js** (giữ cách đặt cũ):
mammoth, mammoth-skeleton, homo-erectus, homo-sapiens (2 tượng toàn thân), homo-erectus-bust, homo-sapiens-bust, meteorite, kpg-layer, lepidodendron (cây) và lepidodendron-grove-a/b, dimetrodon-skull, dunkleosteus-fossil, anomalocaris-fossil, các phiến treo tường (anomalocaris/trilobite/arthropleura/meganeura-wall-fossil).

**`species.js` còn size = 1, chưa đo** (chưa có trong realScale):
land-plants, lepidodendron, permi-boundary, pteranodon, quetzalcoatlus, megalodon, meteorite, kpg-layer, chicxulub, dino-eggs, mammoth, smilodon, woolly-rhino, homo-erectus, homo-sapiens.

**Có trong realScale nhưng realScale tự ghi "cần xác minh"**: dunkleosteus (6 m).

## Kiểm thử (bản build production, Chromium headless + SwiftShader)

- `npm run audit:exhibits`: 0 lỗi. JSON ở `docs/audit/exhibits-audit.json`, ảnh ở `docs/audit/exhibits/`.
- `tools/perf/exhibit-closeups.cjs`: ảnh cận cảnh từng hiện vật, ở `docs/perf/phase-4/closeups/`.
- Các bộ test: xem PR. Mình đã sửa những kiểm tra cũ ghi quyết định tỉ lệ đã bị thay (×2,0 pilot, ×1,08, cỡ tủ cố định, T. rex 12 m) cho khớp quyết định 04/12.
