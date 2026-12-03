# Báo cáo triển khai — Phase 1: Kiến trúc, đồ hoạ & UI (sảnh Rotunda)

Nhánh: `phase-1a/rotunda-hall` (PR #1) · Cập nhật: 01/12/2026 · Phạm vi: yêu cầu "PHASE 1 – ARCHITECTURE, GRAPHICS & UI REFINEMENT" trên nền Phase 1A (30/11/2026). Lộ trình mới 3 phase: `docs/ROADMAP.md`. **Chưa** làm Phase 2 (11 phòng giữ nguyên V5).

## 1. Tóm tắt
- **Cột modular**: `ColumnFactory` dùng chung (chân + thân kéo theo chiều cao + đầu cột), 1 GLB dẫn xuất Meshopt + WebP cho cả 12 cột. `column.glb` cũ chỉ còn là fallback.
- **Kiến trúc procedural mới**: tường tròn liền khối (khoảng mở khớp đúng arch.glb), entablature tròn nhiều tầng + 620 dentil + 12 khối nhô trên cột, mái vòm bán cầu 5 × 28 ô coffer 3 bậc + oculus. `coffer.glb`, `cornice.glb` đã gỡ khỏi sảnh (file giữ nguyên).
- **Brachiosaurus ×1.8** (cao 21,6 m, đỉnh 22,2 m < mái 27,2 m), bệ/rào/va chạm/đèn rọi điều chỉnh; rào trụ đồng thau + dây nhung đỏ đô.
- **Màn hình tải dùng chung** (vào bảo tàng, sảnh ↔ phòng, My Museum, studio), khoá điều khiển, lỗi không chặn, quá 45 s có nút tiếp tục.
- **Tốc độ đi ×1.5** (4,4 → 6,6 m/s) cho WASD/mũi tên/click-to-move.
- **Design tokens + UI** theo Brand V1.3 (Navy #0B2B4D, Coral #FF6036) và chất liệu sổ khảo cổ.
- **Bổ sung 01/12 (mục 12)**: hoa văn tân cổ điển liên tục (phù điêu acanthus, hoa thị, ammonite, trứng-mũi tên, vòng lá acanthus, viền đồng) + ánh sáng hắt trong shader; Web UI "3D first – UI on demand"; "Mặt bằng" → "Bản đồ bảo tàng".
- Kiểm thử tự động: **27/27 + 8/8 + 2/2 mục đạt** (mục 8), thêm **18/18** test HUD (mục 12.5). Mọi số đo chạy trên Chromium headless + **SwiftShader (CPU)** — **chưa đo trên Intel UHD 620 thật, không tuyên bố đạt 30 FPS**.

## 2. Tệp thay đổi
| Tệp | Nội dung |
|---|---|
| `src/architecture/ColumnFactory.js` (mới) | Factory cột dùng chung theo tier; chuẩn hoá thuộc tính lượng tử hoá → Float32, trục cột, đáy y = 0; chỉ kéo thân; UV trụ theo mét; cache hình học theo chiều cao; fallback 3 GLB nguồn. |
| `tools/derive-column-modular.mjs` (mới), `npm run derive-columns` | Gộp 3 bộ phận → `assets-derived/<tier>/architecture/column-modular.glb`. |
| `src/hall/HallArchitecture.js` (mới) | `bend()` uốn hình học phẳng lên trụ tường; tường phân khu có khoảng mở + reveal; profile entablature + `latheRing`; `cofferedDome`; trụ chắn + dây võng; bóng tiếp xúc. |
| `src/hall/RotundaHall.js`, `hallConfig.js` | Dùng các module trên; bỏ job AR-04/AR-05; cột qua ColumnFactory; tranh/khung/đèn tường bám mặt tường cong; bộ xương ×1.8; ray đèn dưới corona. |
| `src/lighting/LightingRig.js` | Preset mới (mục 6). |
| `src/materials/MaterialLibrary.js` | Tint trung hoà sắc vàng cho đá/tường/thạch cao. |
| `src/ui/LoadingScreen.js`, `src/ui/theme.css` (mới), `src/main.js`, `index.html` | Màn hình tải; design tokens + restyle lớp V5; logo thương hiệu ở menu/header. |
| `src/legacy/v5-app.js` | `MOVE_SPEED`; hook màn hình tải quanh `rebuild()`; `modelsLoading`; `rotundaPerf().moveSpeed`. Logic V5 khác giữ nguyên. |
| `src/core/AssetManager.js`, `tools/viewer/` | `MeshoptDecoder`; viewer thêm `zoom`, `fy`. |
| `tools/derive-assets.mjs`, `tools/inspect-glb.mjs` | Bỏ dẫn xuất coffer/cornice (xoá bản dẫn xuất không dùng); đo thêm 4 GLB cột. |
| `config/assets-manifest.json` | Thêm AR-01F/B/C/D, mục `roadmap`, `derived`; ghi chú AR-01/04/05. |
| `CLAUDE.md`, `docs/ROADMAP.md`, `docs/PHASE-1.md`, `README.md`, `docs/HUONG-DAN-WINDOWS.md` | Lộ trình 3 phase + quyết định Phase 1. |

## 3. Cột modular — kiểm tra, tối ưu, lắp ráp
### 3.1 Nguồn (`docs/asset-inspection.json`)
| GLB | Kích thước (đơn vị gốc) | Tam giác | Tệp |
|---|---|---|---|
| `column-full.glb` (tham chiếu) | 0,227 × 0,679 × 0,223 | 712 403 | 28 MB |
| `column-base.glb` | 0,174 × 0,068 × 0,178 (y 0–0,068) | 61 176 | 8,3 MB |
| `column-shaft.glb` | 0,136 × 0,44 × 0,139 (y 0,068–0,508) | 144 028 | 11,7 MB |
| `column-capital.glb` | 0,227 × 0,171 × 0,223 (y 0,508–0,679) | 515 435 | 21 MB |

Cả 4 file cùng hệ toạ độ với `arch.glb` (trục cột x ≈ −0,277, z = 0), mỗi file 1 mesh/1 vật liệu Tripo và **cùng 3 ảnh 4096²** (basecolor JPEG, normal JPEG, metallicRoughness PNG; trùng MD5). Không nén. Thân cột có rãnh khía bằng hình học (r 0,0553–0,0622), không có entasis.

### 3.2 Bản dẫn xuất (`npm run derive-columns`)
Quy trình glTF Transform: `mergeDocuments` → `unpartition` → `dedup` (3 bộ texture trùng → 1) → `flatten` → `join` (giữ tên base/shaft/capital) → `weld` → simplify từng bộ phận bằng `simplifyWithAttributes` (UV + pháp tuyến trong hàm lỗi, **khoá đỉnh mặt cắt nối** để 3 bộ phận khít) → texture 4096² → WebP (Pillow) → `prune` → `reorder` → `quantize` → `EXT_meshopt_compression`. Không có GLB riêng cho từng cột.

| | Nguồn (3 file) | Low | High |
|---|---|---|---|
| Tam giác chân / thân / đầu | 61 176 / 144 028 / 515 435 | 15 052 / 7 740 / 26 000 | 24 000 / 14 000 / 109 999 |
| Tổng tam giác | 720 639 | **48 792** | **147 999** |
| Texture | 3 × 4096² × 3 file (≈ 41 MB tệp) | 3 × 1024² WebP | 3 × 2048² WebP |
| Dung lượng GLB | 41 MB | **599 KB** | **1,79 MB** |

- Thân cột: lưới Tripo có nhiều đường may UV khiến simplify dừng ở ~20k △ → bỏ UV/pháp tuyến gốc của thân, hàn theo vị trí rồi simplify; UV và pháp tuyến sinh lại lúc chạy (3.3).
- Chân cột Low ban đầu (sai số 0,012) làm gờ torus bị gợn → hạ sai số riêng cho chân 0,004 (15k △).
- So sánh trước/sau: `docs/screenshots/phase-1/09-so-sanh-cot.png` (đầu cột nguồn 712k △ vs Low vs High; chân cột nguồn vs Low). Đầu cột Low giữ được lá acanthus, volute và abacus; High gần như trùng nguồn. Trong trình xem GLB, thân cột của bản dẫn xuất hiện phẳng mặt vì cố ý không chứa pháp tuyến (được tính trong ColumnFactory).

### 3.3 Lắp ráp (ColumnFactory)
- Scale đồng nhất **7** (đúng tỉ lệ cột liền của arch.glb) → chân 0,476 m, đầu cột 1,198 m, ∅ thân 0,96 m, rộng đầu cột 1,59 m.
- Cột sảnh cao **9,25 m** (đỡ đáy architrave): chỉ thân kéo ×2,46 theo Y; chân/đầu cột giữ nguyên tỉ lệ.
- Khe nối đo được: chân–thân **0**, thân–đầu **−0,00001** đơn vị gốc (≈ 0,07 mm), tức đồng trục, không hở/chồng.
- Thân: pháp tuyến tính lại sau khi kéo, UV trụ theo mét (`u = góc·r`, `v = y`, ô 2 m) với texture đá TX-06 lặp liền mạch, nên không bị kéo giãn. Xử lý đường nối 0/2π theo từng tam giác.
- Chân + đầu: giữ basecolor/normal/MR của GLB, tint ngà, roughness ≈ 0,5.
- 12 cột × 2 mesh dùng chung geometry/material (frustum culling từng cột). Low: 48 792 △/cột.

## 4. Sảnh — kiến trúc
- **Tường tròn** R = 17,09 m, dày 0,6 m: 12 phân khu dựng phẳng, chia mịn rồi uốn lên trụ, gặp nhau đúng tại ±15°, không khe hay góc vuông thừa. Khoảng mở rộng 2,66 m, chân vòm 4,70 m, đỉnh 6,03 m, trùng khoảng mở arch.glb. Có má cửa + mặt dưới cuốn xuyên hết bề dày tường. Chân tường đá đen chạy theo cung. Ngưỡng đồng uốn theo tường.
- **Entablature tròn** (LatheGeometry, 240 phân đoạn, không có đoạn thẳng):
  - architrave hai fascia 9,25–9,64 m
  - frieze phù điêu TX-08 9,64–9,92 m
  - gờ đỡ + băng 620 dentil
  - corona nhô 0,8 m, cyma recta tới 10,30 m
  - 12 khối nhô (ressaut) đỡ abacus đầu cột
- **Mái vòm**:
  - bán cầu R 16,9 m, chân 10,3 m, đỉnh 27,2 m
  - 5 hàng × 28 ô coffer, mỗi ô 3 bậc lõm (sâu 0,18/0,32/0,42 m, giảm 45% về hàng trên), AO theo đỉnh
  - vành trơn trên/dưới, 4 gờ tròn đồng tâm
  - oculus r 3,3 m có ống viền + gờ; bầu trời phía trên
  - Tổng ≈ 35k △, 4 draw call
- **Tranh cổng, khung đồng, đèn tường** bám mặt tường cong. Tranh đặt ngay trên đỉnh vòm (tâm 8,12 m), dưới architrave.
- **Ray đèn rọi** r 16,5 m sát mặt dưới corona. 12 đèn đặt ở tâm phân khu (tránh khối nhô trên cột).
- **Bộ xương**:
  - Scale Phase 1A 12,004 × **1,8 = 21,606** (nhân một lần, hằng `HALL.skeleton.enlarge`) → 21,6 × 21,6 × 4,5 m, đỉnh 22,2 m.
  - Mái tại r 10,8 m cao 23,3 m, nên không xuyên mái.
  - Bệ elip 23,6 × 6,6 m. Rào 25,2 × 8,4 m, 28 trụ đồng thau (#c8a34e, metalness 1, roughness 0,28, đế tròn) + dây nhung TX-13 võng 0,14 m.
  - Va chạm = rào + 0,35 m. Lối đi ở đầu trục dài còn ≈ 2,35 m tới vòng giới hạn 15,3 m.
  - Bảng tên ghi "phóng ×1.8 · tỉ lệ trưng bày, chưa đối chiếu số đo mẫu gốc".
  - Bóng tiếp xúc giả (decal) thay bóng động ở Low.
- Cổng chính `main-door.glb` nguyên khối, không animation. Click cổng phòng → vào phòng; click cửa trong phòng → về sảnh đúng cổng; click cổng chính → hộp xác nhận → menu (đã kiểm thử, mục 8).

## 5. UI/UX
- `src/ui/theme.css`:
  - Tokens thương hiệu (navy/coral), chất liệu (parchment, đồng thau, sepia), kiểu chữ, bo góc, bóng.
  - Ánh xạ biến V5 (`--gold`, `--panel`…) sang tokens.
  - Thành phần dùng chung qua lớp V5 sẵn có: nút, HUD (nhãn, thanh điều khiển, bản đồ, toast), hộp thoại, thẻ (`.exhibitCard`, `.dexTile`, `.learnbox`, `.reward`, `.answer`, `.scoreRing`, `.certificate`) dùng cho PaleoDex, Sổ giám định, My Museum.
  - Không đổi id/cấu trúc/handler.
- Menu sách: bìa da `book-leather.webp`, giấy `parchment.webp`, logo HPEduVerse, nút chính Navy + vạch Coral. Header: biểu tượng HP.
- Màn hình tải:
  - Bố cục sổ khảo cổ hai trang: tên không gian, tranh minh hoạ (tranh phòng theo manifest hoặc `fossil-engraving.webp`).
  - Danh sách bước thật kèm thời gian, sự kiện AssetManager (URL, số △) và thanh = số bước đã xong (không phần trăm giả).
  - Lỗi: báo rồi tự vào sau 2,5 s. Quá 45 s: ghi chú + nút "Tiếp tục tham quan".
  - Màn hình tải mở tức thì và khoá điều khiển ngay.

## 6. Ánh sáng & vật liệu
- **Low (mặc định)**: 5 nguồn, không bóng động.
  - Hemisphere 4800K
  - Directional giếng trời 5600K
  - 2 SpotLight 4300K từ trên xuống (bộ xương y 8 và y 4)
  - 1 SpotLight hắt mái vòm 5000K (làm nổi bậc coffer)
- **High**: 8 nguồn + 1 bóng đổ 1024 (vùng bóng nới ±14 m cho bộ xương lớn). Thêm 2 SpotLight (y 12, y 4) và 1 đèn hắt từ mép bệ lên bộ xương.
- Môi trường: `museum-neutral.hdr` → PMREM, ACES tone mapping, exposure 1,0.
- Sắc vàng: mọi texture đá/thạch cao gốc ngả vàng (B/R ≈ 0,76–0,8), nên tint trung hoà trên vật liệu cộng với đèn lạnh hơn Phase 1A (3200–3800K → 4300–5000K).
- Phản xạ riêng theo vật liệu:

  | Vật liệu | Roughness | Metalness |
  |---|---|---|
  | Đá | 0,5–0,8 | 0 |
  | Gỗ | 0,48 | 0 |
  | Đồng thau trụ chắn | 0,28 | 1 |
  | Đồng cổ | 0,38 | 0,85 |
  | Nhung | 0,95 | 0 |

  Hoá thạch giữ PBR gốc.
- GLB đèn chỉ là hình dáng.

## 7. Hiệu năng (SwiftShader CPU, KHÔNG phải UHD 620)
Môi trường: container Linux, Chromium headless (Playwright), WebGL2 qua SwiftShader, khung 3D 1065×834 CSS px, DPR 2 khi chụp. FPS ở đây (2–3) **không đại diện** cho GPU thật.

| Góc nhìn (Low) | Draw call | Tam giác vẽ |
|---|---|---|
| Tổng quan sảnh | 69 | 1.378.052 |
| Mái vòm + entablature | 68 | 1.235.751 |
| Cột modular | 59 | 676.051 |
| Đầu cột | 35 | 563.705 |
| Brachiosaurus | 70 | 1.212.552 |
| Cổng chính | 58 | 707.308 |
| Cổng phòng 06 | 44 | 692.455 |

- So với Phase 1A (34–61 draw, 0,58–1,32 triệu △): mái coffer.glb 140k △ → mái procedural 35k △; cột 12,7k → 48,8k △/cột (chi tiết thật của bộ modular). Tổng tam giác cùng bậc.
- Thành phần nặng nhất vẫn là 12 vòm `arch.glb` × 80k △.
- Bundle: `main` 193 KB (51 KB gzip). three.js + AssetManager nạp lười sau menu.
- Trong SwiftShader, dựng sảnh lần đầu chặn luồng chính ≈ 2,6 s. Màn hình tải đã hiện và khoá trước đó, nhưng biểu tượng quay đứng yên trong lúc này.
- **Chưa kiểm chứng ≥ 30 FPS trên i5-8350U/UHD 620.** Cách đo: `docs/HUONG-DAN-WINDOWS.md` mục 4 (`rotundaPerf()`).

## 8. Kiểm thử đã chạy
`npm run build` thành công (Vite 6.4.6). Playwright trên bản build (`vite preview`), riêng bộ 8.2 chạy trên dev server vì cần import mô-đun nguồn.

**8.1 Hồi quy + tính năng mới (27/27 đạt)**
- Menu sách.
- Màn hình tải khi vào bảo tàng: bước thật, tự đóng; khoá điều khiển ngay khi hiện; mở khoá sau khi xong.
- Click khoảng mở 11/11 cổng → đúng phòng. Sảnh → phòng hiện màn hình tải đúng tên và khoá ngay.
- Click cửa 11/11 phòng → về sảnh đúng cổng.
- Click bộ xương → hồ sơ.
- Click sàn → A*; click qua bệ (elip mới) bị từ chối.
- W/mũi tên; `moveSpeed` = 6,6; không xuyên tường/cổng chính; kéo chuột xoay.
- Cổng chính → "Rời bảo tàng?" → menu; vào lại.
- Khoá `rotunda-learning-*` giữ nguyên; PaleoDex.
- My Museum: màn hình tải "Di sản của tôi" rồi vào. Studio: màn hình tải "STUDIO SINH VẬT" rồi vào chế độ scale.
- Không lỗi JS.

**8.2 Thiếu tài nguyên (8/8 đạt)**
- Chặn cả 4 GLB cột modular + texture marble-ivory: sảnh vẫn chạy, cột rơi về `column.glb` (có ghi nhận), texture ghi `failed`.
- Phòng 07: máy quay → Thước phim; bàn/sổ → Sổ giám định; 10/10 → mở khoá; tải lại giữ tiến độ.
- Không lỗi JS ngoài 404 cố ý.

**8.3 Treo tài nguyên (2/2 đạt)**
- `arch.glb` không phản hồi: sau 45 s hiện ghi chú + nút tiếp tục, vẫn khoá.
- Bấm tiếp tục: vào sảnh, mở khoá, vòm hiện placeholder.

**Chưa kiểm thử**:
- GPU thật / UHD 620, tier High trên GPU rời.
- Firefox/Safari.
- Pointer-lock "Chuột FPS" bằng tay.
- Màn hình hẹp < 760 px (CSS có quy tắc, chưa chụp).
- Renderer dự phòng raw/CPU khi không có WebGL2.

## 9. Ảnh nghiệm thu (`docs/screenshots/phase-1/`, WebGL thật qua SwiftShader, bản build)
| Ảnh | Nội dung |
|---|---|
| `00-menu.jpg` | Menu sách |
| `01-tong-quan-sanh.jpg` | Toàn cảnh sảnh |
| `02-mai-vom-entablature.jpg` | Mái vòm + entablature |
| `03-cot-modular.jpg` | Cột modular |
| `04-dau-cot-modular.jpg` | Đầu cột modular |
| `05-brachiosaurus.jpg` | Brachiosaurus |
| `06-cong-chinh.jpg` | Cổng chính |
| `07-cong-phong-06.jpg` | Cổng phòng 06 |
| `08-man-hinh-tai.jpg` | Màn hình tải, chụp khi đang nạp tài nguyên sảnh; vòm được giữ lại có chủ đích để kịp chụp |
| `09-so-sanh-cot.png` | So sánh cột trước/sau tối ưu |

Thông số chạy: `run-info.json`.

## 10. Kỹ thuật Three.js đã áp dụng (theo nhóm skill fundamentals/geometry/loaders/materials/textures/lighting/interaction/asset-pipeline/performance)
- **Geometry**:
  - BufferGeometry tự dựng (tường, coffer) và uốn đỉnh + pháp tuyến lên mặt trụ.
  - LatheGeometry cho entablature/trụ chắn; TubeGeometry dây võng.
  - `mergeGeometries`/`mergeVertices`; InstancedMesh (dentil, trụ chắn, đèn).
  - Geometry dùng chung theo chiều cao cột.
- **Loaders / asset pipeline**:
  - GLTFLoader + `DRACOLoader` + `MeshoptDecoder`.
  - glTF Transform (dedup, prune, join, weld, simplify, reorder, quantize, EXT_meshopt_compression, EXT_texture_webp); cache Promise.
  - Fallback dẫn xuất → nguồn → legacy.
- **Materials / textures**:
  - MeshStandardMaterial PBR theo loại bề mặt.
  - sRGB cho màu; texture `clone()` dùng chung Source; lặp theo mét; UV kênh trụ; vertex color AO.
  - Không dùng albedo làm normal.
- **Lighting**: đơn vị vật lý (candela, decay 2), Kelvin → RGB, PMREM HDRI, ACES, giới hạn số đèn/bóng theo tier, bóng tiếp xúc giả.
- **Interaction**: raycast proxy thô (không raycast lưới chi tiết); khoá đầu vào trong lúc chuyển cảnh.
- **Performance**:
  - Frustum culling từng cột/vòm.
  - Bản Low/High; bỏ transmission (tránh lượt render thứ hai).
  - Nạp lười three.js sau menu; chỉ cảnh hiện hành.

## 11. Giới hạn & việc còn lại
- Chưa có số đo trên UHD 620. Nếu dưới 30 FPS, ưu tiên giảm `arch.glb` (LOD/normal map) trước khi giảm cột.
- Tỉ lệ Brachiosaurus ×1,8 là **tỉ lệ trưng bày** theo yêu cầu, chưa đối chiếu số đo mẫu gốc.
- Màu thân cột là đá TX-06 lặp, nên có thể chênh nhẹ với texture Tripo của chân/đầu cột ở cự li rất gần.
- Hành lang tối phía sau cổng vẫn là hộp đơn giản (phòng thật thuộc Phase 2).
- Nhãn HTML V5 của cổng vẫn hiển thị trên cảnh (hành vi V5).
- Tài sản audit cũ vẫn đúng: tranh cổng 09/10 sai đuôi `.webp.webp` (dùng panorama), TX-17 thiếu.
- Không tự merge PR. Không chuyển Phase 2 trước khi nghiệm thu.

## 12. Bổ sung 01/12/2026 — Hoa văn kiến trúc & Web UI refinement

Yêu cầu "PHASE 1 — ARCHITECTURAL ORNAMENT & WEB UI REFINEMENT". Chỉ bổ sung phần chưa đạt, không làm lại mục đã nghiệm thu. Phản hồi đo thực tế của người dùng: **trên 40 FPS trên Intel UHD 730** (bản Phase 1 trước bổ sung). Dư địa này được dùng cho hoa văn 3D thật; chế độ Low vẫn giữ lưới nhẹ cho UHD 620.

### 12.1 Hoa văn kiến trúc (`src/hall/HallOrnament.js`, `#buildOrnaments` trong `RotundaHall.js`)
Mọi dải chạy **liên tục theo chu vi**: lathe tròn 360 phân đoạn hoặc chi tiết đặt theo góc trên vòng tròn. Không có đoạn thẳng ghép gây góc gãy.

| Vị trí | Chi tiết | Kỹ thuật |
|---|---|---|
| Entablature (9,25–10,30 m) | Phào nhiều tầng: architrave 2 fascia + ovolo lồi, frieze, ovolo lồi, răng cưa (620), corona, cyma recta | Lathe procedural (ovolo đổi từ lõm sang **lồi** đúng cổ điển) |
| Frieze | Phù điêu lá acanthus + đường cuộn (rinceau) + vòng hạt quanh huy chương, 96 ô lặp/vòng | Heightmap vẽ procedural → **normal map + albedo hốc tối** (1K Low / 2K High), lặp liền mạch |
| Frieze | 72 hoa thị 2 tầng 8 cánh có **núm đồng**, 12 **ammonite** cách điệu ngay trên tâm mỗi vòm cổng | Hình học nổi thật (polar relief), đặt đúng tâm mỗi ô phù điêu |
| Ovolo dưới răng cưa | 837 trứng-mũi tên (egg-and-dart), bỏ đoạn nằm trong khối ressaut | Hình học nổi thật |
| Trên đầu cột | Hoa thị lớn Ø 0,5 m + núm đồng trên mặt trước 12 khối ressaut | Hình học nổi thật |
| Chân mái vòm | Vòng **lá acanthus** 2 lớp so le (224 lá, 4 lá/ô coffer), ngọn cuộn ra trước | Lưới lá procedural (thuỳ răng cưa, gân giữa, AO theo đỉnh) |
| Khoảng tường trên đỉnh vòm cổng (7,0–7,21 m) | Gờ chỉ (string course): fascia + cyma, đỡ chân khung tranh | Lathe |
| Viền đồng vàng (tiết chế) | 3 vòng half-round mảnh: chân frieze, gờ chỉ trên vòm, trên vòng lá chân vòm + núm hoa thị | Torus 384 phân đoạn, kim loại đồng satin |

- Vật liệu: **đá kem ngà** dùng chung (`hall:ornament-ivory`, AO theo đỉnh lưới), frieze `hall:frieze-relief`, đồng `hall:ornament-brass`. Không thêm GLB nào.
- Gộp: toàn bộ chi tiết lặp thành **3 mesh tĩnh** (đá ngà, đồng, gờ chỉ) → **+3 draw call** cho toàn bộ hoa văn.
- Tam giác hoa văn: **160.836 (Low)**, khoảng 250 nghìn (High, lưới mịn hơn ×1,3).
- Ảnh phẳng TX-08 không còn dùng cho frieze (vẫn giữ trong manifest).

### 12.2 Ánh sáng hắt (cove) — không thêm nguồn sáng
- Hai dải đèn vòng **lập trình trong shader** (`applyCove`), vá vào vật liệu entablature, frieze, hoa văn, gờ chỉ và mái vòm:
  - Dải 1 ở dưới corona (r 16,8 m, y 9,99 m), hắt **xuống**, sượt qua mặt frieze ở góc 17–60°.
  - Dải 2 trên đỉnh cornice (r 16,5 m, y 10,34 m), hắt **lên** vòng lá và chân vòm.
- Ánh sáng tính theo pháp tuyến **sau normal map**, nên phù điêu có sáng tối thật theo hướng hắt.
- Số nguồn sáng giữ nguyên: Low 5, High 8. Chi phí chỉ là vài phép tính trên các vật liệu được vá; không có lượt bóng đổ thêm.

### 12.3 Web UI — IMMERSIVE HERITAGE EDITORIAL, "3D FIRST – UI ON DEMAND" (`src/ui/HudShell.js`, `theme.css`)
- **Không gian 3D chiếm toàn viewport.** Bố cục 3 cột cũ (sidebar 228 px + panel 270 px) và thanh tiêu đề đã bỏ.
- **Navigation Menu ẩn mặc định**, là ngăn kéo trái mở bằng nút "Menu". Nội dung:
  - danh sách 11 phòng + sảnh, tiến độ học tập;
  - nhóm *Học tập & di sản* (PaleoDex, Di sản);
  - nhóm *Tài nguyên*;
  - nút *Thoát* ở chân ngăn.
  Chọn mục thì menu tự đóng.
- **Hồ sơ phòng** và **Thiết lập** là thẻ overlay bên phải, mở từ thanh công cụ trên phải. Thanh công cụ có 3 nút biểu tượng SVG cùng nét: Hồ sơ, Thiết lập, Toàn màn hình. Mỗi lúc chỉ mở một ngăn. Khung 3D **không đổi kích thước** khi mở ngăn (đã kiểm thử).
- **Thiết lập** gom các mục trước đây rải ở nhiều nơi:
  - chất lượng đồ hoạ;
  - ánh sáng;
  - hiện/ẩn bản đồ;
  - thông số hiệu năng (mặc định **ẩn**, dành cho giáo viên/kỹ thuật);
  - trạng thái đồ hoạ;
  - bảng phím điều khiển.
  Tuỳ chọn hiển thị lưu ở key mới `rotunda-ui-v1`. Các key học tập `rotunda-learning-*` không đổi.
- **Thanh điều khiển dưới** chia 3 nhóm có vạch ngăn: *Không gian* (Sảnh, Thoát so sánh), *Di chuyển* (Tự do, Chuột FPS, Vị trí đầu), *Thuyết minh* (‹, Thuyết minh, ›, Đọc).
- **Phím mũi tên trên màn hình** chỉ hiện trên thiết bị cảm ứng.
- **Không lặp chức năng**: mỗi nút chỉ có một vị trí (đã kiểm thử theo id).
- **Esc** đóng ngăn đang mở và trả focus về khung 3D. Bấm vào cảnh 3D cũng đóng ngăn.
- **Bản đồ bảo tàng** thu gọn được. Mặc định mở khi màn hình rộng từ 1100 px, thu gọn trên màn hình hẹp.
- **Typography**: serif Georgia → Noto Serif → Times New Roman; UI Segoe UI → Noto Sans → Roboto. Các font này đủ dấu tiếng Việt, không tải font ngoài.
- Hộp thoại, toast và màn hình tải dùng chung token, z-index trên ngăn kéo. Không tạo hệ thống giao diện thứ hai.
- Đã xem bố cục ở 1600×900, 1366×768 và 760×900. Nút toàn màn hình dùng Fullscreen API; nút tự ẩn nếu trình duyệt không hỗ trợ.

### 12.4 Chuẩn hoá thuật ngữ
- "MẶT BẰNG" → **"BẢN ĐỒ BẢO TÀNG"**, tên rút gọn **"Bản đồ"** khi bản đồ thu gọn.
- Đã đổi ở tiêu đề bản đồ, nút thu gọn (title), `aria-label` của SVG bản đồ và mục Thiết lập.
- Không còn chuỗi "Mặt bằng" trong HTML hay mã. Không đổi tên biến hoặc API nội bộ (`renderMap`, `#mapSvg` giữ nguyên).

### 12.5 Nghiệm thu bổ sung
- **27/27** test chức năng cũ đạt trên bản build mới (vào sảnh, cổng hai chiều, PaleoDex, Sổ giám định, My Museum, studio, màn hình tải…).
- **18/18** test HUD mới (`tools/tests/hud.cjs`, chạy: `npm run build && npx vite preview` rồi `node tools/tests/hud.cjs`) đạt:
  - 3D toàn viewport; menu ẩn mặc định; ngăn kéo không đổi kích thước 3D;
  - nhãn và aria "Bản đồ bảo tàng";
  - tiến độ học tập giữ nguyên;
  - Esc trả focus;
  - không lặp nút;
  - Thiết lập chứa Chất lượng và Ánh sáng;
  - chuyển ngăn;
  - **WASD và kéo chuột điều khiển camera sau khi đóng UI**;
  - bản đồ thu gọn;
  - tuỳ chọn được lưu;
  - không lỗi JS.
- Đo chi phí (Low, SwiftShader, 1600×900):
  - Hoa văn: **+3 draw call**, +161 nghìn tam giác, số đèn giữ nguyên 5.
  - Ở cùng góc tổng quan: 69 → 82 draw call, 1,38 → 1,65 triệu tam giác. Phần lớn chênh lệch đến từ việc **khung 3D nay rộng toàn màn hình** (1600 thay vì ~1065 px), nên thấy nhiều vòm, cột và đèn hơn. Số điểm ảnh cần vẽ cũng tăng khoảng 1,5 lần.
  - Cần đo lại FPS trên máy thật. Nếu UHD 620 bị thấp, chọn "Thấp · UHD 620" trong Thiết lập.
- Ảnh nghiệm thu mới:
  - kiến trúc: `10-hoa-van-entablature`, `11-ressaut-hoa-thi`, `12-chan-vom-acanthus`, `13-tong-quan`;
  - giao diện: `14-ui-hud-3d-toan-man-hinh`, `15-ui-navigation-menu`, `16-ui-ho-so-phong`, `17-ui-thiet-lap`, `18-ui-man-hinh-hep`, `19-ui-ban-do-thu-gon`.
- Chưa chụp ở chế độ fullscreen thật (Chromium headless không có màn hình). Bố cục fullscreen giống viewport cùng kích thước vì khung 3D luôn bám viewport.
- Giới hạn còn lại: ảnh chụp bằng SwiftShader có tông hơi ngả ô liu ở mái vòm so với GPU thật; cần xem trên máy thật để chốt màu.

### 12.6 Skill thiết kế
- **frontend-design** (người dùng thêm vào repo): đã rà lại giao diện mới.
  - Bỏ các nhãn IN HOA nối bằng dấu "·" ở đầu ngăn kéo.
  - Tiêu đề nhóm trong menu/thiết lập dùng serif chữ thường câu.
  - Điểm nhấn duy nhất là Coral cho trạng thái đang chọn; đồng thau chỉ làm viền.
  - Danh sách phòng giữ số thứ tự vì đó đúng là trình tự thời gian.
- **web-design-guidelines**: tệp quy tắc `references/command.md` **không có trong repo** (skill chỉ có SKILL.md và yêu cầu không tải từ mạng), nên chưa rà theo bộ quy tắc đó.
  - Đã tự kiểm các điểm cơ bản: nút biểu tượng có `aria-label`; `focus-visible` rõ; `prefers-reduced-motion`; ngăn đóng được `inert`; công tắc `role="switch"`.
- **ui-ux-pro-max**: không có trong repo.
- 34 âm thanh UI mới (`assets/audio/ui/`) đã nhận. Việc gắn âm thanh thuộc Phase 2 (âm thanh), chưa nối vào giao diện.

## 13. Final Delta Supplement (02/12/2026) — chỉ sửa phần chưa đạt

Nguyên tắc: không làm lại hoa văn, Web UI nền tảng hay shader cove đang tốt; không tạo hệ thống trùng lặp (cửa sảnh và cửa phòng dùng chung `DoorFactory`, cột phòng dùng chung `ColumnFactory`). Không chuyển sang Phase 2, không merge PR #1.

### 13.1 Thay đổi chính
| Phần | File | Nội dung |
|---|---|---|
| Cửa (mục 1) | `src/architecture/DoorFactory.js` (mới), `RotundaHall.#buildRoomDoors`, `GalleryDressing.js` | Bộ cửa vòm hai cánh gỗ óc chó pano nổi (TX-09, UV theo mét), mở hé 70° vào hành lang, ô kính quạt bán nguyệt có song đồng toả tia, khuôn ốp má cửa. 11 cổng ở sảnh (3 draw call cho cả 11) + cửa ra mỗi phòng có archivolt đá ngà, đá khoá, trụ áp. Click vào/ra vẫn là phép thử phẳng giải tích của V5 nên không bị cánh cửa chặn. |
| Cột chắn (mục 2) | `RotundaHall.#buildPlinth` | Đồng thau đánh bóng `MeshPhysicalMaterial` (metalness 1, roughness 0.14, clearcoat), dây nhung đỏ đô có sheen, võng tự nhiên; không emissive. |
| Sảnh chờ + sách (mục 3) | `src/ui/Lobby.js` (mới), `theme.css` | Trạng thái 1: logo HPEduVerse, "Đang tải và cập nhật tài nguyên…", thanh tiến độ theo 5 bước thật (ảnh thương hiệu, manifest 148 mục, phông chữ, bộ dựng Three.js, 7 job GLB sảnh). Trạng thái 2: sách da đóng, bìa dập nổi Brachiosaurus trong huy chương mạ vàng, tự mở bìa (một transform CSS 3D) rồi nhường cho sổ tay khảo cổ V5. Sau 8 s có nút "Tiếp tục với tài nguyên đã có"; trần chờ GLB 30 s. `prefers-reduced-motion`: chỉ chuyển mờ. |
| Web UI (mục 4) | `HudShell.js`, `theme.css`, `index.html` | Thẻ ngữ cảnh (mục 12); ảnh minh hoạ trong sổ tay thay bằng ảnh chụp sảnh hiện tại (ảnh V5 cũ đã lỗi thời); công tắc "Nhãn trong không gian" trong Thiết lập. |
| Cột phòng (mục 5) | `GalleryDressing.js`, `v5-app.js classicColumn` | Ở chế độ Three.js, cột trụ procedural V5 được thay bằng cột modular `ColumnFactory` (cùng bộ với sảnh), giữ vị trí + vùng va chạm V5; phòng cao (06/07/08) phóng đồng nhất ×1.61/×1.06 để thân giữ tỉ lệ ≈ 1:10. Renderer dự phòng (raw/CPU) giữ nguyên cột V5. |
| Cột phình (mục 6) | `ColumnFactory.geometry` | **Lỗi có thật**: thân cột được kéo đều ×2.46 nên cụm astragal/cổ cột ở đỉnh thân (0.12 m) phình thành ~0.30 m. Sửa: kéo từng đoạn, vành chân thân (3 %) và cụm astragal (7.5 %) giữ nguyên tỉ lệ, chỉ đoạn thân trơn ở giữa được kéo. Đo trên hình học đã dựng: astragal 0.111 m (tự nhiên 0.123 m). |
| Mái vòm (mục 7) | `RotundaHall.#buildDome/#buildOrnaments` | Đá ngà TX-06 cùng tông với vòm cổng; 140 hoa hồng đá + nhụy đồng giữa mỗi ô coffer. |
| Cổng chính (mục 8) | `RotundaHall.#buildMainBay` | Ô bán nguyệt đi theo đỉnh vòm cửa (không còn ô vuông), gờ archivolt ôm cửa. |
| Ánh sáng (mục 9) | `LightingRig.js`, `HallOrnament.js`, `GalleryDressing.js` | Sảnh: hemi thấp + key 4000–4800 K vào bộ xương/cổng + cove 3 vòng (entablature, chân vòm, dải tranh). Phòng: nền (hemi ×0.75, sun ×0.6) · kiến trúc (giếng trời phát sáng, đèn hắt tranh, đèn hắt tường cửa) · nhấn hiện vật (spot hẹp bệ chính + spot bệ phụ) · phụ trợ (đèn cửa). 5 spot + hemi + sun = 7 nguồn. |
| Bệ tròn (mục 10) | `hallConfig.js`, `RotundaHall.#loadSkeleton/#footprint` | Bệ tròn r 7.2 m đúng tâm sảnh, lan can r 8.0; bộ xương căn theo tâm 4 bàn chân (lệch 0.00 m). Điểm thấp nhất ngoài lan can 4.34 m → lối đi quanh bệ thông thoáng. |
| Phòng chân thực (mục 11) | `src/gallery/GalleryDressing.js` (mới) | Vật liệu PBR thay vật liệu canvas V5 (sàn đá TX-01, cẩm thạch đen TX-03, gỗ TX-09, vàng/đồng kim loại, kính); viền sàn cẩm thạch tối; giếng trời kính mờ lưới đồng; tranh phục dựng thật MU-01…11 treo đúng tỉ lệ 3:1 thay dải tranh tạm 63 m; bệ có chân đá + chỉ vàng + gờ; tủ kính có khung đồng. Không thêm dữ liệu khoa học. Shader giữ đúng pháp tuyến V5 (V5 có thứ tự đỉnh không thống nhất, DoubleSide lật sáng). |
| Nhãn nổi (mục 12) | `HudShell.js`, `theme.css`, `v5-app.js` | Lớp `#hotspots` ẩn; một thẻ ngữ cảnh (loại + tên + nút "Xem"/phím **E**) cho điểm tương tác gần tâm nhìn trong 9.5 m (sảnh 12.5 m). Hành động V5 giữ nguyên; click trực tiếp vào bộ xương/cửa/sàn vẫn hoạt động. |
| Khung tranh (mục 13) | `v5-app.js frame()`, `GalleryDressing.js` | Khung V5 nhiều bậc: bảng nền tối, nẹp óc chó, gờ mạ vàng nổi, lòng máng đồng, chỉ vàng sát tranh, hoa góc; độ dày theo cỡ khung. Tranh lớn có khung cong nhiều bậc. Áp dụng cho mọi bảng tên/bảng bằng chứng trong 11 phòng. |

### 13.2 Kiểm thử (bản build, Chromium + SwiftShader)
- `tools/tests/final-delta.cjs` **18/18 PASS**: 5 bước tải thật (`hall:7/7`), lịch sử trạng thái `loading → book → opening → done`, menu nhận focus; 11 cổng sảnh có cửa; bệ tròn + chân bộ xương lệch 0.00 m; astragal 0.111 m; nhãn nổi ẩn; thẻ ngữ cảnh chọn đúng "03 · Rừng Than Đá khổng lồ" và phím E vào phòng 03; 11 phòng đều có cửa, 6 cột modular, tranh MU-xx `ok`, 3 lớp đèn, 5 spot, 67–69 draw call; click cửa phòng về sảnh; 0 lỗi JS.
- Hồi quy chức năng V5 (27 mục) **27/27 PASS**, HUD (`tools/tests/hud.cjs`) **18/18 PASS**.
- Hiệu năng: phòng 67–69 draw call, 0.06–0.16 triệu tam giác (SwiftShader). **Chưa đo trên Intel UHD 620 / UHD 730 thật** sau Final Delta.

### 13.3 Ảnh nghiệm thu (`docs/screenshots/phase-1/20…35`)
20 sảnh chờ đang tải · 21 sách đóng dập nổi · 22 sách đang mở · 23 sổ tay mở (menu) · 24 cổng chính · 25 cửa 11 cổng ở sảnh · 26 bệ tròn trung tâm · 27 cột chắn vàng + nhung đỏ · 28 ánh sáng sảnh/mái vòm · 29 đỉnh cột (hết phình) · 30 cửa phòng · 31 cột phòng · 32 ánh sáng phòng · 33 khung tranh + bảng tên · 34 thẻ ngữ cảnh (không nhãn nổi) · 35 phòng cao 06. Ảnh 20 chụp khi phản hồi GLB được làm chậm 2.5 s để thấy trạng thái tải; tiến độ vẫn là trạng thái thật.

### 13.4 Trạng thái từng mục
| # | Mục | Trạng thái |
|---|---|---|
| 1 | Cửa 11 phòng | PASS |
| 2 | Cột chắn vàng đồng + nhung đỏ | PASS |
| 3 | Sảnh chờ + sách dập nổi tự mở | PASS |
| 4 | Web UI | PASS (chỉ sửa điểm yếu) |
| 5 | Cột trong phòng | PASS |
| 6 | Cột lớn phình gần đỉnh | PASS (lỗi có thật, đã sửa) |
| 7 | Mái vòm | PASS |
| 8 | Cổng chính vòm | PASS |
| 9 | Ánh sáng phân lớp | PASS (render); hiệu năng UHD thật: NOT TESTED |
| 10 | Bệ tròn + căn chân bộ xương | PASS |
| 11 | Chân thực phòng | PASS (trình bày; hiện vật vẫn "chờ GLB" như trước — thuộc Phase 2) |
| 12 | Bỏ nhãn nổi | PASS |
| 13 | Khung tranh | PASS |
| 14 | Nguyên tắc thực hiện | PASS |
| 15 | Nghiệm thu: build, test, báo cáo, ảnh | PASS; FPS trên UHD 620/730 thật: NOT TESTED |

**READY FOR USER ACCEPTANCE** — mọi mục đã xử lý và kiểm chứng trong SwiftShader; riêng FPS trên máy UHD thật cần anh/chị đo lại.

## 14. Final Completion, Refinement & QA (02/12/2026)

Nguyên tắc: không khởi động lại dự án, không sang Phase 2, không merge PR #1. Không tạo Manager/Factory/Renderer/Design System trùng lặp: cổng chính dùng lại `DoorFactory` + `bayMatrix`, cột dùng lại `ColumnFactory`, ánh sáng mở rộng `LightingRig`, UI dùng token `theme.css`. `AudioManager` là hệ âm thanh đầu tiên của dự án (trước đó không có).

### 14.1 Thay đổi chính
| Phần | File | Nội dung |
|---|---|---|
| Bộ xương | `hallConfig.js` (`skeleton.final`, `clearance`), `RotundaHall.#fitScale` | Yêu cầu ×1.5, nhân đúng một lần qua `#fitScale`. Đo được: ×1.5 xuyên mái vòm (chạm vòm tại r 9.0 m, y 23.1 m). Anh Nghĩa chọn **×1.04 = mức tối đa** còn chừa 1 m dưới mái: kích thước 21.59 → 22.46 m, đỉnh 22.2 → 23.06 m. Bệ giữ nguyên. |
| Cọc chắn | `RotundaHall.#buildPlinth` | Đồng thau bóng hơn (`0xffd36a`, roughness .09, clearcoat .85, envMapIntensity 2.1), nhung đỏ tươi hơn (`0xb3122c`, sheen `0xff5a6e`), không emissive. |
| Cổng chính | `hallConfig.gate.scale`, `RotundaHall.#gateMatrix/#gateGap/#measureGate` | Yêu cầu ≈×1.5 "nếu kiến trúc cho phép". Đo: ×1.5 xuyên architrave (−1.25 m). Giới hạn đo được: ×1.31 (architrave), ×1.35 (cột). Chọn **×1.28**: vòm 5.51×7.00 → 7.05×8.96 m, khoảng mở 2.66×6.03 → 3.40×7.72 m, cửa 2.66×3.34 → 3.40×4.28 m (cùng hệ số, không méo). Khoảng mở tường, chỉ tường, gờ đồng đều chừa đúng lỗ; bảng thương hiệu vào ô bán nguyệt. Cổng 11 phòng giữ nguyên. |
| Nhìn xuyên hai chiều | `src/architecture/SeeThrough.js` (mới), `RotundaHall.#buildPassages/#scheduleCaptures`, `GalleryDressing.js`, `v5-app.js` | Một renderer: chụp MỘT lần cảnh thật (render-to-texture HalfFloat, chiếu lệch trục khớp đúng vách) rồi dán lên vách cuối hành lang ngắn sau cửa. Sảnh: chụp 11 tầm nhìn khi rảnh (350 ms/ảnh). Phòng: chụp khi phòng dựng xong. Trước khi có ảnh, cổng hiện ảnh dự phòng. Bộ nhớ đo được ≈ 22 MB GPU cho 14 ảnh. |
| Cột | `ColumnFactory` (không đổi) | Kiểm tra lại: astragal 0.111 m so với chuẩn 0.123 m → không phình (test final-delta). |
| Đầu cột | `HallOrnament.ressautPanelGeometry` | Khối vuông trên đầu cột: phù điêu ammonite + pano bolection + chuỗi hạt (12 khối). |
| Mái vòm | `HallOrnament.pateraGeometry`, `RotundaHall` | Bỏ 140 hoa hồng; thay bằng patera hình học tiện tròn; màu thạch cao `0xf3eee4`, gờ `0xede5d5` hài hoà với tường. |
| Panorama phòng | `GalleryDressing.js` | Phủ trọn vách cong π rad, chạm hai đầu, ray mạ vàng chạy hết cung; cắt ảnh ≥ 0.72 để độ giãn ≤ 1.71. |
| Ánh sáng | `LightingRig.js`, `src/lighting/LightBeams.js` (mới) | Phân lớp ambient / accent / architectural / uplight. `floor-uplight.glb` (AR-06) đặt thật: 1 trên bệ + 12 chân cột; chỉ 1 nguồn sáng thật (đèn bệ), 12 đèn chân cột là chùm giả. Chùm sáng nhìn thấy: 1 InstancedMesh cộng sáng = 1 draw call cho 15 chùm. Phòng giữ 4 lớp + chùm nhấn hiện vật. Sảnh Low: 6 nguồn sáng; phòng: 7. |
| Sảnh chờ | `index.html` (`#bootCover`), `src/ui/Lobby.js` | Khung hình đầu chỉ logo + "Đang tải và cập nhật tài nguyên…", sổ tay ẩn đến khi tải xong. Sách đóng trùng đúng khung trang phải của sổ tay mở (565×735 px), không nhảy scale. Giữ tiến độ thật. |
| Menu chọn phòng | `HudShell.buildRoomMenu`, `theme.css` | Nút và phím **M**: lớp phủ 12 thẻ (sảnh + 11 phòng), điều khiển bàn phím (mũi tên + Enter, Esc), focus phòng hiện tại; dùng lại `#roomList` và màn tải. |
| Âm thanh | `src/audio/AudioManager.js` (mới), `main.js`, `HudShell.js` | Bus master/bgm/ui/narration/env. 36 SFX trong `SFX_REGISTRY` (21 dùng ở Phase 1), đường dẫn khớp manifest. BGM duy nhất `assets/audio/music/bgm-rotunda-of-life.mp3`: lặp, không khởi động lại khi đổi phòng, giảm còn 30 % khi thuyết minh, tạm dừng khi phát phim và phát tiếp đúng vị trí, chỉ bắt đầu sau thao tác đầu tiên. Thiết lập: Master 80 / BGM 25 / UI 60 / Thuyết minh 100 / Môi trường 35, tắt tiếng, bật/tắt âm hover, khôi phục mặc định, lưu `rotunda-audio-v1`. |
| Toàn màn hình | `HudShell.js`, `theme.css` | Fullscreen API thật; nếu bị chặn thì chuyển sang toàn khung nhìn (`hp-viewport-fs`). Giữ camera, không dựng lại cảnh, nhạc không khởi động lại. |
| Hiệu năng | `v5-app.js rotundaPerf`, `HudShell.buildDebugPanel` | Bảng **F3**: FPS, frame time, draw call, tam giác, DPR, độ phân giải 3D, render scale, preset, số nguồn sáng, không gian. |
| Skill | `.claude/skills/ui-ux-pro-max/` (mới), `.claude/skills/web-design-guidelines/command.md` | Cài từ github.com/nextlevelbuilder/ui-ux-pro-max-skill (MIT, chỉ file văn bản, có `SOURCE.md`). Tải `command.md` từ vercel-labs/web-interface-guidelines và lưu cục bộ. |
| Manifest | `config/assets-manifest.json` | Thêm AR-06 `floor-uplight`, AU-BGM và 36 mục `SFX-<tên>`: tổng 186 mục, 115 có sẵn. |

### 14.2 Kiểm thử (bản build, Chromium headless + SwiftShader)
- `tools/tests/final-completion.cjs` (mới) **34/34 PASS**: khung hình đầu, sách đóng khớp, tiến độ thật, autoplay policy, 36 SFX, BGM (lặp, không khởi động lại, duck, dừng/tiếp tục khi phim), thiết lập âm thanh (lưu, khôi phục, tắt tiếng), menu chọn phòng (chuột + bàn phím), tỉ lệ cổng, cửa không méo, bộ xương không xuyên mái, đèn hắt sàn, chùm sáng, mái vòm, đầu cột, nhìn xuyên hai chiều, panorama, toàn màn hình, F3, không lỗi JS. Kết quả: `final-completion-results.json`.
- Hồi quy: chức năng V5 **27/27 PASS**, HUD **18/18 PASS**, Final Delta **18/18 PASS**. Riêng test chức năng mục "Menu sách hiển thị khi mở" nay chờ `html.booted` thay vì 1 s cố định, vì sổ tay cố ý chỉ hiện sau khi tải xong (yêu cầu mới).
- Số đo SwiftShader (CPU, không phản ánh GPU thật): sảnh Low 59 draw call, ≈ 1.03 triệu tam giác, render scale 0.82, FPS 3.4. **Chưa đo trên Intel UHD 620 / UHD 730 thật.**

### 14.3 Ảnh nghiệm thu (`docs/screenshots/phase-1/40…50`)
40 khung hình đầu · 41 sổ tay mở · 42 bộ xương ×1.04 · 43 cổng chính ×1.28 · 44 mái vòm patera · 45 nhìn xuyên cổng phòng + đèn hắt chân cột · 46 menu chọn phòng · 47 panorama phủ trọn vách cong · 48 từ phòng 07 nhìn ra sảnh · 49 bảng F3 · 50 thiết lập âm thanh.

### 14.4 Trạng thái từng mục
| # | Mục | Trạng thái |
|---|---|---|
| 1 | Bộ xương ×1.5 | PARTIAL: áp dụng ×1.04 (mức tối đa đo được, anh Nghĩa đã duyệt); ×1.5 xuyên mái |
| 2 | Cọc chắn đồng + nhung | PASS |
| 3 | Cổng chính ≈×1.5 | PARTIAL: ×1.28 (giới hạn architrave ×1.31); cổng phòng giữ nguyên |
| 4 | Nhìn xuyên sảnh ⇄ phòng | PASS (ảnh chụp tĩnh, không phải cảnh sống) |
| 5 | Cột không phình | PASS |
| 6 | Phù điêu khối đầu cột | PASS |
| 7 | Mái vòm bỏ hoa, hài hoà màu | PASS |
| 8 | Panorama phủ trọn vách cong | PASS (giãn ngang ≤ 1.71) |
| 9 | Chân thực phòng | PASS (hiện vật GLB vẫn thuộc Phase 2) |
| 10 | Menu chọn phòng | PASS |
| 11 | Ánh sáng phân lớp + đèn hắt sàn + chùm sáng | PASS (render); độ đậm chùm trên màn hình thật: NOT TESTED |
| 12 | Sảnh chờ + sách | PASS |
| 13 | UI premium + skill | PASS (đã cài cả hai skill) |
| 14 | Âm thanh toàn cục | PASS (headless); nghe thật trên loa: NOT TESTED |
| 15 | Toàn màn hình | PASS (headless); trên trình duyệt thật: NOT TESTED |
| 16 | Hiệu năng + F3 + kiểm thử | PASS cho test và F3; FPS trên UHD 620/730: NOT TESTED |

Giới hạn còn lại: file `HPEduVerse_UI_Sound_Effects_ElevenLabs.xlsx` không có trong repo nên SFX gán theo tên file. `loading-ready` không kêu ở lần tải đầu (trình duyệt chặn âm thanh trước thao tác), các lần chuyển cảnh sau vẫn kêu. Nhìn xuyên là ảnh chụp một lần, nên người/vật chuyển động phía bên kia không hiện.

**READY FOR FINAL USER ACCEPTANCE**

## 15. Chỉnh sửa sảnh đợt 2 (02/12/2026, sau nghiệm thu thử)

| Yêu cầu | Đã làm | File |
|---|---|---|
| Bỏ đèn sàn hiện tại ở sảnh | Bỏ đèn hắt trên bệ + 12 đèn chân cột và chùm của chúng. | `RotundaHall.js`, `LightingRig.js` |
| Đèn sàn mới quanh bệ hoá thạch | Phân tích `floor-uplight.glb` (giải nén Draco, dò vùng emissive của mặt kính): đầu đèn chiếu về +z, ngóc **19.3°**, tâm kính (0, −0.105, −0.327). 8 cụm trên mặt bệ (r 6.55 m, cao 0.5 m), quay để đầu đèn **hướng tâm**; SpotLight + chùm nhìn thấy đi đúng trục pháp tuyến mặt kính nên dải sáng khớp độ nghiêng cụm đèn. Nguồn sáng thật: Low 4 (xen kẽ), High 8. | `RotundaHall.#loadFloorLights`, `LightingRig.setFloorLights` |
| Bật/tắt toàn bộ đèn chiếu | Công tắc chung `src/lighting/LightSwitch.js` (lưu `rotunda-lights-v1`). Nút trên thanh công cụ, mục Thiết lập, phím **L**. Tắt: đèn rọi ray, đèn hắt mái, đèn sàn, dải cove, chùm sáng, kính đèn, đèn tường; trong phòng tắt toàn bộ spot + chùm. Độ sáng khung hình đo được: sảnh −14 %, phòng 07 −18 %. | `LightSwitch.js`, `HudShell.js`, `LightingRig.js`, `v5-app.js`, `GalleryDressing.js` |
| Giếng trời đóng/mở | Phím **O** / nút / Thiết lập. Đóng: nắp che oculus, tắt ánh sáng trời, nền còn 30 %, phản xạ môi trường còn 28 %; phòng: trần kính tối, ánh sáng trời giảm. Sảnh −39 %, phòng −28 %; tắt cả hai: sảnh −61 %. | như trên + `scaleEnvironment` |
| Bỏ hoa văn trên ô mái vòm | Bỏ patera + núm đồng trong 140 ô coffer; ô chỉ còn các bậc lõm. | `RotundaHall.#buildOrnaments` |
| Dải nối mái vòm dùng `assets/textures/ornament/dome-frieze` | Đã dựng dải texture bám mặt cầu (chân vòm → viền đồng), lặp theo tỉ lệ ảnh. **File chưa có trong repo**: manifest TX-19 `available:false`, cảnh giữ vòng lá cũ, không phát sinh lỗi tải. Khi có file: đặt đúng đường dẫn, đổi `available`. | `RotundaHall.#buildDomeFrieze`, `config/assets-manifest.json` |
| Trụ lớn biến dạng ở đỉnh thân | Thân GLB có vòng cổ méo và loe 0.48 m, rộng hơn đáy đầu cột 0.45 m. Thay bằng thân tiện procedural: đáy khớp đỉnh chân cột (0.43 m), entasis thu còn 92 %, 24 rãnh khía, cổ cột + astragal tròn (0.437 m), cavetto loe khớp đúng đáy đầu cột (0.451 m). Dùng chung cho cột trong phòng. | `ColumnFactory.shaftLathe` |
| Trụ lớn màu trắng sứ | Chân, thân, đầu cột: trắng sứ `#f8f7f3`, men bóng (roughness ≈ 0.22–0.24), giữ normal map hoa văn. | `ColumnFactory.#makeMaterials` |
| Bỏ toàn bộ UI SFX | `UI_SFX_ENABLED = false`: không tải, không phát; ẩn thanh "Hiệu ứng giao diện" và mục âm hover. Hạ tầng giữ lại để gắn bộ mới. | `AudioManager.js`, `HudShell.js` |
| Reverb nhạc nền | ConvolverNode với đáp ứng xung tổng hợp kiểu sảnh đá lớn: RT60 3.4 s, pre-delay 28 ms, tắt dần tần cao; khô 0.74 / vang 0.46. Duck, dừng khi phim, không khởi động lại vẫn giữ. | `AudioManager.js` |

Kiểm thử (SwiftShader): Final Completion **39/39** (thêm đèn sàn, công tắc đo độ sáng thật, giếng trời, mái vòm, cột, reverb, UI SFX tắt), chức năng V5 **27/27**, HUD **18/18**, Final Delta **18/18**. Ảnh `docs/screenshots/phase-1/60…69`. Sảnh Low nay có 9 nguồn sáng (thêm 4 đèn sàn thật). **FPS trên UHD 620/730 thật: NOT TESTED**; nghe reverb trên loa thật: NOT TESTED.

## 16. Sửa hiệu ứng mở sách, UI khảo cổ, QA và kế hoạch tài nguyên Phase 2 (02/12/2026, đợt 3)

Phạm vi: chỉ Phase 1. Không merge PR #1, không chuyển sang Phase 2. Kiến trúc, ánh sáng và âm thanh của đợt 2 giữ nguyên.

### 16.1 Bảng trạng thái 11 nhiệm vụ

| # | Nhiệm vụ | Trạng thái | Bằng chứng |
|---|---|---|---|
| 01 | Sửa hiệu ứng mở sách | **PASS** | Một máy trạng thái `BOOT → LOADING → BOOK_CLOSED → BOOK_OPENING → BOOK_OPEN (+ERROR)`. Một timeline WAAPI trên biến `--p` điều khiển cả bìa (rotateY −180·p) và thân sách (dịch p·w/2), nên hai phần luôn đồng bộ. Kết thúc theo `anim.finished`, không dùng setTimeout cố định (chỉ có watchdog an toàn). Sổ tay `inert` và ẩn cho tới BOOK_OPEN. Đo ở 25/50/75/95 %: không lộ nội dung, không bấm xuyên (ảnh 70–75) |
| 02 | Bìa T. rex | **PASS** | `assets/ui/book-cover.webp` (1086×1448), `object-fit: contain`, không lật, một ảnh, bỏ SVG khủng long cũ, không có âm thanh sách |
| 03 | Dome-frieze | **PASS** | File thật là `assets/textures/ornament/dome-frieze.webp` (không phải thư mục). Thay vòng lá acanthus, lặp đối xứng 26 lần (số chẵn nên liền mạch), dải 10,32–11,70 m. Chỉ có basecolor, chưa có normal/roughness |
| 04 | Dây nhung đỏ | **PASS** | `#d01530`, sheen, roughness 0,88, không emissive. TX-13 (xám) dùng làm bump thay vì nhân màu |
| 05 | UI khảo cổ cao cấp | **PASS** (cần bạn duyệt mắt) | Ý tưởng "sổ đăng ký hiện vật": mã 00–11 trong khung đồng, con dấu trạng thái, mục lục có dòng dẫn chấm như sách in. Mở rộng token sẵn có trong `theme.css`, không tạo hệ thiết kế thứ hai |
| 06 | Học tập | **PASS** | Bốn nhóm (Khám phá · Học tập · Bảo tàng của tôi · Thiết lập) có trong cả sổ tay và menu điều hướng. Sáu mục Học tập đọc tiến độ thật; mục chưa có nội dung ghi Phase 2/3 |
| 07 | Bảo tàng của tôi | **PASS** | Bộ sưu tập (hồ sơ mẫu vật / phục dựng), Legacy of Life, phục dựng T. rex, thành tựu tính từ dữ liệu đã lưu, chứng nhận khóa tới 12/12. Không mở khóa giả |
| 08 | QA | **PASS** (SwiftShader) | 17 kiểm tra ở 1366×768, 1600×900, 1920×1080. Sửa 2 lỗi P1 (16.3). Chưa thử trên máy thật |
| 09 | Phương án bố trí | **PASS** (kế hoạch) | `docs/PHASE-2-EXHIBIT-PLAN.md` + sheet 04 của workbook. Chưa triển khai hiện vật |
| 10 | Excel tài nguyên | **PARTIAL** | `docs/HPEduVerse_Resource_Collection_Phase2.xlsx` đủ 5 sheet. Không đối chiếu được `docs/HPEduVerse_Danh_muc_tai_nguyen_bo_sung.xlsx` vì file không có trong repository |
| 11 | Hiệu năng và hồi quy | **PARTIAL** | Đã đo trên SwiftShader (16.4). **Chưa đo FPS trên Intel UHD 620 thật** |

### 16.2 Thay đổi mã

| Phần | File |
|---|---|
| Máy trạng thái sách, timeline `--p`, bìa | `src/ui/Lobby.js`, `src/ui/theme.css` (khối `.lobby-book`) |
| Bốn nhóm, Học tập, Bảo tàng của tôi, bản đồ và chọn phòng, đặt lại tiến độ | `src/ui/LearningHub.js` (mới, chỉ là lớp hiển thị), `src/ui/HudShell.js` (menu điều hướng), `src/main.js` |
| Cầu nối dữ liệu V5 chỉ đọc (`window.rotundaLearning`), lưu phòng gần nhất `rotunda-session-v1`, `window.rotundaSceneStats()` | `src/legacy/v5-app.js` (cuối tệp). Key `rotunda-learning-*` giữ nguyên |
| Frieze, nhung | `src/hall/RotundaHall.js` |
| Workbook + phương án | `tools/build-resource-workbook.py`, `docs/HPEduVerse_Resource_Collection_Phase2.xlsx`, `docs/PHASE-2-EXHIBIT-PLAN.md`, `config/assets-manifest.json` (ghi chú SK-02, MU-P09/P10, `phase2Collection`) |
| Kiểm thử | `tools/tests/book-ui.cjs` (mới, 25 kiểm tra), `tools/tests/final-completion.cjs` (cập nhật điều kiện sách đóng ở giữa) |

### 16.3 Lỗi tìm thấy khi QA

| Mức | Lỗi | Xử lý |
|---|---|---|
| P1 | Lớp mờ của menu trái nằm ở `<body>` còn menu nằm trong `.layout` (position: fixed, ngữ cảnh xếp lớp riêng), nên lớp mờ che và chặn chuột trên toàn bộ menu điều hướng | Đặt lớp mờ cùng ngữ cảnh với menu |
| P1 | Mở Thiết lập từ sổ tay: ngăn Thiết lập bị sổ tay (z 45) che | Ngăn Thiết lập chuyển ra `<body>`; khi mở trên sổ tay thì nâng lên trên |
| P2 | Mục lục sổ tay bị tràn chữ ở "Bản đồ và chọn phòng" | Bỏ chú thích phụ |
| P2 | Mô tả GLB T. rex sai ("chưa có trong kho") | Sửa: file có nhưng thiếu 12 node PART |
| — | Phím M/L/O/W/↑/E khi đang mở hộp thoại | Đã kiểm: không tác động không gian 3D |
| — | Esc, Tab và phím mũi tên trong tab, focus khi đóng | Đã kiểm: Esc đóng đúng lớp trên cùng; mũi tên đổi tab và giữ focus |

### 16.4 Hiệu năng (SwiftShader, CPU — không phải số của GPU thật)

Sảnh, chế độ Low, góc lối vào, 1600×900, render scale 0,82: **104 draw call, 1,93 triệu tam giác vẽ**, 51 shader program, 74 geometry, 86 texture. Số liệu lấy sau khi tải xong. Ở những khung hình đang chụp ảnh nhìn xuyên cổng, số đếm có thể gấp đôi vì `renderer.info` cộng dồn trong lúc chụp; đó là sai số đo, không phải chi phí mỗi khung.

| Hạng mục | Số lượng |
|---|---|
| Mô hình đèn (chỉ hình dáng, không phát sáng) | 8 `floor-uplight.glb` quanh bệ, đèn rọi ray `track-spot.glb`, đèn tường `wall-sconce.glb` |
| Nguồn sáng thật đang bật | 9 (hemi, trời, 2 accent, 4 đèn sàn thật cho 8 thân đèn, cùng domeWash) |
| Nguồn đổ bóng | 1 (ánh sáng trời, shadow map 1024²) |
| Chùm sáng thấy được | 1 draw call cho 10 chùm (2 ray + 8 sàn), additive, không thêm đèn |

`window.rotundaSceneStats()` (mới) cho thấy tam giác của sảnh tập trung ở **12 vòm `arch.glb` (960 nghìn, 44 %)** và **28 cột (625 nghìn, 28 %)**. Nếu máy UHD 620 thật không đạt 30 FPS ở Low, bước đầu tiên nên làm là thêm bậc Low nhẹ hơn cho `arch.glb` (hiện 80 nghìn mỗi vòm) bằng `npm run derive-assets`, không đổi kiến trúc.

### 16.5 Kiểm thử

Tất cả chạy trên bản build hiện tại (SwiftShader):

| Bộ kiểm thử | Kết quả |
|---|---|
| `tools/tests/book-ui.cjs` (mới) | **25/25 PASS**: từng frame sách, đồng bộ bìa và thân sách, giảm chuyển động, đổi kích thước giữa chừng, tải lại, mạng chậm, bìa, frieze, nhung, bốn nhóm, Học tập, Bảo tàng của tôi, phím khi có hộp thoại, menu điều hướng |
| `tools/tests/final-completion.cjs` | **39/39 PASS** (điều kiện sách đóng cập nhật: nằm giữa thay vì đè lên trang phải) |
| `tools/tests/final-delta.cjs` | **18/18 PASS** |
| `tools/tests/hud.cjs` | **18/18 PASS** |
| Kiểm thử chức năng V5 (27) | **27/27 PASS**. Lần chạy đầu 26/27: điều kiện cũ coi mọi key `rotunda*` khác `rotunda-learning-*` là lỗi, nên báo lỗi khi gặp key mới `rotunda-session-v1`. Đã sửa điều kiện: key V5 vẫn còn và chỉ thêm các key Phase 1 đã biết. Chạy lại đạt 27/27 |
| QA nhiều độ phân giải (17) | **17/17 PASS** |

Ảnh mới (chỉ phần đã thay đổi), `docs/screenshots/phase-1/`: 70 sách đóng, 71–74 đang mở 25/50/75/95 %, 75 sổ tay mở với mục lục bốn nhóm, 76 chứng nhận, 77 phục dựng T. rex, 78 Học tập, 79 menu điều hướng bốn nhóm.

### 16.6 Việc cần bạn

- Thu thập 3 mục P0 và 18 mục P1 trong sheet `02 Cần thu thập`. Mục P1 gồm cả bản xuất lại `trex-skeleton-grouped.glb` có 12 node PART. P2 và Tùy chọn có thể để sau.
- Đặt `docs/HPEduVerse_Danh_muc_tai_nguyen_bo_sung.xlsx` vào repository nếu muốn đối chiếu thêm.
- Đo FPS trên máy UHD 620 (F3) ở sảnh và phòng 07, chế độ Low.
- Duyệt mắt sổ tay, menu và hai hộp thoại Học tập / Bảo tàng của tôi.

**Trạng thái: chưa ghi READY FOR FINAL USER ACCEPTANCE.** Lý do: nhiệm vụ 10 và 11 mới đạt một phần (thiếu file đối chiếu, chưa đo trên máy thật).

## 17. Master Implementation Directive (02/12/2026) — WP-A → WP-F

**Trạng thái tổng: PARTIAL IMPLEMENTATION — PENDING ASSETS · PENDING HARDWARE VERIFICATION.**
Phần kỹ thuật khả thi đã triển khai và kiểm thử (SwiftShader). Chưa đủ điều kiện READY: còn thiếu tài nguyên bắt buộc (phim, thuyết minh, một số GLB), chưa đo trên Intel UHD 620 thật, giao diện mới chưa được người dùng duyệt bằng mắt.

Commit theo nhóm: `e3da6f4` WP-A (đo GLB) · `cee5b0f` WP-B (bản đồ) · `fd958f3` WP-C · `c683703` WP-E · `d9b6ffd` WP-D · `40a8e56` WP-B (HUD) · `13ac671` WP-A (Excel) · commit WP-F (báo cáo, test).

### 17.1 Trạng thái theo mục

| Mục | Trạng thái | Căn cứ |
|---|---|---|
| §2 Master Checklist | PASS | `tools/sync-master-checklist.py` đối chiếu 305 mục, ghi F/O/S qua XML (giữ 3 dropdown, 4 vùng CF, 2 merge, 9 sheet, ID); LibreOffice tính lại Tổng quan khớp: Chưa thu thập 99 · Đã thu thập 16 · Đã tích hợp 121 · Cần kiểm kê 0 · Cần sửa 3 · Tạm hoãn 48 · Không cần 18. Workbook 32 mục của đợt trước không có trong repo nên không đối chiếu được. |
| §3 32 GLB mới | PARTIAL | 31/32 nạp và hiển thị trong phòng (Low/High dẫn xuất cho file nặng; skinned mesh xử lý riêng). `archaeopteryx-fossil.glb` **Cần sửa**: không texture/UV, specular-glossiness → tấm trắng; tủ ghi "chờ xuất lại". Kiểm tra khoa học (giải phẫu, giấy phép) NOT VERIFIED — cần chuyên môn/nguồn. |
| §4 Sảnh + 11 phòng | PARTIAL | Hiện vật có file đều được đặt (bảng 17.3). Vị trí thiếu file giữ bệ/tủ trống có nhãn. Tranh cổng 09/10 không nạp vì tên đuôi kép `.webp.webp` (Cần sửa, không tự đổi tên file người dùng). Dome-frieze, dây nhung: giữ như đợt trước (PASS ở baseline), không sửa thêm. |
| §5 Phòng 11 | PASS (kỹ thuật) / NOT VERIFIED (khoa học) | Erectus và sapiens toàn thân trên bệ chính; hộp sọ + chân dung trên bệ đá (GLB đã có giá gỗ riêng, không thêm giá trùng); nhãn "chuỗi so sánh, không phải đường thẳng tổ tiên", "phục dựng"; `human-reference` chỉ ở studio tỉ lệ. |
| §6 Bản đồ | PASS | Mặt bằng vẽ từ `hallConfig.js` (bệ tròn r 7,2 m, lan can r 8,0 m, 11 cổng + cổng chính theo góc thật); đối chiếu ảnh từ trên xuống `docs/qa/map/hall-topdown.jpg` ↔ `hall-map.jpg`. Phòng và My Museum vẽ từ cùng dữ liệu va chạm. |
| §7 Minimap | PASS | Mũi tên vị trí + hướng; test 0/90/180/270° (`docs/qa/map/minimap-0-90-180-270.jpg`); thu gọn được; đổi mặt bằng khi chuyển phòng; cổng đã giám định / đã ghé / chưa ghé. |
| §8 Bộ biểu tượng | PASS (kỹ thuật) / chờ duyệt mắt | SVG nét 1,6 px theo currentColor (kem/đồng), không emoji; mỗi nút có aria-label + tooltip (hover và focus bàn phím). Một bộ duy nhất trong `HudShell.js`. |
| §9 HUD | PASS (kỹ thuật) / chờ duyệt mắt | Trên trái tên không gian · trên phải bản đồ · trái thanh biểu tượng thu gọn được · dưới trái tiến độ Legacy · dưới phải Sổ giám định + Trợ giúp (H) · dưới giữa chỉ thẻ hành động ngữ cảnh; lời nhắc tự do mờ sau 7 s. `Overlays.js`: trả focus về nút mở, giữ Tab, Esc, chặn click xuyên. Low tắt blur. Không chồng lấn ở 1366/1600/1920 (test). Ảnh trước/sau `docs/qa/hud/`. |
| §10 My Museum | PASS (kỹ thuật) / chờ duyệt mắt | Cổng aedicule 3D trong sảnh ở 345° (giữa cổng chính và cổng 11, ngoài lan can, không chắn cổng/lối đi): bậc, cột ColumnFactory, cửa DoorFactory, bảng tên. Vào bằng đi bộ, click, thẻ ngữ cảnh, bản đồ, menu. Phòng gallery chữ nhật 28×34 m (chọn chữ nhật vì 12 tủ xếp chữ U theo thứ tự 00→11 và vách Legacy ở cuối trục nhìn): bệ T. rex trung tâm, 12 tủ kỷ vật (chưa mở / đã trưng bày / chờ mô hình), vách Legacy 6×2, bảng Thành tựu và Chứng nhận. Ra về đúng trước cổng. |
| §11 Legacy of Life | PASS | 12 ảnh `assets/rewards/trex-parts/` (mảnh i ↔ không gian i−1); bài giám định 10/16 câu, đạt ≥ 8, không thưởng trùng; nút phục dựng chỉ bật ở 12/12; hiệu ứng 7 s (giảm chuyển động 0,6 s, có nút bỏ qua), SFX `trex-assembly`; nạp `assets/exhibits/07/trex-skeleton.glb`; chỉ lưu `rotunda-legacy-v1` khi tải thành công; lỗi → thử lại, không mất mảnh. Grouped GLB: NOT REQUIRED. |
| §12 Học tập | PASS | Giữ 4 nhóm/6 mục; kết quả giám định có lời giải từng câu, "Đề mới", liên kết My Museum; test hồi quy book-ui/final-completion đạt. Dữ liệu khoa học mới (6 loài bổ sung) gắn cờ chờ duyệt, không có nguồn tự tạo. |
| §13.1 Phim | BLOCKED (thiếu file) | Trình phát `FilmPlayer.js`: kiểm tra HEAD khi mở, `preload="none"`, trạng thái tải/lỗi; chưa có `assets/videos/*.mp4` → báo "chưa có phim", không phát video giả; ô YouTube V5 giữ nguyên. Đường dẫn có file đã kiểm bằng clip thử tạm trong `dist/` (đã xoá). |
| §13.2 Thuyết minh | BLOCKED (chờ duyệt kịch bản) | Chưa thu âm theo yêu cầu "chỉ sau khi kịch bản được duyệt"; đọc giọng máy V5 vẫn hoạt động. |
| §13.3 Âm thanh | PASS | Một BGM; 10 SFX chính thức ở `assets/audio/ui/` (checklist ghi `assets/audio/sfx/`, không di chuyển file). Sự kiện cũ ánh xạ vào bộ 10 hoặc im lặng; bộ 36 SFX cũ không khôi phục. Kết quả giám định: đúng/sai → đóng dấu → mở khoá/hoàn thành. |
| §14 Hiệu năng | PARTIAL / Hardware Verification: **PENDING** | Đo SwiftShader (bảng 17.4). F3 bổ sung texture/geometry, shader program, bộ nhớ JS. Chưa tối ưu thêm `arch.glb` (sảnh Low vẫn 108 draw call, 1,84 triệu tam giác); hướng dẫn đo máy thật: `docs/HARDWARE-VERIFICATION.md`. |
| §15 Khoa học & AI | PARTIAL | Nhãn loại hiện vật (hóa thạch / bản sao / phục dựng / dấu vết…), Dimetrodon không ghi là khủng long, dấu chân là hóa thạch dấu vết, thiên thạch "mẫu đại diện". Ghi nhận công cụ AI: `docs/AI-USAGE.md`. Nguồn/giấy phép từng GLB: NOT VERIFIED. |
| §16 Test | PASS | 127/127 test cũ + 23 test mới (bảng 17.5). |

### 17.2 Tài nguyên (WP-A)

- Kiểm kê: `docs/asset-audit/INVENTORY.md` (thiếu thật 99, chờ chuyển 2, cần sửa 3, đề nghị tài nguyên P0/P1 kèm prompt, yêu cầu kỹ thuật, tiêu chí nghiệm thu, phương án thay thế), `docs/asset-audit/master-audit.json` (căn cứ từng dòng).
- Bằng chứng GLB: `docs/asset-audit/glb-inspection.json` (71 GLB: tam giác, vật liệu, texture, UV, normal), `assets-derived/derive-report.json` (Low/High), contact sheet 3 góc nhìn `docs/asset-audit/contact/` (trang QA `tools/qa/glb-contact.html`).
- Chờ chuyển vào repo (người dùng đã chuẩn bị): `assets/rewards/04-dimetrodon-skull.glb`, `assets/textures/acoustic/basecolor.webp`.
- Cần sửa: `archaeopteryx-fossil.glb` (xuất lại có texture, metal/rough), `assets/murals/09-portal.webp.webp`, `10-portal.webp.webp` (đổi tên bỏ đuôi kép).

### 17.3 Hiện vật đã đặt trong 11 phòng (Low, đo bằng `rotundaExhibits()`)

| Phòng | GLB đã nạp | Draw call / tam giác |
|---|---|---|
| 01 | anomalocaris, trilobite, hallucigenia, opabinia, anomalocaris-fossil, 2 mẫu treo tường | 78 / 586k |
| 02 | dunkleosteus, tiktaalik, acanthostega, dunkleosteus-fossil | 71 / 362k |
| 03 | arthropleura, meganeura, lepidodendron, fern-fossil, coal-specimen, lepidodendron-fossil, 2 mẫu treo tường | 98 / 580k |
| 04 | dimetrodon-skeleton, dimetrodon, lystrosaurus, edaphosaurus, inostrancevia, glossopteris-fossil | 75 / 504k |
| 05 | plateosaurus-skeleton, plateosaurus, coelophysis, early-dino-track | 71 / 384k |
| 06 | brachiosaurus-skeleton, brachiosaurus, stegosaurus, ceratosaurus, archaeopteryx (archaeopteryx-fossil chờ xuất lại) | 78 / 367k |
| 07 | trex-skeleton, trex, triceratops, ankylosaurus, trex-tooth | 75 / 363k |
| 08 | mosasaurus-skeleton, ammonite | 71 / 572k |
| 09 | meteorite (mẫu đại diện), kpg-layer | 123 / 539k |
| 10 | mammoth-skeleton, mammoth, mammoth-tusk | 71 / 280k |
| 11 | homo-erectus, homo-sapiens, hominin-skull, 2 chân dung, stone-tool | 73 / 560k |

Ảnh: `docs/qa/rooms/` (sảnh + 11 phòng), `docs/qa/my-museum/` (cổng, bên trong, tủ, vách Legacy 12/12 và 3/12, hiệu ứng phục dựng, lỗi tải, bộ xương trên bệ, quay về sảnh).

### 17.4 Hiệu năng (SwiftShader, CPU — không phải FPS GPU thật)

Thiết bị đo: container Linux, Chromium headless + SwiftShader, cửa sổ 1600×900, đứng yên 4 s rồi đo 3 s; 12/12 mảnh và T. rex đã phục dựng (trường hợp nặng nhất của My Museum).

| Cảnh | Preset | Render | Draw call | Tam giác | Texture | Program | ms/khung (SwiftShader) |
|---|---|---|---|---|---|---|---|
| Sảnh | Thấp | 992×558 | 108 | 1.839.248 | 88 | 57 | 613 |
| Sảnh | Vừa (mặc định) | 1312×738 | 108 | 1.839.248 | 87 | 57 | 838 |
| Sảnh | Cao | 1600×900 | 108 | 4.488.015 | 94 | 74 | 1563 |
| Phòng 07 | Thấp | 992×558 | 71 | 358.342 | 107 | 90 | 215 |
| Phòng 07 | Vừa | 1312×738 | 71 | 358.342 | 107 | 90 | 328 |
| Phòng 07 | Cao | 1600×900 | 71 | 577.836 | 115 | 107 | 396 |
| My Museum | Thấp | 992×558 | 55 | 630.139 | 131 | 89 | 201 |
| My Museum | Vừa | 1312×738 | 55 | 630.139 | 131 | 89 | 273 |
| My Museum | Cao | 1600×900 | 55 | 1.161.583 | 139 | 106 | 417 |

Preset có tác dụng thật: render scale (0,62 / 0,82 / 1,0), bản GLB Low/High, số đèn sảnh (9 → 15 ở Cao), blur HUD tắt ở Thấp. Bộ nhớ JS 73 MB (Thấp/Vừa), 159 MB (Cao). GLB dùng chung qua cache AssetManager; rời cảnh giải phóng file cảnh mới không dùng (`assets.release`). Sảnh vẫn là cảnh nặng nhất; nếu UHD 620 dưới 30 FPS ở Thấp, bước tiếp theo là bản Low riêng cho `arch.glb` (≈ 44 % tam giác sảnh).

### 17.5 Kết quả test (bản build, SwiftShader)

| Bộ test | Kết quả |
|---|---|
| `tools/tests/book-ui.cjs` | 25/25 |
| `tools/tests/final-completion.cjs` | 39/39 (4 test sửa theo quyết định mới, xem dưới) |
| `tools/tests/final-delta.cjs` | 18/18 |
| `tools/tests/hud.cjs` | 18/18 |
| func (bộ chức năng V5) | 27/27 |
| `tools/tests/master-directive.cjs` (mới) | 23/23 |

Bốn test của `final-completion` khẳng định quyết định cũ "tắt toàn bộ UI SFX, 36 SFX đăng ký". Master Directive mục 13.3 thay quyết định đó bằng bộ 10 SFX chính thức, nên test được viết lại để kiểm hành vi mới: đúng 10 SFX có trong manifest, chỉ âm thuộc bộ chính thức được phát, sự kiện ngoài bộ (rê chuột, đi lại…) im lặng, mục âm rê chuột không còn trong Thiết lập. Không test nào bị nới để che lỗi.

### 17.6 Vấn đề còn mở và blocker

1. Phim 01–11 và 48+ file thuyết minh chưa có (thuyết minh chờ duyệt kịch bản).
2. `archaeopteryx-fossil.glb` cần xuất lại; tranh cổng 09/10 cần đổi tên.
3. Hardware Verification: PENDING (UHD 620).
4. Duyệt bằng mắt: HUD mới, bộ biểu tượng, My Museum.
5. Kiểm chứng khoa học và giấy phép từng GLB (NOT VERIFIED).
6. Ảnh chụp từ trên cao trong phòng đôi khi có một tam giác tối trên sàn ở góc nhìn y 7,5 m (chỉ thấy khi đặt camera trên cao); chưa xác định nguyên nhân.

### 17.7 Đề xuất bước tiếp theo

1. Người dùng duyệt ảnh `docs/qa/` và chạy `docs/HARDWARE-VERIFICATION.md` trên máy UHD 620.
2. Chép 2 file đang chờ, xuất lại archaeopteryx-fossil, đổi tên 2 tranh cổng → chạy lại `python3 tools/sync-master-checklist.py`.
3. Duyệt kịch bản thuyết minh 00–11 rồi thu âm MP3 + VTT; đưa phim Flow vào `assets/videos/`.
4. Nếu sảnh dưới 30 FPS: làm bản Low riêng cho `arch.glb` (giữ silhouette, kích thước cổng, collider).

## 18. Master Directive V2.0 (03/12/2026) — WP-G → WP-L

**Trạng thái tổng: PARTIAL IMPLEMENTATION — PENDING ASSETS.** Phần mã của V2.0 đã triển khai và kiểm thử (SwiftShader); chờ Nghia nghiệm thu bằng mắt. Còn thiếu tài nguyên (narration MP3 chờ duyệt kịch bản, 11 phim, texture tiêu âm, Archaeopteryx fossil xuất lại). `04-dimetrodon-skull.glb` đã có và đã tích hợp.
**Hiệu năng: PENDING HARDWARE VERIFICATION — DEFERRED BY USER FOR THIS SESSION.** Không cắt polygon, texture, chất lượng vật liệu hay tắt đèn để đổi hiệu năng.

Commit theo nhóm (PR #1, nhánh `phase-1a/rotunda-hall`): WP-H đèn · WP-I PaleoDex · WP-J + §III My Museum · WP-G giao diện · WP-K/L tài nguyên + ảnh trước · WP-H hiện vật + sảnh 00 · WP-L test + báo cáo.

### 18.A Consolidation Report (§III)

| Hạng mục | Trước | Sau |
|---|---|---|
| Renderer WebGL | 1 (V5) + ý định dùng renderer riêng cho PaleoDex | Vẫn 1. `src/ui/ModelViewer.js` vẽ vào vùng scissor của renderer chính rồi chép sang canvas 2D; không tạo context thứ hai. |
| Cache GLB | `AssetManager` dùng chung | Trình xem, tủ sảnh, rừng Lepidodendron đều nạp qua `assets.gltf` (cùng cache; rừng dùng lại `lepidodendron.glb`). |
| Tiến độ / phần thưởng | Đếm rải rác: `saved`, đếm phòng đã ghé (HUD), quy tắc chứng nhận trong V5 | Một nguồn: `src/data/rewards.js` (`passedCount`, `BADGES`, `badgesEarned`, `legacyPhase`, `certificateStatus`). HUD, My Museum, V5 `certificate()` và huy hiệu V5 đều gọi hàm này. Khóa lưu giữ nguyên (`rotunda-learning-v1-progress`, `rotunda-legacy-v1`), không đổi schema nên không cần migration; thêm `rotunda-hud-museum-seen` (chỉ để đánh dấu "có thành quả mới"). |
| My Museum | Cổng 3D trong sảnh + phòng 3D + dialog V5 `collection()` + tab trong Học tập | Một thành phần: `openMuseum(tab)` trong `LearningHub.js`. HUD, sổ tay, nút V5 `collectionBtn` và `collection()` cùng mở nó. Phòng 3D giữ làm chế độ xem phụ (Nghia chọn 03/12), chỉ mở từ My Museum, quay về đúng vị trí cũ. |
| Mã chết | `oldQuiz`, `oldCollection`, nút/hành động `trex-skeleton-grouped.glb` | Đã xoá (không còn tham chiếu). File GLB grouped giữ nguyên trong repo, không dùng. |
| Legacy | Có thể chạy hai lần chồng nhau | Cờ `running` + `isAssembling()`; trạng thái suy ra từ một hàm `legacyPhase`. |
| Âm thanh | 1 AudioManager | Vẫn 1. Thêm sự kiện `rotunda:duck` (đếm `ducks`), nhạc V5 gắn `data-rotunda-music` để BGM tạm dừng như phim. Không thêm SFX; không khôi phục 36 UI SFX. |
| Đèn | Đèn "trang trí" chỉ phát sáng (emissive) + 5 spot không gắn bộ đèn nào | Mỗi bộ đèn = một nguồn sáng thật có định danh (`userData.fixture`); vật liệu phát sáng dùng chung một `galleryMaterial('lamp')` theo công tắc. |
| Design system | `theme.css` (navy) | Vẫn một file token; đổi giá trị token sang bảng màu di sản, không tạo hệ thứ hai. |

Không tạo Manager, Factory, Renderer hay Design System mới.

### 18.B Trạng thái theo work package

| Mục | Trạng thái | Căn cứ |
|---|---|---|
| WP-G Giao diện di sản | IMPLEMENTED — chờ duyệt mắt | Token Antique Leather #39271D, Dark Walnut #50392C, Antique Brass #967343 (bản UI nâng 8 % độ sáng để viền đọc được trên nền da), Aged Parchment #E6D6B5, Ivory #F2EBDD, Dark Ink #302820; Coral #FF6036 chỉ cho hành động chính và vị trí "Bạn", Navy #0B2B4D cho chữ nhấn trên nền giấy. Serif tiêu đề (Noto Serif → Palatino → Georgia, đủ dấu tiếng Việt), sans nội dung (Be Vietnam Pro → Segoe UI → Noto Sans); không tải font ngoài. 33 màu navy cứng còn sót trong `theme.css` đã chuyển sang nâu da. |
| Điều hướng | IMPLEMENTED | Bốn nhóm KHÁM PHÁ · HỌC TẬP · BẢO TÀNG CỦA TÔI · THIẾT LẬP là `<details>` có biểu tượng + mũi tên, nhớ trạng thái mở; ngăn điều hướng ẩn mặc định (3D first). |
| Biểu tượng | IMPLEMENTED | "Về vị trí ban đầu" = ghim bản đồ có mái nhà; "Giếng trời" = mái vòm có giếng trời (đóng/mở là hai hình khác nhau); đèn chiếu bật/tắt là hai hình khác nhau (bỏ vạch chéo chồng lên); My Museum = Landmark. Tên truy cập + tooltip tiếng Việt cho mọi nút. |
| Bản đồ | IMPLEMENTED | Bản vẽ kiến trúc trên giấy cũ; chú giải Bạn / Cổng / Đã ghé / Đã đạt; cổng đã ghé = viền nét đứt + chấm, đã đạt = dấu ✓ (không chỉ màu) và tên truy cập "— đã đạt hồ sơ"; thu gọn được; 4 tủ tiêu bản sảnh hiện trên bản đồ và bấm được; không có điểm My Museum. |
| WP-H Kích thước hiện vật | IMPLEMENTED — chờ duyệt mắt | Bảng 18.C. Chỉnh riêng từng hiện vật, không dùng hệ số chung; Brachiosaurus sảnh giữ ×1.8. |
| WP-H Sảnh 00 | IMPLEMENTED | 4 tủ kính tiêu bản tiêu biểu theo dòng thời gian quanh sảnh: Bọ ba thùy (giữa cổng 01–02), Dấu chân khủng long sơ khai (04–05), Cúc đá (07–08), Dãy hộp sọ người (10–11). Bán kính 12,6 m (ngoài lan can 8 m, trong lối đi 15,3 m), quay mặt vào tâm, có vật cản, đèn tủ thật, điểm tương tác mở hồ sơ. Không thêm bộ xương lớn. |
| WP-H Phòng 03 / 04 / 11 | 03 IMPLEMENTED · 04 PARTIAL · 11 PASS | 03: hai cây Lepidodendron làm nền rừng than đá (6,4 m và 4,8 m) ở hai góc sau, trên luống đất; sinh vật nhỏ phóng to trên bục phía trước. 04: Lystrosaurus 1 → 1,5 m, Glossopteris trong tủ 0,5 → 0,85 m, thêm tủ hộp sọ Dimetrodon (GLB mới); dùng đủ 7 GLB có thật; thiếu `dimetrodon-wall-fossil` nên khung tường trái vẫn trống có nhãn. 11: dùng đủ 6 GLB (2 toàn thân, 2 chân dung, dãy hộp sọ, công cụ đá). |
| WP-H Đèn (§20–22) | IMPLEMENTED — chờ duyệt mắt | Bảng 18.D. |
| WP-I PaleoDex | IMPLEMENTED | Mặc định mô hình phục dựng sinh vật; chế độ khác (bộ xương, hóa thạch, răng, ngà, hộp sọ, chân dung) chỉ hiện khi có tệp hợp lệ. Trình xem: kéo xoay, cuộn/± phóng, xoay 360°, đặt lại, đổi mô hình, trạng thái tải/lỗi + thử lại; không đổi camera tham quan. So sánh với `assets/models/human-reference.glb` chuẩn hóa 1,80 m, chỉ khi loài có số đo khoa học. |
| WP-I Kiểm kê GLB | IMPLEMENTED | `docs/GLB-INVENTORY-V2.md`: 71/71 GLB, bounds, tam giác, Display/Scientific Scale, trạng thái, liên kết PaleoDex/reward, vấn đề. Số liệu thô `docs/glb-inventory-bounds.json`. |
| WP-J My Museum | IMPLEMENTED | Không còn cổng/bảng tên/vật cản/điểm bản đồ trong sảnh. Lối tắt HUD dưới trái: Landmark, tooltip "Bảo tàng của tôi — My Museum", "n/12 hồ sơ đạt" đếm hồ sơ đạt (không đếm phòng đã ghé), chấm Coral nhỏ khi có hồ sơ mới. Năm mục: Tổng quan · 12 kỷ vật · Legacy of Life · Thành tựu · Chứng nhận. Mở không di chuyển camera. |
| WP-J Fieldbook | PASS (giữ) | 12 chủ đề × 16 câu, 10 câu/lượt (4/4/2), đạt 8/10. Huy hiệu 1, 3, 6, 9, 12 lượt đạt. |
| WP-J Legacy | IMPLEMENTED | Collecting → Ready → Assembling → Complete; chỉ bắt đầu khi bấm "PHỤC DỰNG T. REX"; 12 WebP `part-NN-*.webp` + `exhibits/07/trex-skeleton.glb`; SFX `sfx-trex-assembly`; hạ BGM; 6–8 s, Bỏ qua, giảm chuyển động, thử lại khi lỗi; "Xem lại bộ xương" mở trình xem. |
| WP-J Chứng nhận | PASS (giữ quy tắc) | Quy tắc giữ nguyên: đạt 12/12 hồ sơ. Đề xuất (chưa áp dụng): không thêm điều kiện phục dựng T. rex, vì đó là phần trình diễn chứ không phải kiến thức. |
| WP-K Tài nguyên | PARTIAL | Bảng 18.F. |
| WP-K Âm thanh / phim / thuyết minh | PARTIAL — chờ duyệt | Một AudioManager. Kịch bản nháp `docs/NARRATION-SCRIPTS-V2.md` (12 không gian, chỉ dùng câu và nguồn đã có trong dữ liệu) chờ Nghia duyệt; chưa sản xuất MP3. 11 phim: chưa có tệp, trình phát báo "chưa có phim", không phát video giả. |
| WP-L Test | Bảng 18.G | |
| WP-L Checklist | PASS | `tools/sync-master-checklist.py`: 305 mục; 2 mục đổi trạng thái (tranh cổng 09/10 Cần sửa → Đã tích hợp sau khi đổi tên). |

### 18.C Display Scale / Scientific Scale (WP-H §17–19)

Display Scale = kích thước trưng bày (m, trục dài; "cao" = chiều cao) trong `REPO_MODELS` (`displayPrev` lưu giá trị cũ). Scientific Scale = `species.size` khi `measure: true`, không bị sửa. Nhãn hiện vật tự ghi tỉ lệ (`scaleNote(id)`) khi trưng bày lệch quá ±15 % so với số đo tham chiếu. Đo lại bằng `rotundaExhibits()` sau khi đổi: không vượt trần (giới hạn H − 1,3 m), không vượt lòng tủ (1,3 m), mọi bệ/tủ/luống có vật cản điều hướng.

| Hiện vật | Phòng | Display cũ → mới | Scientific | Ghi chú trên nhãn |
|---|---|---|---|---|
| Anomalocaris | 01 | 1,2 → 2,4 | 0,7 m | Phóng to ≈ ×3,4 |
| Bọ ba thùy | 01 (+ tủ sảnh) | 0,9 → 1,4 | 0,2 m | Phóng to ≈ ×7 |
| Hallucigenia | 01 | 0,6 → 1,2 | 3,5 cm | Phóng to ≈ ×34 |
| Opabinia | 01 | 0,8 → 1,4 | 7 cm | Phóng to ≈ ×20 |
| Acanthostega | 02 | 0,6 → 1,3 | 0,6 m | Phóng to ≈ ×2,2 |
| Hóa thạch Dunkleosteus (tủ) | 02 | 0,62 → 0,95 | — | |
| Arthropleura | 03 | 2 → 2,6 | 2 m | Phóng to ≈ ×1,3 |
| Meganeura | 03 | 0,65 → 1,4 | (0,65 m, chưa đo khoa học) | Phóng to ≈ ×2 (sải cánh tham chiếu 0,65 m) |
| Lepidodendron | 03 | cao 4,2 → 5,6 | — | Thu nhỏ (cây thật cao hàng chục mét) |
| Rừng Lepidodendron (mới) | 03 | cao 6,4 và 4,8 | — | Bối cảnh rừng than đá |
| Vỏ thân Lepidodendron, mẫu than (tủ) | 03 | 0,62 → 0,95; 0,5 → 0,7 | — | |
| Lystrosaurus | 04 | 1 → 1,5 | 1 m | Phóng to ≈ ×1,5 |
| Dấu chân khủng long sơ khai (tủ) | 05 (+ tủ sảnh) | 0,62 → 1,0 | — | |
| Archaeopteryx | 06 | 0,5 → 1,0 | 0,5 m | Phóng to ≈ ×2 |
| Hộp sọ Dimetrodon (tủ, mới) | 04 | — → 0,9 | — | |
| Răng T. rex (tủ) | 07 | 0,45 → 0,62 | — | Phóng to (răng thật dài tới ≈ 30 cm) |
| Cúc đá | 08 (+ tủ sảnh) | 0,9 → 1,2 | — | |
| Thiên thạch (bệ chính) | 09 | 1,0 → 1,8 | — | Mô hình trưng bày, không theo kích thước một mẫu thật |
| Ngà ma mút (tủ) | 10 | 0,62 → 1,1 | — | Thu nhỏ (ngà thật dài tới ≈ 4 m) |
| Công cụ đá (tủ) | 11 | 0,3 → 0,42 | — | Phóng to để quan sát vết ghè |
| Mẫu khác trong tủ kính (mặc định) | mọi phòng | 0,5 → 0,85 | — | Cao tối đa 1,3 m (lòng tủ) |
| Hóa thạch treo tường | mọi phòng | 1,5 → 2,1 | — | Lòng khung đá 3,25 × 2,45 m |
| Giữ nguyên | | Brachiosaurus sảnh ×1.8; các bộ xương và sinh vật lớn (T. rex 12, Triceratops 9, Stegosaurus 9, Mosasaurus 12, Plateosaurus 7…) đã đúng hoặc gần kích thước khoa học và đã là điểm nhấn; người phòng 11 (1,6 / 1,7 m) | | |

### 18.D Lighting Audit Report (WP-H §20–22)

Kiểm tra bằng `window.rotundaLightAudit()` (`auditLights` trong `src/lighting/LightSwitch.js`): duyệt mọi nguồn sáng trong scene, mỗi bộ đèn mang `userData.fixture {id, room, kind, target}`; đạt khi đèn bật có trong scene, hiển thị, có đích, độ rọi trên trục ≥ 0,5 lx (E = I/d²), và khi tắt cường độ = 0. Số liệu thô: `docs/qa/v2/lights-*-after.json`.

| Không gian | Bộ đèn | Trước V2.0 | Sau V2.0 |
|---|---|---|---|
| Sảnh — đèn ray (12) | track spot | Low chỉ 2/12 đầu đèn có ánh sáng; thấu kính vẫn sáng khi tắt | 12/12 spot thật ở mọi tier (4 đèn chính giữ thông số, 8 đèn bổ sung 1250 cd, 4200 K); thấu kính tắt theo L |
| Sảnh — đèn hắt sàn (8) | floor uplight | 4/8 có ánh sáng | 8/8 spot thật (1050 cd) |
| Sảnh — đèn tường (24) | wall sconce | Chỉ mặt phát sáng | 24 nguồn sáng điểm trong shader tường (bán kính 6 m), bật/tắt theo L |
| Sảnh — tủ tiêu bản (4, mới) | đèn tủ kính | — | 4 spot thật (34 cd, tầm 3,2 m) |
| 11 phòng — đèn trần | ceiling lamp | MeshBasic luôn sáng, không chiếu sáng; ánh sáng do 5 spot không gắn bộ đèn nào | Mỗi đèn = spot thật rọi hiện vật gần nhất ≤ 7,5 m (tối đa 2 đèn/hiện vật, ≈ 15 lx tại hiện vật) hoặc rọi lối đi (≈ 5 lx) |
| 11 phòng — dải đèn tủ kính | case lamp | Luôn sáng, không chiếu sáng | Spot thật rọi mẫu trong tủ |
| 11 phòng — đèn bàn nghiên cứu | desk lamp | Luôn sáng, không chiếu sáng | Spot thật rọi mặt bàn |
| 11 phòng — hắt kiến trúc | 2 đèn ẩn | Có | Giữ |

Kết quả (SwiftShader, 03/12): sảnh 25/25 bộ đèn đạt ở cả 4 tổ hợp L/O; cả 11 phòng đạt hết (01: 13/13 · 02: 13/13 · 03: 15/15 · 04: 14/14 · 05: 13/13 · 06: 13/13 · 07: 13/13 · 08: 13/13 · 09: 15/15 · 10: 13/13 · 11: 14/14); tắt L thì mọi bộ đèn về 0 (không chỉ tắt mặt phát sáng); L và O độc lập; trạng thái lưu `rotunda-lights-v1`, giữ khi chuyển phòng, mở hộp thoại hay đổi preset. Ảnh trước/sau: `docs/qa/v2/06-hall-lights-*`, `07-hall-floor-uplights-*`, `08-hall-sconces-*`, `10-roomNN-entry-*`, `11-room07-lights-off-*` (hậu tố `-before` / `-after`). Không tắt đèn nào để đổi hiệu năng.

### 18.E UI/UX (WP-G)

- Nguyên tắc 3D FIRST — UI ON DEMAND giữ bố cục WP-B: tên không gian trên trái, bản đồ trên phải, thanh biểu tượng trái (thu gọn được), lối tắt My Museum dưới trái, sổ tay/trợ giúp dưới phải, một thẻ ngữ cảnh dưới giữa.
- Ngăn điều hướng ẩn mặc định; bốn nhóm là mục lục sổ nghiên cứu (biểu tượng, mũi tên, nhớ trạng thái thu gọn). Lần đầu mở cả bốn nhóm để mọi mục bấm được ngay (test hồi quy book-ui yêu cầu).
- Trạng thái không chỉ bằng màu: đèn/giếng trời đổi hình biểu tượng, cổng bản đồ có ✓ / chấm / nét đứt, nút Legacy có chữ trạng thái; tooltip tiếng Việt cả khi hover lẫn focus bàn phím.
- Áp dụng cho mọi thành phần thật: HUD, ngăn điều hướng, hộp thoại, sổ tay, My Museum, Legacy, PaleoDex + trình xem, bản đồ, màn hình tải, thanh thiết lập. Ảnh: `docs/qa/v2/01-hud-{1366,1600,1920}-*`, `02-navigation-open-*`, `03-minimap-*`, `04-rail-collapsed-*`, `12-my-museum-overview-after`, `13-my-museum-legacy-after`, `14-paleodex-default-after`, `15-paleodex-compare-after`.

### 18.F Tài nguyên & âm thanh (WP-K)

| Tài nguyên | Trạng thái | Việc cần làm |
|---|---|---|
| `assets/exhibits/06/archaeopteryx-fossil.glb` | **Cần xuất lại** (không nạp) | Đo lại 03/12: 12 mesh / 12 primitive, 922 922 tam giác, 5,8 MB, Draco; **0/12 primitive có UV**, **0 texture**, 1 vật liệu `material_0` trắng (baseColor 1,1,1) dùng `KHR_materials_pbrSpecularGlossiness`; kích thước 45 × 57,6 × 3,1 đơn vị. Cần xuất lại: có UV + texture baseColor (và normal nếu có), vật liệu metallic-roughness, đơn vị mét. Không gắn texture tùy ý. Tủ để trống có nhãn "Mô hình đang chờ xuất lại". |
| `assets/rewards/04-dimetrodon-skull.glb` | **Đã tích hợp** (Nghia đẩy lên nhánh 03/12, đã merge) | Kiểm tra: 1 mesh / 5 primitive, 4 666 534 tam giác, đủ UV, 3 texture WebP 1024² (BaseColor, Normal, MetallicRoughness), Draco. Giữ nguyên polygon. Dùng ở: tủ kính phòng 04 (mở hồ sơ Dimetrodon), chế độ "Hộp sọ" trong PaleoDex Dimetrodon, kỷ vật không gian 04 trong My Museum. |
| Texture tiêu âm (TX-17) | Pending Asset | Đường dẫn loader yêu cầu: `assets/textures/acoustic/basecolor.webp` (tùy chọn cùng thư mục: `normal.png`, `roughness.png`, `ao.png`). |
| Tranh cổng 09 / 10 | Đã sửa | `git mv` `assets/murals/09-portal.webp.webp` → `09-portal.webp`, `10-…` tương tự (không ghi đè, lịch sử giữ). Manifest/checklist đồng bộ (2 mục "Cần sửa" → "Đã tích hợp"). |
| Narration | Chờ duyệt kịch bản | `docs/NARRATION-SCRIPTS-V2.md`: Phòng · Điểm · Hiện vật · Mục tiêu · Nội dung · Nguồn · MP3 đề xuất · Phụ đề · Trạng thái. Nội dung chỉ lấy từ dữ liệu đã có; mục thiếu nguồn ghi rõ. Phát hiện trùng lặp: lời thuyết minh đang trùng nguyên văn `fact` của hồ sơ phòng và PaleoDex (đề xuất cách tách trong tài liệu). |
| 11 phim | Thiếu tệp | Trình phát giữ nguyên, báo "chưa có phim"; không phát video giả, không lấy media ngoài. |
| AudioManager | PASS | Một AudioManager/AudioContext; BGM Museum Hall Reverb; 10 SFX chính thức; `sfx-trex-assembly` cho Legacy; không thêm SFX, không khôi phục 36 UI SFX. |
| GLB không đặt trong cảnh | Ghi nhận | `case.glb`, `coffer.glb`, `cornice.glb`, `column-full.glb`, `column.glb` (quyết định Phase 1); `film-camera.glb`, `research-desk.glb`, `paleo-fieldbook.glb` chưa đặt (V5 dựng tham số; `research-desk.glb` lệch gốc toạ độ, cao 7,9 đơn vị — cần chuẩn hoá trước khi dùng). Chi tiết `docs/GLB-INVENTORY-V2.md`. |

### 18.G Kiểm thử (WP-L, bản build, Chromium headless + SwiftShader)

| Bộ test | Kết quả | Thay đổi |
|---|---|---|
| `tools/tests/book-ui.cjs` | 25/25 | 3 kiểm tra cập nhật theo V2.0 (giữ số lượng): đếm mục My Museum gồm `#menuMyMuseum`; Legacy đếm thẻ ảnh `.hp-part.is-on` thay dòng danh sách; thành tựu theo huy hiệu 1/3/6/9/12 thay bộ cũ; ảnh mục T. rex (đã gộp vào Legacy) đổi sang 12 kỷ vật. |
| `tools/tests/final-completion.cjs` | 39/39 | Không đổi. |
| `tools/tests/final-delta.cjs` | 18/18 | 2 kiểm tra cập nhật: lớp "phụ trợ" nay là đèn lối đi/tủ kính/bàn (đèn phụ không có bộ đèn đã bỏ theo §20); ngân sách nguồn sáng ≤ 7 → ≤ 16 vì §20–22 yêu cầu mọi bộ đèn có ánh sáng thật và cấm tắt đèn đổi hiệu năng (đo 13–15/phòng). |
| `tools/tests/hud.cjs` | 18/18 | Không đổi. |
| `tools/tests/master-directive.cjs` | 23/23 | 6 kiểm tra cập nhật theo quyết định V2.0: `#hudProgress` → `#hudMuseum`; cổng 3D trong sảnh → phòng 3D mở từ My Museum và bản đồ sảnh không còn điểm My Museum; nút phục dựng mở từ mục Legacy; "Quan sát bộ xương" mở trình xem 3D; ra khỏi phòng 3D về đúng vị trí trước khi mở. |
| `tools/tests/directive-v2.cjs` (mới) | 29/29 | Không cổng sảnh; lối tắt n/12 từ hồ sơ đạt (ghé phòng không tăng); mở My Museum không đổi camera; 5 mục; biểu tượng tách biệt; chú giải + ✓ bản đồ; token di sản; 4 tủ sảnh trong lòng tủ; Brachiosaurus ×1.8; 4 tổ hợp L/O; 25/25 bộ đèn sảnh; L tắt hẳn ánh sáng; đèn tủ sảnh; đèn phòng 01/03/07/11; trạng thái đèn giữ qua phòng; PaleoDex mặc định phục dựng, chế độ hợp lệ, vẽ được, đổi chế độ, so sánh 1,80 m / 12 m khoa học, không đổi camera; Legacy Collecting/Ready/Assembling (duck + Bỏ qua); tỉ lệ trưng bày phòng 01; hộp sọ Dimetrodon trong tủ phòng 04; ghi chú tỉ lệ + dữ liệu khoa học giữ nguyên; 0 lỗi JS. Kết quả `tools/tests/directive-v2-results.json`. |

Tổng: 123 test cũ (bộ V5 27 mục của Phase 1 chạy từ thư mục tạm, không có trong repo) + 29 test mới, tất cả PASS. 11 kiểm tra cũ được cập nhật vì hành vi cũ trái quyết định V2.0, mỗi chỗ có chú thích lý do trong mã test; không kiểm tra nào bị nới để che lỗi.
Hiệu năng: **PENDING HARDWARE VERIFICATION — DEFERRED BY USER FOR THIS SESSION.** Không đo FPS trên SwiftShader để kết luận.

### 18.H Việc cần Nghia và tiêu chí chưa đạt

1. Nghiệm thu bằng mắt: ảnh `docs/qa/v2/*-before.jpg` và `*-after.jpg` (ảnh bản đồ `03-minimap` chỉ có bản sau: lần chụp trước bị kẹt vì bản đồ cập nhật liên tục, đã sửa script) (HUD 3 độ phân giải, điều hướng, bản đồ, thanh thu gọn, vùng cổng cũ, 4 tổ hợp đèn, đèn sàn, đèn tường, tủ sảnh, 11 phòng, phòng 07 tắt đèn, My Museum, Legacy, PaleoDex mặc định, so sánh 1,80 m).
2. Duyệt kịch bản `docs/NARRATION-SCRIPTS-V2.md` trước khi sản xuất MP3.
3. Bổ sung tài nguyên: `archaeopteryx-fossil.glb` xuất lại, `assets/textures/acoustic/basecolor.webp`, 11 phim.
4. Kiểm tra hiệu năng trên máy i5-8350U / UHD 620 theo `docs/HARDWARE-VERIFICATION.md` (số nguồn sáng mỗi phòng tăng từ ≤ 7 lên 13–15 theo §20; nếu dưới 30 FPS, bước tiếp theo là biến thể Low cho `arch.glb`, không tắt đèn).
5. Tiêu chí chưa đạt: phòng 04 còn khung tường trái trống (thiếu `dimetrodon-wall-fossil`), narration và phim chưa có.

**Trạng thái cuối: PARTIAL IMPLEMENTATION — PENDING ASSETS** (phần mã: IMPLEMENTED — PENDING USER VISUAL ACCEPTANCE).

## 19. Kích thước hiện vật, phòng và mái vòm (03/12/2026, theo yêu cầu của Nghia)

Yêu cầu: lấy kích thước tối đa cho mọi hiện vật, thu hẹp phòng quá trống, phòng nào khủng long vượt chiều cao thì đổi sang mái vòm cung. Sau đó: tính tương đối theo chân cửa thẳng 2,2 m, phóng hiện vật theo đó và nhỉnh hơn tối đa một chút; mẫu vật treo tường có đèn tuýp dài; tối ưu độ mượt.

### 19.1 Tỉ lệ thế giới (`src/data/exhibits.js`)
- Chân thẳng cổng phòng dựng cao 3,0 m (`doorBack`, DoorFactory `spring 3.0`); coi là 2,2 m người thật → `WORLD_SCALE = 3,0 / 2,2 ≈ 1,364`.
- `DISPLAY_GRANDEUR = 1,08` (nhỉnh 8 % cho hoành tráng) → `GALLERY_SCALE ≈ 1,473`.
- Chỉ áp cho hiện vật trong 11 phòng trưng bày (loader `size × gs()`, bệ/bục tính theo cỡ đã nhân). Không áp cho sảnh 00, PaleoDex/Studio (thang khoa học, người 1,80 m), phòng 3D My Museum.
- `REPO_MODELS.size` và `species.size` vẫn là mét thật. `scaleNote()` so sánh `size × 1,08` với kích thước khoa học.
- Không còn kẹp nhỏ hiện vật chính (bỏ `size = R × 0,54` ở phòng 06). Bệ dài theo con vật, cách tường ≥ 1,4 m; bệ góc hậu cung co lại để không chạm vách cong.
- Khớp trần theo từng đỉnh lưới (`fitCeiling`, ≤ 6000 đỉnh, có skinning), cách trần ≥ 1,3 m tại đúng toạ độ đỉnh. Tủ kính giới hạn dài `w − 0,25` và cao 1,3 m.

### 19.2 Kích thước phòng (`GALLERY_DIMS` trong v5-app.js) và cỡ hiện vật đo được (`rotundaExhibits()`)
| Phòng | R × D × tường H (m) | Hiện vật lớn nhất (dài × cao, đơn vị cảnh) |
|---|---|---|
| 01 | 17 × 18 × 9 | Anomalocaris 3,53 |
| 02 | 18 × 18 × 9 | Dunkleosteus 5,89 · Tiktaalik 3,68 |
| 03 | 18 × 18 × 14 | Lepidodendron cao 12,1–12,6 (chạm giới hạn trần) |
| 04 | 20 × 19 × 10 | Dimetrodon 5,15 · Inostrancevia 5,15 |
| 05 | 22 × 20 × 11 | Plateosaurus 10,31 · bộ xương cao 7,84 |
| 06 | 32 × 28 × 16 + vòm vồng 16 (đỉnh 32 m) | Bộ xương Brachiosaurus 26,5 × 26,35 · phục dựng 26,5 × 14,9 |
| 07 | 26 × 22 × 12 | T. rex 17,67 (xương và phục dựng) · Triceratops 13,25 |
| 08 | 22 × 19 × 11 | Bộ xương Mosasaurus 17,67 |
| 09 | 16 × 18 × 9 | Thiên thạch 2,65 × 3,35 |
| 10 | 20 × 19 × 10 | Voi ma mút 7,36 × 4,78 |
| 11 | 17 × 18 × 9 | Homo sapiens 2,50 · Homo erectus 2,36 |

Trước đây phòng 06 chỉ có Brachiosaurus phục dựng 14 m (bị kẹp) và bộ xương 16,2 m (bị trần phẳng 18 m chặn). Nay cả hai dài 26,5 đơn vị cảnh, tức 18 m thật × 1,473.

### 19.3 Mái vòm cung phòng 06 (`buildVault` trong GalleryDressing.js)
- Vòm trụ elip trên phần chữ nhật nối liền nửa vòm cầu elip trên hậu cung. Chân vòm ở 16 m, đỉnh 32 m.
- 3 sườn ngang và 5 sườn toả mạ vàng, gờ chân vòm, vách lunette trên tường cửa.
- Giếng trời thành dải kính dọc đỉnh vòm, vẫn dùng `layMat`, nên công tắc O giữ nguyên.
- Đèn trần treo từ mặt vòm (không còn xà ngang), vẫn là 9 đèn thật.
- Renderer thô/CPU vẫn giữ trần phẳng.

### 19.4 Đèn tuýp dài cho mẫu vật treo tường
- Khung đá và mẫu vật treo tường nhân cùng hệ số. Khung đặt giữa cột thứ 2 và thứ 3 để không đụng cột.
- Ống đèn dài bằng lòng khung, gắn trên 2 tay đồng. Mỗi ống có một nguồn sáng dải thật (`RectAreaLight`, 160 nit, dài = ống), chiếu xuống mẫu vật và theo công tắc L.
- `auditLights` tính được RectAreaLight. Kết quả audit: 11/11 phòng đạt, mỗi phòng 15–17 bộ đèn.

### 19.5 Độ mượt (không giảm poly, texture, vật liệu hay đèn)
- Màn hình tải gọi `renderer.compileAsync(scene, camera)` để biên dịch trước mọi shader, kể cả vật ngoài khung nhìn. Việc này tránh khựng lần đầu khi quay camera tới hiện vật hoặc đèn mới.
- Hiện vật GLB đã đặt thì đóng băng ma trận (`matrixAutoUpdate = false`), bỏ việc tính lại hàng nghìn node mỗi khung hình.
- Chưa đo FPS trên GPU thật. Chỉ có số liệu SwiftShader.

### 19.6 Kiểm thử (bản build, Chromium headless + SwiftShader)
- Kết quả: directive-v2 29/29, final-delta 18/18, final-completion 39/39, master-directive 23/23, book-ui 25/25, hud 18/18.
- Ba thay đổi test, mỗi chỗ có ghi lý do ngay trong file:
  - directive-v2: cỡ phòng 01 nay so với `2,4/1,2 m × GALLERY_SCALE`, nhãn Hallucigenia đổi thành ×37.
  - final-delta: trần nguồn sáng 16 → 18, vì thêm 2 đèn tuýp thật mỗi phòng.
  - final-completion: kiểm tra BGM xét thêm bộ đếm `restarts`. Lần chạy này bài 218 s tự quay vòng giữa hai lần đo nên thời gian giảm, dù nhạc không bị khởi động lại.
- Ảnh: `docs/qa/v2/19-room06-door.jpg`, `19-room06-side.jpg` (mái vòm), `19-room01-wall.jpg` (đèn tuýp), `19-room07-door.jpg`.
- Trạng thái: IMPLEMENTED — PENDING USER VISUAL ACCEPTANCE.

## 20. Master Directive V2.1 — Final Consolidated Edition (03/12/2026)

Phạm vi: Nhóm A (WP-A01…A09) triển khai; Nhóm B chỉ kiểm tra; Nhóm C giữ nguyên. Pilot tiểu cảnh **chỉ ở phòng 07**, chưa nhân rộng khi Nghia chưa nghiệm thu. Phase 1 vẫn chờ nghiệm thu; không merge.

### 20.A Trạng thái theo work package
| WP | Trạng thái | Ghi chú |
|---|---|---|
| A01 Tỉ lệ & camera | IMPLEMENTED (đo + thử nghiệm) | Xem 20.B. Display Scale tách khỏi Scientific Scale, nhân đúng một lần. |
| A02 Tiểu cảnh | PILOT phòng 07 — PENDING USER ACCEPTANCE | Mở rộng `GalleryDressing` (`habitatDiorama`), không tạo hệ thống song song. |
| A03 Sảnh 00 | IMPLEMENTED — PENDING VISUAL ACCEPTANCE | Tủ trụ tròn, phướn Burgundy, lối dây inox; không khôi phục cổng My Museum. |
| A04 Nội thất / case.glb | IMPLEMENTED | `case.glb` (AR-09) cho mọi tủ mẫu nhỏ ở 11 phòng; sảnh dùng tủ trụ tròn. |
| A05 Tủ kính treo tường | IMPLEMENTED | Hộp gỗ óc chó + viền đồng + kính, nhãn dưới tủ, giữ đèn tuýp cũ. |
| A06 Cột chắn di sản | IMPLEMENTED | Procedural + InstancedMesh; biến thể đồng cổ (phòng) và inox (sảnh). |
| A07 Va chạm | IMPLEMENTED | Vật cản tròn (tủ trụ), vòng dây tiểu cảnh, tủ treo tường, phướn, lối dây. |
| A08 Ánh sáng | IMPLEMENTED | 2 đèn rọi tiểu cảnh có thân đèn thật; không tăng ambient. |
| A09 Hiệu năng | MEASURED (SwiftShader) | Chưa đo trên UHD 620 thật. |

### 20.B WP-A01 — Vì sao T. rex trông nhỏ, và thử Display Scale
- Đo hiện trạng (`rotundaQaCamera`, `rotundaExhibits`): T. rex phòng 07 dài 17,67 đơn vị cảnh = **13,0 m tương đương** (12 m × 1,08). Kích thước KHÔNG sai.
- Người tham chiếu `human-reference.glb` (QA, `rotundaQaHuman`) chuẩn hoá đúng **1,80 m** (2,455 đơn vị).
- Cảm giác nhỏ đến từ:
  - camera FOV dọc 68° (≈ 100° ngang ở 16:9), làm vật thu nhỏ trên màn hình khoảng 1,3 lần so với 55°;
  - mắt 2,1 đơn vị (≈ 1,54 m);
  - khoảng nhìn xa: con vật đặt ở góc trái phòng 26 × 22 m;
  - bệ trắng thấp và nền sàn sáng lớn.
- FOV giữ 68°. Tham số `?fov=` chỉ phục vụ QA, cần Nghia duyệt nếu muốn đổi.

| Biến thể (`?boost=`) | Dài T. rex (đơn vị / m tương đương) | Hệ số khớp trần | Ghi chú |
|---|---|---|---|
| Baseline (§19) | 17,67 / 13,0 m | 1 | bệ trái, không tiểu cảnh |
| ×2,0 (đề xuất) | 34,36 / 25,2 m | 0,972 | đỉnh 10,7 = H 12 − 1,3 |
| ×2,25 | 34,36 / 25,2 m | 0,864 | bị trần giới hạn → như ×2,0 |
| ×2,5 | 34,36 / 25,2 m | 0,778 | bị trần giới hạn → như ×2,0 |

- **Kết luận:** với trần phẳng 12 m hiện tại, ×2,25 và ×2,5 cho kết quả y hệt ×2,0. Muốn lớn hơn phải nâng trần hoặc làm vòm như phòng 06, và việc này cần Nghia duyệt (directive cấm nâng trần hàng loạt).
- Đề xuất ×2,0, tức ≈ ×2,1 kích thước thật sau khi khớp trần. Nhãn ghi "Mô hình trưng bày phóng to ≈ ×2,2 (dài thật ≈ 12 m)".
- `size` khoa học, PaleoDex, Studio và sảnh không đổi. Brachiosaurus sảnh giữ ×1,8.
- `boost` chỉ nhân trong `loadModels`, đúng một lần. Test có kiểm tra `dài = 12 × GALLERY_SCALE × boost × fit`.
- Cấu hình nằm trong `DIORAMA_PILOT` (`src/data/exhibits.js`):
  - `enabled: false` hoặc `?pilot=0` → về bố cục §19;
  - `?boost=2.0|2.25|2.5` → dùng cho QA.

### 20.C WP-A02 — Pilot phòng 07
- **Bố cục:**
  - T. rex phục dựng (Life Reconstruction) đặt trên tiểu cảnh ở trung tâm hậu cung (z = −0,30R). Bệ dài theo con vật, cách vách cong ≥ 1,4 m tính cả hàng rào.
  - Bộ xương (Scientific Specimen, bệ cổ điển, không phóng) ở trái hàng đầu, phía đuôi.
  - Ankylosaurus (thấp) ở phải, phía đầu, để không che đầu T. rex.
  - Triceratops ở hàng trước bên phải, lệch góc nhìn đầu T. rex.
  - Hai vị trí góc hậu cung dời ra hai góc phía cửa. Thứ tự lấy từ `DIORAMA_PILOT.order`.
- **Tiểu cảnh** (`habitatDiorama`, seed cố định):
  - Gồm: lưới đất/trầm tích tô màu theo đỉnh, có dốc ra sau; 26 đá; 40 cụm dương xỉ; 6 bụi cây có hoa thấp; 1 thân gỗ đổ.
  - Hệ thực vật hợp Phấn Trắng muộn: dương xỉ và thực vật có hoa, không có cỏ đồng cỏ hiện đại.
  - Vùng chân để phẳng, không cây, để thực vật không che giải phẫu.
  - Đã bỏ cây lá kim hình nón vì trông như đồ chơi.
- **Hàng rào:** 38 cột đồng cổ #967343, cao 0,95 m, cách 2,0 m, dây nhung #641F2B võng 0,15 m, lùi 0,7 m khỏi bệ.
- **Ảnh** (`docs/qa/v21/`; cùng camera, FOV 68°, 1600 × 900, cùng đèn):
  - các biến thể: `room07-{baseline,pilot0,x2.0,x2.25,x2.5}-{entry,quarter}.jpg`;
  - có người 1,80 m: `room07-x2.0-human.jpg`, `room07-baseline-human.jpg`, `room07-pilot-human.jpg`.
  - `baseline` chụp từ bản build HEAD 99ff5da; `pilot0` là build mới với `?pilot=0`.

### 20.D WP-A03 — Sảnh 00
- 4 tủ hộp thay bằng **tủ trụ tròn** (`roundVitrine`):
  - đế tiện Ivory, kính trụ cong r 0,62 m cao 1,15 m, vành đồng, nắp vòm và núm đồng, đèn trong tủ, mặt đỡ đá tối;
  - vật cản tròn r 1,22 m (mới: `safeMove` hỗ trợ `o.r`);
  - mẫu đặt ở 0,95 m, cạnh dài ≤ (r − 0,06)·√2 để cả hình bao nằm trong trụ kính.
- **2 phướn Burgundy** viền vàng (biểu tượng cúc đá, chữ HPEduVerse) trên cột inox chải, có màn nhung rủ cùng thanh ngang, ở ±9° cạnh cổng chính.
- **Lối dây inox:** 2 đoạn dây nhung đỏ dẫn từ cổng (x = ±2,0). Không trùng hàng rào Brachiosaurus (r = 8).
- Tủ tròn và phướn được gộp theo vật liệu (`mergeStatic`) cho đỡ draw call.
- Ảnh: `hall-{1366x768,1600x900,1920x1080}.jpg`, `hall-round-vitrine.jpg`, `hall-entry-banners.jpg`.

### 20.E WP-A04/A05 — Nội thất
- **`case.glb` (AR-09)** qua manifest:
  - Mỗi primitive là một InstancedMesh cho mọi tủ của phòng.
  - Kính gốc dùng `KHR_materials_transmission` (thêm một lượt render toàn cảnh, quá nặng cho UHD 620), nên được thay bằng kính chung của phòng: trong suốt, không ghi depth, không nhận raycast. File nguồn giữ nguyên.
  - Mẫu đặt trên bục trong tủ (1,195), lòng tủ tới 2,62.
  - GLB lỗi → dùng hộp kính thủ tục. `?case=procedural` để đối chiếu tủ cũ.
  - Có ở 11/11 phòng có tủ mẫu nhỏ (1–3 tủ mỗi phòng). My Museum giữ tủ thủ tục.
  - Ảnh: `room07-case-glb.jpg`.
- **Tủ kính treo tường:** hộp gỗ óc chó sâu 0,95, viền đồng quanh mặt kính, nhãn dời ra trước, có vật cản. Đèn tuýp RectAreaLight cũ giữ nguyên.
- **Kiểm kê GLB** (`tools/sync-master-checklist.py`, 03/12):
  - 64 tích hợp, 4 có nhưng chưa dùng: paleo-fieldbook, cornice (quyết định không đặt), film-camera, research-desk (gốc toạ độ lệch);
  - 1 cần sửa (archaeopteryx-fossil thiếu UV), 35 chưa có;
  - AR-09 chuyển "Đã tích hợp";
  - phòng 11: homo-erectus, homo-sapiens, 2 bust đều đang dùng.

### 20.F WP-A06/A07 — Cột chắn & va chạm
- `heritageStanchions` có mấy phần:
  - thân tiện Lathe, đầu tròn, đế đồng tối: 3 InstancedMesh;
  - dây TubeGeometry võng parabol: gộp thành 1 mesh;
  - móc đồng: 1 mesh.
- **Va chạm:**
  - Vòng dây tiểu cảnh: vật cản = bệ + (0,7 + 0,3) m × WORLD_SCALE.
  - Tủ trụ tròn: vật cản hình tròn.
  - Tủ `case.glb`: ô vuông + 0,38.
  - Tủ treo tường, phướn, lối dây: có vật cản riêng.
- Di chuyển trượt theo từng trục (giữ nguyên V5).
- Đã kiểm tra:
  - điểm xuất hiện sảnh và 11 điểm trở về;
  - điểm xuất hiện và cửa của 11 phòng;
  - đi W vào tiểu cảnh thì dừng trước mép, S lùi ra được.
- **Picking:**
  - T. rex chọn được từ ngoài hàng rào;
  - răng T. rex chọn được xuyên kính `case.glb`;
  - trilobite chọn được xuyên kính trụ tròn.
  - API QA: `rotundaQaPick` (gọi đúng `pickExhibit`), `rotundaQaWalk`, `rotundaQaLayout`.

### 20.G WP-A08 — Ánh sáng
- Hai đèn rọi tiểu cảnh có thân đèn đồng treo trần, chiếu đầu và thân trước / thân và đuôi.
- Đăng ký như bộ đèn (`room07-diorama-0/1`), theo công tắc L, O độc lập.
- Audit phòng 07: 0 đèn lỗi, đèn tiểu cảnh ≈ 45 lx tại mục tiêu.
- Ngân sách nguồn sáng phòng 07: 17 ≤ 18 (test final-delta).

### 20.H WP-A09 — Hiệu năng (Chromium headless + SwiftShader, 1366 × 768 — KHÔNG phải phần cứng thật)
| Cảnh | Draw call trước → sau | Tam giác trước → sau |
|---|---|---|
| Phòng 07 (cửa, cùng pose) | 76–78 → 90 | 363 k → 422 k |
| Sảnh 00 | 122 → 133 | 2,39 M → 2,32 M |
| 11 phòng (final-delta) | tất cả < 140 | — |

- Thời gian khung SwiftShader ≈ 0,9–1,9 s, chỉ dùng để so tương đối. **Chưa đo FPS trên i5-8350U / UHD 620.**
- **Sửa lỗi đo:** lượt chụp see-through (`SeeThrough.js`) cộng dồn draw call vào khung trước cho tới khung kế tiếp. Nay lưu và khôi phục bộ đếm.
  - Hệ quả: một số số đo cũ bị đội, ví dụ phòng 03 trước đo 183, đúng là ≈ 102.
- Vẫn giữ shader precompile, static matrix, asset cache. Không giảm chất lượng.

#### 20.H.1 Sảnh sau khi gộp nội thất
- Trước khi gộp, sảnh đo được 146 draw call (4 tủ trụ × 9 mesh + 2 phướn × 9 mesh). Sau khi gộp theo vật liệu (`mergeStatic`) còn **133**, tức +11 so với HEAD 99ff5da: tủ, phướn, 2 lối dây inox (InstancedMesh).
- Đèn rọi tiểu cảnh phòng 07 gộp thân đèn: 94 → **90**.
- Thời gian khung SwiftShader sảnh 1,92 s → 1,91 s, phòng 07 0,85 s → 1,06 s (CPU render, chỉ so tương đối).

### 20.I Nhóm B — kiểm tra (không sửa thêm)
- `archaeopteryx-fossil.glb`: vẫn thiếu UV/texture (12 primitive) → tủ để trống, **cần xuất lại**.
- Đã tích hợp: hộp sọ Dimetrodon (`assets/rewards/04-dimetrodon-skull.glb`) và ngà voi ma mút (`assets/exhibits/10/mammoth-tusk.glb`, nhãn thu nhỏ).
- Không còn tệp `.webp.webp`.
- Legacy: đủ 12 WebP trong `assets/rewards/trex-parts/`.
- Có đủ 10 SFX chính thức trong `assets/audio/ui/`.
- Không khôi phục `dunkleosteus-skeleton`, `lystrosaurus-wall-fossil`, `permi-boundary`.
- `trex-skeleton-grouped.glb` vẫn nằm trong repo nhưng không được mã tham chiếu (SK-02 "Không cần").
- Thiếu: texture tiêu âm, lời thuyết minh, 11 phim (chờ Nghia cung cấp).
- Luồng Legacy, My Museum (5 mục, n/12, không cổng), PaleoDex và SFX được các test hiện có xác nhận (20.J).

### 20.J Kiểm thử (bản build, Chromium headless + SwiftShader)
- Mới: `tools/tests/directive-v21.cjs` **30/30**. Bộ này kiểm tra:
  - boost nhân một lần, bộ xương và Triceratops không phóng;
  - đỉnh T. rex dưới trần;
  - tiểu cảnh chỉ cho phục dựng, đủ thành phần, chân đặt đúng mặt đất;
  - thông số cột chắn, đèn rọi có ánh sáng thật, L bật/tắt không đụng O;
  - người tham chiếu 1,80 m;
  - va chạm vòng dây, W/S;
  - picking ngoài hàng rào và xuyên 2 loại kính;
  - `case.glb` ở 11 phòng, vật cản tủ treo tường;
  - `?pilot=0` hoàn nguyên, `?boost=2.5` bị trần giới hạn;
  - sảnh: vật cản tròn, 4 tủ / 2 phướn / 2 lối dây, điểm xuất hiện, Brachiosaurus ×1,8, chụp ở 3 độ phân giải;
  - quét 11 phòng (điểm xuất hiện, cửa), tiểu cảnh chỉ ở phòng 07;
  - không lỗi JS.
- Bộ cũ:
  - directive-v2 **29/29**, final-delta **18/18**, final-completion **39/39**, master-directive **23/23**, book-ui **25/25**, hud **18/18**.
  - Không nới điều kiện nào.
  - Hai điều kiện tủ kính ở directive-v2 cập nhật theo hình học mới, cùng dung sai, có ghi lý do trong file:
    - tủ sảnh: đáy 0,72 → 0,95, thêm điều kiện nằm trong bán kính kính;
    - tủ phòng 04: đáy 0,72 → 1,195, thêm điều kiện đỉnh ≤ 2,6.
- Contact sheet 12 không gian: `docs/qa/v21/contact-sheet-12-spaces.jpg` (từng ảnh `space-00…11.jpg`).

### 20.K Cần Nghia nghiệm thu / quyết định / cung cấp
1. **Nghiệm thu pilot phòng 07:** tiểu cảnh, bố cục, tỉ lệ ×2,0. Nếu đạt, nhân rộng tiểu cảnh sang các phòng khác (mỗi phòng một bảng thực vật đúng thời kỳ).
2. Có muốn T. rex lớn hơn ×2,0 không? Nếu có thì phải nâng trần hoặc làm vòm phòng 07, cần duyệt.
3. FOV camera: giữ 68° hay thử 55–60° (`?fov=`)?
4. Duyệt hình thức sảnh: tủ trụ tròn, phướn (biểu tượng cúc đá + chữ HPEduVerse), lối dây inox.
5. Cung cấp: bản xuất lại `archaeopteryx-fossil.glb` (có UV/texture), texture tiêu âm, thuyết minh, 11 phim. GLB thực vật (nếu có) sẽ thay cây thủ tục trong tiểu cảnh.

Trạng thái chung: IMPLEMENTED — PENDING USER VISUAL ACCEPTANCE. Không merge PR.
