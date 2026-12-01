# Báo cáo triển khai — Phase 1: Kiến trúc, đồ hoạ & UI (sảnh Rotunda)

Nhánh: `phase-1a/rotunda-hall` (PR #1) · Cập nhật: 01/12/2026 · Phạm vi: yêu cầu "PHASE 1 – ARCHITECTURE, GRAPHICS & UI REFINEMENT" trên nền Phase 1A (30/11/2026). Lộ trình mới 3 phase: `docs/ROADMAP.md`. **Chưa** làm Phase 2 (11 phòng giữ nguyên V5).

## 1. Tóm tắt
- **Cột modular**: `ColumnFactory` dùng chung (chân + thân kéo theo chiều cao + đầu cột), 1 GLB dẫn xuất Meshopt + WebP cho cả 12 cột. `column.glb` cũ chỉ còn là fallback.
- **Kiến trúc procedural mới**: tường tròn liền khối (khoảng mở khớp đúng arch.glb), entablature tròn nhiều tầng + 620 dentil + 12 khối nhô trên cột, mái vòm bán cầu 5 × 28 ô coffer 3 bậc + oculus. `coffer.glb`, `cornice.glb` đã gỡ khỏi sảnh (file giữ nguyên).
- **Brachiosaurus ×1.8** (cao 21,6 m, đỉnh 22,2 m < mái 27,2 m), bệ/rào/va chạm/đèn rọi điều chỉnh; rào trụ đồng thau + dây nhung đỏ đô.
- **Màn hình tải dùng chung** (vào bảo tàng, sảnh ↔ phòng, My Museum, studio), khoá điều khiển, lỗi không chặn, quá 45 s có nút tiếp tục.
- **Tốc độ đi ×1.5** (4,4 → 6,6 m/s) cho WASD/mũi tên/click-to-move.
- **Design tokens + UI** theo Brand V1.3 (Navy #0B2B4D, Coral #FF6036) và chất liệu sổ khảo cổ.
- Kiểm thử tự động: **27/27 + 8/8 + 2/2 mục đạt** (mục 8). Mọi số đo chạy trên Chromium headless + **SwiftShader (CPU)** — **chưa đo trên Intel UHD 620 thật, không tuyên bố đạt 30 FPS**.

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
