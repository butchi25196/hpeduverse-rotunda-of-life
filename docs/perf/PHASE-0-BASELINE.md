# Giai đoạn 0 · Cài skill và đo baseline

Ngày đo: 04/12/2026. Mã đo: `main` sau khi gộp PR #1, #2, #3 (commit `df1f7a1`) cộng các công cụ đo của giai đoạn này.
Trạng thái: **⏸ DỪNG CHỜ DUYỆT**, chưa sửa gì trong cảnh, chưa bắt đầu Giai đoạn 1.

## Skill đã đọc và nguyên tắc áp dụng

- **web-perf** (cloudflare/skills `47dfc2c`): đo trước khi kết luận, nêu rõ phép đo nào không thu được, ghi rõ dung lượng cụ thể. Skill gợi ý cài `chrome-devtools-mcp@latest` qua `npx`. Mình **không** cài, vì brief yêu cầu hỏi trước khi chạy script ngoài. Thay vào đó dùng PerformanceObserver trong Playwright.
- **webapp-testing** (anthropics/skills `6e83444`): dùng Playwright, chờ trạng thái tải xong rồi mới đo. Script `scripts/with_server.py` chạy lệnh server bằng subprocess. Mình chép vào nhưng **chưa chạy**.

### Rà soát skill trước khi chép (0.1)

| Skill | Nguồn | Có script? | Nhận xét |
|---|---|---|---|
| threejs-animation, threejs-postprocessing, threejs-shaders | CloudAI-X/threejs-skills `0e18186` | Không | Chỉ có SKILL.md. Không có lệnh tải hay gửi dữ liệu ra ngoài. |
| 10 skill threejs-* còn lại | cùng repo | Không | Đã có sẵn trong `.claude/skills/`, giống hệt bản upstream nên không chép lại. |
| frontend-design | anthropics/skills | Không | Đã có. Chỉ bổ sung LICENSE.txt. |
| webapp-testing | anthropics/skills | `with_server.py` + 3 ví dụ | Script chạy lệnh server cục bộ do người dùng truyền vào. Không có lệnh mạng. **Chưa chạy.** |
| web-perf | cloudflare/skills | Không | Gợi ý `npx chrome-devtools-mcp@latest` (chưa làm). `references/skill-feedback.md` hướng dẫn đăng issue công khai lên GitHub, chỉ khi người dùng duyệt nội dung. Không làm. |

Bỏ qua threejs-react-three-fiber theo brief (đã có sẵn từ trước, không dùng).

## Công cụ đo mới

| Lệnh / file | Chức năng |
|---|---|
| `?debug=1` → `src/ui/DebugOverlay.js` | Overlay FPS, frame time p50/p95, `renderer.info` (calls, triangles, textures, geometries, programs), JS heap, tier, DPR, không gian. Nạp lười, không chạy nếu không có `?debug=1`. Mở `window.rotundaDebugStats()` / `rotundaDebugReset()` cho script. |
| `npm run perf:baseline` → `tools/perf/baseline.cjs` | Trang bìa (FCP/LCP/CLS, INP khi bấm vào sảnh) → sảnh 5 s → phòng 01 5 s → phòng 07 5 s. Ghi mọi request theo giai đoạn. Xuất `docs/perf/perf-baseline.json`. `GPU=host` để chạy trên GPU thật của máy. |
| `npm run audit:exhibits` → `tools/perf/audit-exhibits.cjs` | Đi 12 không gian, so kích thước mô hình với `src/data/realScale.js`, khoảng hở, phiến nằm/dựng, trùng, giao nhau AABB, thiếu giá đỡ. Xuất `docs/audit/exhibits-audit.json` + ảnh từng phòng. |
| `src/data/realScale.js` | File bạn gửi, đặt nguyên văn. Chưa có code nào đọc file này (Giai đoạn 4 mới nối). |

## ⚠ Giới hạn của số đo

Máy đo là container cloud **không có GPU**. Chrome render bằng **SwiftShader (CPU)**. Vì vậy:
- **FPS dưới đây không nói gì về Intel UHD 620/730.** Chúng chỉ để so sánh trước/sau trên cùng một máy. Số FPS thật phải chạy `GPU=host npm run perf:baseline` trên máy của bạn.
- Số **draw calls, triangles, textures, programs, dung lượng và số request** không phụ thuộc GPU. Đây là phần đáng tin của baseline.
- Mỗi lần đo chạy 2 lượt, kết quả lặp lại (lệch < 2 %, trừ thời gian tải).

## Kết quả baseline

### Trang bìa (bản build production, `vite preview`, 1920×1080)

| Chỉ số | Lượt 1 | Lượt 2 | Mục tiêu brief | Ghi chú |
|---|---|---|---|---|
| TTFB | 8 ms | 4 ms | – | máy chủ cục bộ |
| FCP | 116 ms | 56 ms | – | |
| LCP | 11,0 s | 10,8 s | < 2,5 s | phần tử LCP là một `DIV`, xuất hiện sau khi màn hình tải chạy xong. Trên SwiftShader nên con số này bị kéo dài. |
| CLS | 0,41 | 0,41 | < 0,1 | **kém**, lặp lại y hệt, không phụ thuộc GPU → cần tìm phần tử dịch chuyển ở Giai đoạn 1 |
| INP (bấm "Vào bảo tàng") | 168 ms | 192 ms | < 200 ms | sát ngưỡng |
| Tải trước khi vào sảnh | **98 request, 25,6 MB** | 98 / 25,6 MB | < 3 MB | |
| Sảnh sau khi bấm vào | 5 request, 0,25 MB | như trên | < 8 MB | sảnh đã được tải sẵn trong lúc ở trang bìa |
| Phòng 01 | 28 request, 6,4 MB | | | |
| Phòng 07 | 14 request, 4,1 MB | | | |

### Render (tier tự chọn: `low`, pixelRatio 0,82, canvas 1574×885)

| Không gian | Draw calls | Triangles | Textures | Programs | FPS SwiftShader |
|---|---|---|---|---|---|
| Sảnh | 133 | 2,32 M | 95 | 77 | 0,2 (không đại diện) |
| Phòng 01 | 80 | 647 k | 111 | 111 | 1,2 (không đại diện) |
| Phòng 07 | 90 | 422 k | 112 | 144 | 0,8 (không đại diện) |

Draw calls sảnh 133 đã dưới mục tiêu < 150. Điểm nặng là **2,32 triệu triangle ở sảnh**. Số textures và programs tăng dần từ sảnh → 01 → 07 (95 → 112, 77 → 144) cho thấy tài nguyên phòng trước chưa được giải phóng hết khi chuyển phòng. Giai đoạn 2 cần kiểm tra lại điểm này.

### Request lúc tải đầu (25,6 MB: ảnh 15,2 MB, GLB/HDR qua fetch 9,8 MB, JS 0,42 MB)

| Dung lượng | Tệp | Khi nào thật sự cần |
|---|---|---|
| 2,05 MB | `assets/exhibits/08/ammonite.glb` (bản gốc) | tủ kính sảnh, có thể dùng bản Low hoặc tải sau |
| 1,67 MB | `assets/exhibits/01/trilobite.glb` (bản gốc) | tủ kính sảnh, như trên |
| 1,37 MB | `assets/hdri/museum-neutral.hdr` | sảnh, có thể dùng envmap nhỏ cho tier low |
| 1,26 MB | `assets-derived/low/skeletons/brachiosaurus-skeleton.glb` | sảnh, cần |
| 7 × 1,05–1,17 MB | `assets/murals/03,06,07,08,09,10,11-portal.webp` | tranh trên cổng sảnh. Theo ghi nhận cũ, các file portal giống hệt panorama, nên đây là ảnh panorama lớn dùng làm tranh cổng |
| 0,4–0,6 MB mỗi tệp | arch, column-modular, main-door, floor-uplight, early-dino-track, 5 texture basecolor | sảnh, cần |
| 0,40 MB | `_app/main-*.js` (1,38 MB chưa nén, 419 KB gzip) | `quiz-banks.js` được **bundle chung** vào file này, không tải riêng |

Nhạc nền: lần đo này **không tải** `bgm-rotunda-of-life.mp3` trước khi người dùng tương tác. Chỉ có 3 SFX nhỏ được tải. Khớp với ghi chú "lần đo sau không thấy tải nữa" trong brief.

Console (giống nhau cả 2 lượt, 9 dòng): cảnh báo PMREM `sigmaRadians, 0.045, is too large` (2 lần), `KHR_parallel_shader_compile not supported` và "GPU stall due to ReadPixels". Hai dòng cuối là của SwiftShader, cần đối chiếu lại trên GPU thật.

### `audit:exhibits` lần đầu: 59 mô hình, 69 lỗi

| Loại lỗi | Ví dụ nổi bật |
|---|---|
| Sai kích thước > 15 % | T. rex phục dựng 25,2 m so với 13,5 m (×1,86); Anomalocaris 2,6 m so với 0,38 m; hộp sọ hominin 1,27 m so với 0,2 m; trilobite trong tủ sảnh 0,79 m so với 0,2 m; ngà voi ma mút 1,17 m so với 2,6 m (×0,45); Brachiosaurus phòng 06 ngắn hơn realSize (×0,84) |
| Vượt `maxHeight` | bộ xương Brachiosaurus ở phòng 06 cao 19,3 m > 13,3 m |
| Phiến sai tư thế | trilobite, stone-tool đang dựng đứng; fern-fossil nằm phẳng thay vì đặt trên giá nghiêng |
| Thiếu giá đỡ | mọi hiện vật có `mount` (chưa có giá đỡ nào trong cảnh) |
| Giao nhau (AABB) | lepidodendron với lepidodendron-grove-b ở phòng 03 |
| Tủ kính sảnh | 4 mẫu đều rộng đúng 0,79 m, khớp nhận xét "co cho vừa khung" trong brief |

Hai hạn chế của bản audit đầu cần biết:
- **Khoảng hở đều đo ra 0**, vì code hiện đặt đáy hộp bao đúng `slot.y`. Các lỗi "lơ lửng/chìm" mà brief thấy bằng mắt (Ankylosaurus chìm 2,1 m, ngà lơ lửng 31 cm) nằm ở hình học bên trong hộp bao hoặc ở chỗ bệ không trùng `slot.y`. Giai đoạn 4 cần đo theo mặt bệ thật.
- Không thấy Ankylosaurus bị nhân đôi trong danh sách mô hình đã nạp của phòng 07. Cần xem lại khi sửa.

Hiện vật chưa có trong `realScale.js` (cảnh báo, không tính lỗi): các wall-fossil GLB, lepidodendron, mosasaurus-skeleton, mammoth, mammoth-skeleton, meteorite, kpg-layer, homo-erectus/sapiens và 2 bust, dimetrodon-skull, dunkleosteus-fossil, anomalocaris-fossil.

**Danh sách `size: 1, measure: false` trong `species.js` cần bạn bổ sung số đo có nguồn (mình không tự điền):** timeline-map, dunkleosteus, land-plants, fern-fossil, lepidodendron, permi-boundary, early-dino-track, rhamphorhynchus, trex-tooth, pteranodon, quetzalcoatlus, ammonite, megalodon, meteorite, kpg-layer, chicxulub, dino-eggs, mammoth, mammoth-tusk, smilodon, woolly-rhino, hominin-skull, stone-tool, homo-erectus, homo-sapiens. Nhiều mục trong số này đã có `realSize` trong `realScale.js` của bạn. Giai đoạn 4 sẽ lấy `realScale.js` làm nguồn duy nhất.

## Đối chiếu với "Hiện trạng" trong brief

| Brief ghi | Đo được | Ghi chú |
|---|---|---|
| `v5-app.js` ~819 KB | file nguồn 143 KB; bundle `main-*.js` 1,38 MB | có thể brief đo bản khác |
| 113 file tải đầu | 98 request trước khi vào sảnh | |
| trilobite 1,7 MB + ammonite 2,1 MB tải ở sảnh | đúng, bản gốc | |
| HDR 1,6 MB | 1,37 MB | |
| `quiz-banks.js` 516 KB tải sẵn | nằm trong bundle chính, không phải request riêng | |
| cảnh báo PMREM | đúng | |
| ~6 FPS sảnh trên UHD 730 | **chưa đo được ở đây** (không có GPU) | ghi chú cũ trong dự án: 01/12 bạn đo được > 40 FPS trên UHD 730 với bản Phase 1. Cần đo lại bằng `GPU=host` |

## Tài nguyên mới trong commit "Up" của bạn (đã lên main)

Commit `8408e6f` thêm khoảng 100 MB tài nguyên. Một số điểm cần bạn quyết định, mình chưa đụng tới:
- `assets/exhibits/02/dunkleosteus-skeleton.glb` (12,5 MB). Directive V2.0 ghi "không khôi phục" file này.
- Bốn GLB nặng chưa có bản Low: `timeline-map.glb` 13,7 MB, `woolly-rhino.glb` 13,4 MB, `hearth.glb` 11,7 MB, `megatherium.glb` 11,6 MB.
- Tên file lạ: `assets/exhibits/11/27b122c3-856c-4319-8dac-c908bf3a2576.webp`.
- Nhiều mô hình mới (mosasaurus, megalodon, pteranodon, smilodon…) vẫn hiện "chưa có mô hình" trong audit vì chưa được khai báo trong `REPO_MODELS`.

## File đã đổi

`src/ui/DebugOverlay.js` (mới), `src/main.js` (+2 dòng nạp overlay khi `?debug=1`), `src/data/realScale.js` (mới, file của bạn), `tools/perf/baseline.cjs`, `tools/perf/audit-exhibits.cjs` (mới), `package.json` (+2 script), `.claude/skills/` (+5 skill), `docs/perf/*`, `docs/audit/*`.

**Rủi ro:** rất thấp. Ứng dụng chỉ đổi khi có `?debug=1`. **Rollback:** revert commit này.

## Việc tồn đọng

- Đo FPS thật: trên máy UHD 620/730 chạy `npm run build && npx vite preview --port 4173`, rồi `set GPU=host&& npm run perf:baseline` (Windows) để có `docs/perf/perf-baseline.json` thật.
- Giai đoạn 1 theo thứ tự brief: 0 → **1** → 4 → 5 → 6 → 7 → 8 → 2 → 3 → 9 → 10 → 11.
