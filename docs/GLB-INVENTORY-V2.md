# Kiểm kê GLB thống nhất (Directive V2.0 · WP-I, báo cáo D)

Một bảng duy nhất cho **72** GLB (71 ban đầu + `04-dimetrodon-skull.glb` Nghia thêm 03/12) trong `assets/`. Bounds đo bằng glTF-Transform (đơn vị file gốc, Y-up) — số liệu thô ở `docs/glb-inventory-bounds.json`.
Danh mục hiện vật trong mã: `REPO_MODELS` (`src/data/exhibits.js`). Display Scale = kích thước trưng bày (m, trục dài; "(cao)" = theo chiều cao), chọn riêng từng hiện vật; "a → b" là giá trị trước/sau V2.0. Scientific Scale = `species.size` khi có số đo (`measure: true`). Va chạm: mọi bệ, tủ và luống cây đều có vật cản điều hướng; không hiện vật nào vượt trần (giới hạn `H − 1,3 m`) hay vượt lòng tủ (1,3 m) theo phép đo `rotundaExhibits()` ngày 03/12.

| GLB | Phân loại | Phòng | Chức năng / id | Bounds (file) | Tam giác | Display Scale | Scientific | Trưng bày | PaleoDex | Reward | Vấn đề |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `assets/architecture/arch.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Vòm cổng sảnh + phòng | 0.79 × 1.00 × 0.22 | 1,842,140 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/architecture/case.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Chưa dùng (tủ kính dựng tham số) | 2.13 × 2.61 × 2.13 | 724 | V5 / tự động | — | Không đặt trong cảnh | — | — | 1 primitive thiếu UV |
| `assets/architecture/coffer.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Giữ file, không đặt (mái vòm procedural) | 24.48 × 12.43 × 24.75 | 331,267 | V5 / tự động | — | Không đặt trong cảnh | — | — | — |
| `assets/architecture/column-base.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Cột modular (ColumnFactory) | 0.17 × 0.07 × 0.18 | 61,176 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/architecture/column-capital.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Cột modular (ColumnFactory) | 0.23 × 0.17 × 0.22 | 515,435 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/architecture/column-full.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Chỉ đối chiếu | 0.23 × 0.68 × 0.22 | 712,419 | V5 / tự động | — | Không đặt trong cảnh | — | — | — |
| `assets/architecture/column-shaft.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Cột modular (ColumnFactory) | 0.14 × 0.44 × 0.14 | 144,028 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/architecture/column.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Fallback | 3.44 × 20.41 × 3.44 | 2,596,044 | V5 / tự động | — | Không đặt trong cảnh | — | — | 25 primitive thiếu UV |
| `assets/architecture/cornice.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Giữ file, không đặt (entablature procedural) | 2.00 × 0.14 × 0.06 | 45,925 | V5 / tự động | — | Không đặt trong cảnh | — | — | 1 primitive thiếu UV |
| `assets/architecture/film-camera.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Chưa đặt (phòng dùng máy quay dựng tham số V5) | 0.84 × 1.76 × 0.47 | 443,084 | V5 / tự động | — | Không đặt trong cảnh | — | — | — |
| `assets/architecture/floor-uplight.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Đèn hắt sàn sảnh (hình dáng; ánh sáng lập trình) | 0.41 × 1.09 × 0.84 | 1,260 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/architecture/main-door.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Cửa gỗ cổng | 2.12 × 2.67 × 0.11 | 6,408 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/architecture/paleo-fieldbook.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Chưa đặt (đề xuất: đặt trên bàn nghiên cứu) | 0.40 × 0.19 × 0.42 | 5,432 | V5 / tự động | — | Không đặt trong cảnh | — | — | — |
| `assets/architecture/research-desk.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Chưa đặt (bàn dựng tham số V5; GLB lệch gốc toạ độ, cao 7,9 đơn vị) | 7.32 × 7.94 × 8.40 | 56,514 | V5 / tự động | — | Không đặt trong cảnh | — | — | 1 primitive thiếu UV |
| `assets/architecture/track-spot.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Đèn ray sảnh (hình dáng; ánh sáng lập trình) | 0.24 × 0.38 × 0.20 | 276 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/architecture/wall-sconce.glb` | Kiến trúc / đạo cụ | Sảnh + phòng | Đèn tường sảnh (hình dáng; ánh sáng lập trình) | 4.57 × 4.82 × 2.44 | 59,986 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/exhibits/01/anomalocaris-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 01 | anomalocaris-fossil | 0.68 × 1.00 × 0.07 | 4,722,100 | V5 / tự động | — | Đang dùng | life/fossil/wall | — | — |
| `assets/exhibits/01/anomalocaris-wall-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 01 | anomalocaris-wall-fossil | 0.51 × 0.71 × 0.10 | 2,721,150 | V5 / tự động | — | Đang dùng | life/fossil/wall | — | — |
| `assets/exhibits/01/anomalocaris.glb` | Mô hình phục dựng sinh vật | Phòng 01 | anomalocaris | 1.27 × 0.42 × 0.75 | 480,992 | 1.2 → 2.4 | 0.7 m | Đang dùng | life/fossil/wall | — | — |
| `assets/exhibits/01/hallucigenia.glb` | Mô hình phục dựng sinh vật | Phòng 01 | hallucigenia | 8.85 × 23.95 × 10.79 | 50,396 | 0.6 → 1.2 | 0.035 m | Đang dùng | life | — | — |
| `assets/exhibits/01/opabinia.glb` | Mô hình phục dựng sinh vật | Phòng 01 | opabinia | 2.69 × 2.35 × 9.15 | 344,064 | 0.8 → 1.4 | 0.07 m | Đang dùng | life | — | — |
| `assets/exhibits/01/trilobite-wall-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 01 | trilobite-wall-fossil | 0.78 × 1.00 × 0.16 | 4,842,560 | V5 / tự động | — | Đang dùng | fossil/wall | — | — |
| `assets/exhibits/01/trilobite.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 01 | trilobite | 60.14 × 47.94 × 21.42 | 284,878 | 0.9 → 1.4 | 0.2 m | Đang dùng | fossil/wall | — | — |
| `assets/exhibits/02/acanthostega.glb` | Mô hình phục dựng sinh vật | Phòng 02 | acanthostega | 0.48 × 0.23 × 1.00 | 4,995,900 | 0.6 → 1.3 | 0.6 m | Đang dùng | life | — | — |
| `assets/exhibits/02/dunkleosteus-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 02 | dunkleosteus-fossil | 1.00 × 0.76 × 0.53 | 4,965,436 | 0.62 → 0.95 | — | Đang dùng | life/fossil | — | — |
| `assets/exhibits/02/dunkleosteus.glb` | Mô hình phục dựng sinh vật | Phòng 02 | dunkleosteus | 1.00 × 0.33 × 0.41 | 4,757,234 | V5 / tự động | — | Đang dùng | life/fossil | — | — |
| `assets/exhibits/02/tiktaalik.glb` | Mô hình phục dựng sinh vật | Phòng 02 | tiktaalik | 7.88 × 3.25 × 24.59 | 60,444 | V5 / tự động | 2.5 m | Đang dùng | life | — | — |
| `assets/exhibits/03/arthropleura-wall-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 03 | arthropleura-wall-fossil | 1.00 × 0.59 × 0.08 | 1,966,454 | V5 / tự động | — | Đang dùng | life/wall | — | — |
| `assets/exhibits/03/arthropleura.glb` | Mô hình phục dựng sinh vật | Phòng 03 | arthropleura | 0.13 × 0.06 × 0.70 | 312,496 | 2 → 2.6 | 2 m | Đang dùng | life/wall | — | — |
| `assets/exhibits/03/coal-specimen.glb` | Mô hình mẫu đá / địa tầng | Phòng 03 | coal-specimen | 1.00 × 0.84 × 0.96 | 981,582 | 0.5 → 0.7 | — | Đang dùng | specimen | — | — |
| `assets/exhibits/03/fern-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 03 | fern-fossil | 3.80 × 0.86 × 3.71 | 817,922 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/exhibits/03/lepidodendron-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 03 | lepidodendron-fossil | 2.81 × 1.04 × 0.24 | 128,884 | 0.62 → 0.95 | — | Đang dùng | life/fossil | — | — |
| `assets/exhibits/03/lepidodendron.glb` | Mô hình phục dựng sinh vật | Phòng 03 | lepidodendron, lepidodendron-grove-a, lepidodendron-grove-b | 0.73 × 1.00 × 0.69 | 4,795,780 | 4.2 → 5.6 (cao); 6.4 (cao); 4.8 (cao) | — | Đang dùng | life/fossil | — | — |
| `assets/exhibits/03/meganeura-wall-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 03 | meganeura-wall-fossil | 1.00 × 0.74 × 0.24 | 1,978,306 | V5 / tự động | — | Đang dùng | life/wall | — | — |
| `assets/exhibits/03/meganeura.glb` | Mô hình phục dựng sinh vật | Phòng 03 | meganeura | 0.01 × 0.00 × 0.01 | 51,530 | 0.65 → 1.4 | — | Đang dùng | life/wall | — | — |
| `assets/exhibits/04/dimetrodon-skeleton.glb` | Mô hình bộ xương phục dựng | Phòng 04 | dimetrodon-skeleton | 1.00 × 0.59 × 0.37 | 4,822,582 | V5 / tự động | 3.5 m | Đang dùng | life/skeleton/skull | — | — |
| `assets/exhibits/04/dimetrodon.glb` | Mô hình phục dựng sinh vật | Phòng 04 | dimetrodon | 0.14 × 0.19 × 0.45 | 19,879 | V5 / tự động | 3.5 m | Đang dùng | life/skeleton/skull | — | — |
| `assets/exhibits/04/edaphosaurus.glb` | Mô hình phục dựng sinh vật | Phòng 04 | edaphosaurus | 1.00 × 0.50 × 0.37 | 4,732,632 | V5 / tự động | 3 m | Đang dùng | life | — | — |
| `assets/exhibits/04/glossopteris-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 04 | glossopteris-fossil | 1.00 × 0.71 × 0.45 | 4,781,036 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/exhibits/04/inostrancevia.glb` | Mô hình phục dựng sinh vật | Phòng 04 | inostrancevia | 1.00 × 0.44 × 0.34 | 1,916,060 | V5 / tự động | 3.5 m | Đang dùng | life | — | — |
| `assets/exhibits/04/lystrosaurus.glb` | Mô hình phục dựng sinh vật | Phòng 04 | lystrosaurus | 0.01 × 0.01 × 0.03 | 31,996 | 1 → 1.5 | 1 m | Đang dùng | life | — | — |
| `assets/exhibits/05/coelophysis.glb` | Mô hình phục dựng sinh vật | Phòng 05 | coelophysis | 1.00 × 0.49 × 0.54 | 4,765,078 | V5 / tự động | 3 m | Đang dùng | life | — | — |
| `assets/exhibits/05/early-dino-track.glb` | Mô hình hóa thạch dấu vết | Phòng 05 | early-dino-track | 38.98 × 6.11 × 37.52 | 1,202,466 | 0.62 → 1 | — | Đang dùng | specimen | — | — |
| `assets/exhibits/05/plateosaurus-skeleton.glb` | Mô hình bộ xương phục dựng | Phòng 05 | plateosaurus-skeleton | 8.38 × 4.99 × 8.89 | 249,357 | V5 / tự động | 7 m | Đang dùng | life/skeleton | — | — |
| `assets/exhibits/05/plateosaurus.glb` | Mô hình phục dựng sinh vật | Phòng 05 | plateosaurus | 0.70 × 6.02 × 1.73 | 52,350 | V5 / tự động | 7 m | Đang dùng | life/skeleton | — | — |
| `assets/exhibits/06/archaeopteryx-fossil.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 06 | archaeopteryx-fossil | 45.04 × 57.59 × 3.10 | 922,922 | 0.62 | — | Không nạp (lỗi tài nguyên) | life | — | Không có texture và UV (12/12 primitive), vật liệu specular-glossiness: hiển thị thành tấm trắng. Cần xuất lại; tủ để trống.; 12 primitive thiếu UV |
| `assets/exhibits/06/archaeopteryx.glb` | Mô hình phục dựng sinh vật | Phòng 06 | archaeopteryx | 2.13 × 0.96 × 2.21 | 24,118 | 0.5 → 1 | 0.5 m | Đang dùng | life | — | — |
| `assets/exhibits/06/brachiosaurus.glb` | Mô hình phục dựng sinh vật | Phòng 06 | brachiosaurus | 99.55 × 55.90 × 14.86 | 18,356 | V5 / tự động | 18 m | Đang dùng | life/skeleton | — | — |
| `assets/exhibits/06/ceratosaurus.glb` | Mô hình phục dựng sinh vật | Phòng 06 | ceratosaurus | 4.55 × 11.35 × 36.99 | 17,466 | V5 / tự động | 6 m | Đang dùng | life | — | — |
| `assets/exhibits/06/stegosaurus.glb` | Mô hình phục dựng sinh vật | Phòng 06 | stegosaurus | 42.40 × 17.19 × 5.96 | 13,778 | V5 / tự động | 9 m | Đang dùng | life | — | — |
| `assets/exhibits/07/ankylosaurus.glb` | Mô hình phục dựng sinh vật | Phòng 07 | ankylosaurus | 2.04 × 2.15 × 7.37 | 58,600 | V5 / tự động | 7 m | Đang dùng | life | — | — |
| `assets/exhibits/07/trex-skeleton.glb` | Mô hình bộ xương phục dựng | Phòng 07 | trex-skeleton | 70.47 × 21.16 × 10.94 | 96,616 | V5 / tự động | 12 m | Đang dùng | life/skeleton/tooth | Legacy of Life | 1 primitive thiếu UV |
| `assets/exhibits/07/trex-tooth.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 07 | trex-tooth | 119.35 × 55.92 × 42.47 | 767,632 | 0.45 → 0.62 | — | Đang dùng | fossil | — | — |
| `assets/exhibits/07/trex.glb` | Mô hình phục dựng sinh vật | Phòng 07 | trex | 94.25 × 154.15 × 522.88 | 45,126 | V5 / tự động | 12 m | Đang dùng | life/skeleton/tooth | — | — |
| `assets/exhibits/07/triceratops.glb` | Mô hình phục dựng sinh vật | Phòng 07 | triceratops | 1.92 × 3.38 × 8.17 | 40,224 | V5 / tự động | 9 m | Đang dùng | life | — | — |
| `assets/exhibits/08/ammonite.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 08 | ammonite | 0.06 × 0.04 × 0.04 | 299,982 | 0.9 → 1.2 | — | Đang dùng | fossil | — | — |
| `assets/exhibits/08/mosasaurus-skeleton.glb` | Mô hình bộ xương phục dựng | Phòng 08 | mosasaurus-skeleton | 1.00 × 0.26 × 0.46 | 4,939,116 | V5 / tự động | 12 m | Đang dùng | skeleton | — | — |
| `assets/exhibits/09/kpg-layer.glb` | Mô hình mẫu đá / địa tầng | Phòng 09 | kpg-layer | 0.80 × 1.00 × 0.28 | 4,959,124 | V5 / tự động | — | Đang dùng | specimen | — | — |
| `assets/exhibits/09/meteorite.glb` | Mẫu thiên thạch đại diện (không phải mảnh Chicxulub) | Phòng 09 | meteorite | 318.79 × 403.02 × 145.06 | 200,000 | 1 → 1.8 | — | Đang dùng | specimen | — | — |
| `assets/exhibits/10/mammoth-skeleton.glb` | Mô hình bộ xương phục dựng | Phòng 10 | mammoth-skeleton | 1.00 × 0.58 × 0.28 | 4,785,494 | V5 / tự động | — | Đang dùng | life/skeleton/tusk | — | — |
| `assets/exhibits/10/mammoth-tusk.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 10 | mammoth-tusk | 929.06 × 372.87 × 538.44 | 187,746 | 0.62 → 1.1 | — | Đang dùng | fossil | — | 2 primitive thiếu UV |
| `assets/exhibits/10/mammoth.glb` | Mô hình phục dựng sinh vật | Phòng 10 | mammoth | 5.80 × 3.06 × 1.44 | 8,685 | V5 / tự động | — | Đang dùng | life/skeleton/tusk | — | — |
| `assets/exhibits/11/hominin-skull.glb` | Mô hình hóa thạch (không phải mẫu thật) | Phòng 11 | hominin-skull | 1391.82 × 206.22 × 228.90 | 1,601,259 | 2.15 | — | Đang dùng | — | — | 86 primitive thiếu UV |
| `assets/exhibits/11/homo-erectus-bust.glb` | Mô hình hộp sọ và chân dung phục dựng (mô mềm là giả định) | Phòng 11 | homo-erectus-bust | 1.00 × 0.57 × 0.36 | 4,837,738 | 0.62 (cao) | — | Đang dùng | life/skull/bust | — | — |
| `assets/exhibits/11/homo-erectus.glb` | Mô hình phục dựng sinh vật | Phòng 11 | homo-erectus | 0.41 × 1.00 × 0.22 | 4,961,204 | 1.6 (cao) | — | Đang dùng | life/skull/bust | — | — |
| `assets/exhibits/11/homo-sapiens-bust.glb` | Mô hình hộp sọ và chân dung phục dựng (mô mềm là giả định) | Phòng 11 | homo-sapiens-bust | 1.00 × 0.59 × 0.42 | 4,860,614 | 0.62 (cao) | — | Đang dùng | life/skull/bust | — | — |
| `assets/exhibits/11/homo-sapiens.glb` | Mô hình phục dựng sinh vật | Phòng 11 | homo-sapiens | 0.34 × 1.00 × 0.19 | 4,852,080 | 1.7 (cao) | — | Đang dùng | life/skull/bust | — | — |
| `assets/exhibits/11/stone-tool.glb` | Mô hình công cụ đá | Phòng 11 | stone-tool | 25.54 × 59.07 × 15.17 | 83,142 | 0.3 → 0.42 | — | Đang dùng | specimen | — | — |
| `assets/models/human-reference.glb` | Tham chiếu | Studio so sánh / PaleoDex | human-reference | 0.30 × 0.98 × 0.25 | 4,854,628 | V5 / tự động | — | Đang dùng | — | — | — |
| `assets/rewards/04-dimetrodon-skull.glb` | Phần thưởng | Phòng 04 + kỷ vật 04 | dimetrodon-skull | 0.60 × 0.69 × 1.00 | 4,666,534 | 0.9 | — | Đang dùng | life/skeleton/skull | — | — |
| `assets/rewards/trex-skeleton-grouped.glb` | Phần thưởng | Legacy (không dùng) | — | 5.44 × 3.43 × 8.20 | 250,240 | V5 / tự động | — | Không dùng | — | — | Đã loại theo quyết định, không khôi phục |
| `assets/skeletons/brachiosaurus-skeleton.glb` | Bộ xương | Sảnh 00 (trung tâm) | brachiosaurus-skeleton | 0.98 × 1.00 × 0.27 | 4,737,402 | ×1.8 (chốt) | 18 m | Đang dùng | life/skeleton | — | — |
