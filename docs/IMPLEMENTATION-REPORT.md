# Báo cáo triển khai — Phase 1A: Sảnh chính Rotunda

Nhánh: `phase-1a/rotunda-hall` · Ngày: 30/11/2026 · Phạm vi: kiểm tra tài nguyên, nền tảng Vite + module, AssetManager, sảnh chính bằng GLB thật, vật liệu PBR và ánh sáng lập trình cho sảnh. **Chưa** nâng cấp 11 phòng (giữ nguyên V5).

## 1. Tóm tắt
- Sảnh Rotunda dựng bằng **9/9 tài nguyên thật** (8 GLB yêu cầu + HDRI): `column`, `arch`, `main-door`, `cornice`, `coffer`, `wall-sconce`, `track-spot`, `brachiosaurus-skeleton`, `museum-neutral.hdr`. Ảnh kết xuất thật từ 5 góc trong `docs/screenshots/phase-1a/`.
- Toàn bộ chức năng V5 được giữ và **kiểm thử tự động 27 mục đều đạt** (mục 7). Kiểm thử chạy trên Chromium headless với GPU phần mềm (SwiftShader), **chưa đo trên Intel UHD 620 thật**.
- GLB nguồn quá nặng cho UHD 620 (cột 2,6 triệu △, vòm 1,8 triệu △, bộ xương 4,7 triệu △) nên đã tạo **bản dẫn xuất riêng** trong `assets-derived/` (Low/High). File nguồn trong `assets/` không bị sửa.

## 2. Thay đổi mã nguồn
| Tệp | Nội dung |
|---|---|
| `package.json`, `vite.config.js` | Vite 6.4.6 + `three@0.160.1` (đúng phiên bản V5, không nâng cấp). Build sao chép nguyên trạng `assets/`, `assets-derived/`, `config/`, `brand/` và bộ giải mã Draco sang `dist/`; không bundle/Base64 GLB. |
| `index.html` | Giữ nguyên markup + CSS V5; bỏ importmap CDN, thay script nội tuyến bằng `src/main.js`. |
| `backup/v5/index.html` | Bản sao nguyên vẹn V5 trước chỉnh sửa. |
| `src/data/*.js` | Dữ liệu V5 tách nguyên văn: `rooms`, `species`, `quiz-banks`, `rewards` (12 hiện vật, 12 nhóm xương). |
| `src/legacy/v5-app.js` | Logic V5 nguyên trạng; 12 điểm nối đánh dấu `PHASE-1A` (click cổng, va chạm, che khuất, chọn bộ xương, ánh sáng, chuyển cảnh mờ, giải phóng context WebGL thừa, hook chẩn đoán). |
| `src/core/AssetManager.js` | Nạp theo manifest (id/path, không đoán basename), cache Promise theo URL, ưu tiên bản dẫn xuất theo tier rồi rơi về nguồn, kiểm tra bounds hữu hạn, trạng thái từng mục (`rotundaAssets()`), Draco decoder cục bộ, HDR → PMREM. |
| `src/materials/MaterialLibrary.js` | Vật liệu PBR dùng chung theo tỉ lệ mét; màu fallback khi thiếu texture. |
| `src/lighting/LightingRig.js` | Ánh sáng lập trình + đổi Kelvin → RGB. |
| `src/hall/hallConfig.js`, `src/hall/RotundaHall.js` | Kiến trúc sảnh, đặt GLB, placeholder có nhãn, proxy va chạm/chọn, vòng đời attach/detach/dispose. |
| `src/ui/fade.js` | Chuyển cảnh mờ sách ↔ sảnh. |
| `tools/inspect-glb.mjs`, `tools/derive-assets.mjs`, `tools/viewer/` | Đo GLB, tạo bản dẫn xuất, trình xem GLB dev. |
| `start-windows.bat`, `docs/HUONG-DAN-WINDOWS.md` | Khởi chạy trên Windows. |

## 3. Kiểm tra tài nguyên
`python tools/audit-assets.py`: manifest 144 mục · Excel đánh dấu có 77 · **thực tế có 75, thiếu 69**.
- Thiếu dù Excel đánh dấu "Đã tải/tạo": `TX-17 assets/textures/acoustic/basecolor.webp`; `MU-P09 assets/murals/09-portal.webp`, `MU-P10 assets/murals/10-portal.webp`. Hai tranh cổng thực tế nằm ở **`09-portal.webp.webp`** và **`10-portal.webp.webp`** (đặt sai đuôi). Không đổi tên tài nguyên; sảnh dùng tranh panorama cùng phòng (`MU-09`, `MU-10`) làm thay thế, vì 11 tệp `NN-portal` hiện **trùng byte với `NN-panorama`** (cùng MD5).
- Có trên đĩa dù Excel ghi "Chưa có": `M-01-anomalocaris`.
- Ngoài manifest nhưng có trên đĩa: `assets/architecture/floor-uplight.glb` (không dùng).
- Thiếu khác: 65 GLB hiện vật trong `assets/exhibits/`, `assets/models/human-reference.glb`. Không chặn khởi động.
- Texture: mỗi bộ chỉ có `basecolor.webp` (1254×1254). Không có normal/roughness/ao/metallic → dùng roughness/metalness hằng, không gắn map giả.
- Panorama/tranh cổng 2172×724 (3:1) → khung tranh cổng 4,5 × 1,5 m đúng tỉ lệ, không crop.

### Đo GLB (glTF-Transform, đã giải nén Draco) — chi tiết trong `docs/asset-inspection.json`
| GLB | Kích thước gốc (m) | Tam giác gốc | Nhận xét |
|---|---|---|---|
| `coffer.glb` | 24,48 × 12,43 × 24,75 | 331 267 | **Toàn bộ mái vòm Pantheon (360°, có oculus r ≈ 2,4)**, không phải module ô chìm; vật liệu `KHR_materials_unlit` (ánh sáng nướng sẵn). |
| `arch.glb` | 0,79 × 1 × 0,22 | 1 842 140 | Khung vòm **có sẵn 2 cột Corinthian**; khoảng mở rộng 0,38, chân vòm 0,672, đỉnh mở 0,862 (theo chiều cao). |
| `column.glb` | 3,44 × 20,4 × 3,44 | 2 596 044 | Cột Corinthian, chỉ màu xám phẳng (không texture). |
| `main-door.glb` | 2,12 × 2,67 × 0,11 | 6 408 | Cửa hai cánh đóng, kính dùng `KHR_materials_transmission`. |
| `cornice.glb` | 2 × 0,14 × 0,06 | 45 925 | Đoạn phào lặp được. |
| `wall-sconce.glb` | 4,57 × 4,82 × 2,44 | 59 986 | Đèn lồng tay vươn, đế ở −X. |
| `track-spot.glb` | 0,24 × 0,38 × 0,20 | 276 | Đèn rọi ray. |
| `brachiosaurus-skeleton.glb` | 0,98 × 1 × 0,27 | 4 737 402 | Chuẩn hoá cao 1; tư thế cổ dựng (dài ≈ cao). |

### Bản dẫn xuất (`npm run derive-assets`, báo cáo `assets-derived/derive-report.json`)
meshoptimizer simplify (giữ topo) + nén Draco; riêng cột Low dùng `simplifySloppy` vì lưới gồm nhiều mảnh rời. Vòm dưới 80k △ bị biến dạng đỉnh vòm nên Low giữ 80k.
| GLB | Low | High |
|---|---|---|
| column | 12 752 | 59 963 |
| arch | 79 991 | 149 995 |
| coffer | 139 941 | nguồn (331 267) |
| cornice | 6 744 | 8 999 |
| wall-sconce | 4 068 | 15 025 |
| brachiosaurus-skeleton | 159 990 | 449 976 |

## 4. Sảnh chính — quyết định kích thước (mét, Y-up, hệ toạ độ và quy ước góc V5)
- 12 phân khu × 30°; phân khu 0 = cổng chính (+Z); phân khu i = phòng i. Tường 12 cạnh, mặt trong cách tâm 17,09 m (như V5), cao 10 m, dày 0,6 m, có lỗ mở thật theo hình khoảng mở của `arch.glb`.
- **Mái vòm**: `coffer.glb` dùng **một lần**, scale đồng nhất 1,374, vành mái r = 17,0 m đặt trên gờ ở 10,3 m → **đỉnh/oculus ở 27,38 m** (đường kính trong ≈ 34 m). Không dựng mái procedural đè lên; gờ thạch cao + băng phù điêu (`ornament`) che khe giữa tường 12 cạnh và vành tròn. Đĩa trời phát sáng nhẹ đặt trên oculus. Chưa phát hiện normals ngược/khe hở trong ảnh kết xuất; giữ vật liệu unlit gốc.
- **Cổng**: `arch.glb` cao 7 m (rộng 5,51 m, sâu 1,56 m, lồng 0,6 m vào tường) ×12; khoảng mở 2,66 × 6,03 m, chân vòm 4,70 m. Vì vòm đã có cột riêng, `column.glb` chỉ dùng làm **12 cột lớn tại ranh giới phân khu** (cao 10 m, ∅ 1,69 m) — không nhân đôi cột trong cổng. Click cổng dùng đúng mặt phẳng/khoảng mở này.
- **Cổng chính**: `main-door.glb` nguyên khối, scale 1,252 (2,66 × 3,34 m) đặt trong khoảng mở; ô bán nguyệt phía trên bằng đá kem với biểu tượng HP; không tách cánh, không animation. Kính transmission thay bằng kính trong suốt thường trên **bản sao vật liệu** (transmission khiến three vẽ thêm một lượt toàn cảnh, gấp đôi draw call).
- **11 tranh cổng** 4,5 × 1,5 m trên mỗi cổng phòng, khung đồng; biển tên tiếng Việt + trạng thái "ĐÃ / CHƯA GIÁM ĐỊNH" treo trong lòng vòm (cập nhật khi tiến độ đổi). Phía trên cổng chính là bảng thương hiệu HPEduVerse (nền trắng, Deep Navy/Coral, logo gốc trong `brand/`), không lẫn nhãn phòng.
- **Phào** `cornice.glb`: 24 đoạn (2/phân khu), scale đồng nhất 2,29, đặt sát gờ chân mái. **Đèn tường** 24 bộ (cao 0,95 m) hai bên mỗi cổng, kính đèn phát sáng trang trí. **Đèn rọi** 12 bộ trên ray tròn tự dựng r = 15,55 m, cao 9,3 m.
- **Bộ xương Brachiosaurus**: căn trục dài theo X bằng PCA, scale đồng nhất 12,0 → **cao 12 m, dài 12 m, rộng 2,5 m** (*quy mô tạm*, ghi rõ trên bảng tên; chưa đối chiếu số đo mẫu gốc). Bệ elip 14 × 5,8 m (đá đen/đá bệ/đồng/cẩm thạch kem), chân xương đặt trên mặt bệ 0,6 m, rào đồng elip 15,6 × 7,2 m. Lối đi vòng giữa rào và vòng giới hạn đi bộ (r = 15,3 m) ≥ 7 m.
- **Sàn**: huy hiệu `floor-medallion` một lần (r = 10,45 m, UV 0–1 không lặp), băng cẩm thạch đỏ trầm, 12 múi cẩm thạch kem/đá vôi xen kẽ, chỉ đồng khảm.
- Click bộ xương dùng **proxy hộp thô** (lưới 14×10×4 từ mật độ đỉnh), click sàn bị bệ/bộ xương che dùng proxy bệ; không raycast lưới GLB chi tiết.
- Placeholder có nhãn cho mái, vòm, cột, cửa, bộ xương; chỉ gỡ sau khi GLB nạp thành công và bounds hữu hạn. Đã thử chặn `coffer.glb` và 1 texture: sảnh vẫn chạy, mái procedural có nhãn "PLACEHOLDER".

## 5. Vật liệu và ánh sáng
- Texture màu: sRGB; lặp theo kích thước thật (vd. cẩm thạch 2,4 m/ô, tường 3,2 m/ô). Dùng chung `Source` giữa các bản clone (một lần tải GPU).
- Môi trường phản xạ: `museum-neutral.hdr` → PMREM (không dùng làm nền).
- **Low (mặc định)**: Hemisphere 3200K + 1 Directional giếng trời 5600K + 2 SpotLight 3800K từ ray đèn rọi phía cổng chính, rọi bộ xương. Không bóng đổ động. Tổng 4 nguồn sáng.
- **High**: thêm 2 SpotLight (4000K/3600K) phía sau + 1 hắt dưới 3300K + bóng đổ 1024 px từ giếng trời. Tổng 7 nguồn sáng.
- Đèn GLB không mang nguồn sáng; kính đèn tường chỉ emissive trang trí. Nút V5 "Giếng trời + đèn / Đèn trưng bày" đổi preset sảnh. Không bloom/SSAO/SSR/volumetric.

## 6. Hiệu năng (đo trong môi trường kiểm thử, KHÔNG phải UHD 620)
Môi trường: container Linux, Chromium headless (Playwright), WebGL2 qua **SwiftShader (CPU)**, khung 3D 873×683 px (DPR 0,82). FPS ở đây (1–5) **không đại diện** cho GPU thật.
| Góc nhìn (Low) | Draw call | Tam giác vẽ | Texture | Program |
|---|---|---|---|---|
| 01 Lối vào nhìn bộ xương | 60 | 1 323 365 | 40 | 12 |
| 02 Góc nghiêng bộ xương | 61 | 1 323 367 | 45 | 12 |
| 03 Cổng 06 Jura | 35 | 677 102 | 45 | 12 |
| 04 Cổng chính từ trong | 55 | 853 501 | 53 | 15 |
| 05 Mái vòm | 34 | 581 447 | 53 | 16 |

- Draw call đạt ngân sách < 100. **Tam giác vượt ngân sách khởi điểm 150k** (0,58–1,32 triệu) chủ yếu do 12 vòm × 80k; đã frustum-cull từng vòm/cột. Đề xuất Phase 7: làm lại vòm low-poly + normal map (cần công cụ DCC), hoặc LOD theo khoảng cách.
- Tier High: 72 draw call, ~3,06 triệu △ (gồm lượt bóng đổ).
- **Chưa kiểm chứng 30 FPS trên i5-8350U/UHD 620.** Cách đo trên máy thật: mục 4 của `docs/HUONG-DAN-WINDOWS.md` (`rotundaPerf()`).

## 7. Kiểm thử đã chạy
`npm run build` thành công (Vite 6.4.6). Kiểm thử Playwright trên dev server và ảnh trên bản build (`vite preview`):
| # | Mục | Kết quả |
|---|---|---|
| 1 | Menu sách hiển thị; vào sảnh (Three.js WebGL2) | Đạt |
| 2 | Click khoảng mở **11/11 cổng** → vào đúng phòng | Đạt |
| 3 | Click cửa trong **11/11 phòng** → về sảnh đúng cổng | Đạt |
| 4 | Click bộ xương → hồ sơ Brachiosaurus | Đạt |
| 5 | Click sàn → tự tìm đường (A*) ; click qua bệ bị từ chối | Đạt |
| 6 | W/mũi tên di chuyển; không xuyên tường/cổng chính; kéo chuột xoay | Đạt |
| 7 | Click cổng chính → hộp "Rời bảo tàng?" → về menu; vào lại sảnh (cache GLB) | Đạt |
| 8 | Khóa localStorage `rotunda-learning-*` giữ nguyên; PaleoDex mở | Đạt |
| 9 | Phòng 07: click máy quay → Thước phim quá khứ; click bàn → Sổ giám định | Đạt |
| 10 | Làm bài 10 câu đúng → đạt 10/10, mở khóa; tải lại trang vẫn giữ tiến độ | Đạt |
| 11 | Thiếu `coffer.glb` + 1 texture → sảnh vẫn chạy, placeholder có nhãn | Đạt |
| 12 | Không có lỗi JS chưa xử lý (ngoài 404 cố ý ở mục 11) | Đạt |

**Chưa kiểm thử**: GPU thật/UHD 620; Firefox/Safari; FPS/pointer-lock "Chuột FPS" bằng tay; renderer dự phòng raw/CPU sau khi tách module (mã V5 giữ nguyên, sảnh procedural V5 vẫn dùng cho đường này); âm thanh/video thật; My Museum với `trex-skeleton-grouped.glb`.

## 8. Ảnh kết xuất (`docs/screenshots/phase-1a/`)
`00-menu.jpg` (menu sách), `01-loi-vao-cong-chinh.jpg`, `02-goc-nghieng-bo-xuong.jpg`, `03-cong-06-jura.jpg`, `04-cong-chinh-nhin-tu-trong.jpg`, `05-mai-vom-coffer.jpg`; thông số chạy: `run-info.json`. Ảnh chụp khung 3D ở DPR 2 trên bản build.

## 9. Giới hạn, lỗi đã biết và việc còn lại
- Tam giác Low cao hơn ngân sách (mục 6) — cần đo trên máy thật trước khi tối ưu tiếp.
- Mái vòm là ảnh nướng sáng (unlit) nên không phản ứng với đèn; tông hơi lạnh so với tường kem. Có thể tinh chỉnh màu ở Phase 2.
- Tỉ lệ bộ xương là quy mô tạm 12 m chiều cao; GLB do công cụ AI tạo (Tripo) có tỉ lệ dài ≈ cao, cần đối chiếu số đo mẫu chuẩn.
- Hồ sơ PaleoDex vẫn nạp mô hình phục dựng qua kho tài nguyên V5 (chưa tự nạp `assets/exhibits/06/brachiosaurus.glb`) — để Phase 5.
- Nhãn HTML V5 của cổng vẫn hiển thị chồng lên cảnh (giữ nguyên hành vi V5).
- `npm install` thêm devDependencies chỉ dùng offline (`@gltf-transform/*`, `meshoptimizer`, `draco3dgltf`) để tạo bản dẫn xuất; runtime chỉ dùng `three`.
- Không sửa `checklist-v7.xlsx`; không đánh dấu "Đạt" chỉ vì file tồn tại.
- Phase tiếp: phòng mẫu 06 Jura và 07 Phấn Trắng (Phase 3), PBR/ánh sáng phòng (Phase 2).
