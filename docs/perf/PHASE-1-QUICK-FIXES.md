# Giai đoạn 1 · Sửa nhanh, học sinh thấy ngay

Ngày: 04/12/2026. Trạng thái: **⏸ DỪNG CHỜ DUYỆT ẢNH TRƯỚC/SAU**.

## Skill đã đọc và nguyên tắc áp dụng

- **frontend-design**: giữ đúng bộ nhận diện hiện có (theme.css, Brand V1.3), không thêm phong cách mới. Font tiêu đề serif, font giao diện sans, cùng một hệ thống phân cấp chữ.
- **web-perf**: font tự host WOFF2, `font-display: swap`, preload font tiêu đề. Chỉ dùng hai subset latin + vietnamese (tổng 232 KB cho 12 tệp; trình duyệt chỉ tải các tệp có ký tự thật sự dùng).
- **threejs-lighting / threejs-textures** (cho cảnh báo PMREM và chữ vẽ trên canvas texture).

## Đã làm

| Mục brief | Thay đổi | Tệp |
|---|---|---|
| 1. Ẩn nội dung lập trình viên | `src/core/devMode.js`: `DEV_MODE` bật khi chạy `vite` dev hoặc URL có `?dev=1`. Gắn lớp `hp-dev` lên `<html>`; CSS `html:not(.hp-dev) .dev-only{display:none}`. Các nút nạp GLB/MP3, kho tài nguyên, ghi chú hiệu chuẩn, nhãn bản nháp, nhật ký tải tệp, trạng thái engine chuyển sang `.dev-only` hoặc điều kiện `DEV_MODE`. Chuỗi "Phase 1/2/3", "Prototype", "Chờ tài nguyên 3D", đường dẫn `trex-skeleton.glb` được thay bằng lời cho học sinh. | `index.html`, `src/legacy/v5-app.js`, `src/ui/LoadingScreen.js`, `LearningHub.js`, `ModelViewer.js`, `theme.css` |
| 2. Hiện vật trung tâm Brachiosaurus | Hộp thoại mới: tên, tên khoa học, niên đại, kích thước, thức ăn, nơi phát hiện, tóm tắt, **3 điều thú vị**, ghi chú ⓘ "Về hiện vật số". Nút chính **"Xem trong PaleoDex"**, kèm "Xem toàn bộ hiện vật" và "Phục dựng sinh vật sống". Bảng tên ở thanh bên đổi thành "Khủng long cổ dài ăn thực vật · Kỷ Jura muộn". | `v5-app.js` (`showSkeleton`), `theme.css` |
| 3. Font tiếng Việt | Noto Serif (tiêu đề, biến thiên 400–700 + nghiêng) và Be Vietnam Pro (giao diện, 400–700), WOFF2 tự host trong `src/ui/fonts/`, giấy phép SIL OFL 1.1. Thay toàn bộ `Georgia` trong CSS và trong chữ vẽ lên canvas 3D (bảng tên sảnh, biển phòng, My Museum, bảng tên hiện vật). Gọi `document.fonts.load` sớm để chữ trên texture không rơi về font hệ thống. | `src/ui/fonts/*`, `src/main.js`, `index.html`, `RotundaHall.js`, `GalleryDressing.js`, `MyMuseum.js`, `v5-app.js` |
| 4. Thuật ngữ & Việt hóa | "Di sản" → **Kỷ vật**; "cụm xương/nhóm xương" → **mảnh xương T. rex**; "My Museum" → **Bảo tàng của tôi** (lối tắt HUD giữ phụ đề "— My Museum" như directive V2.0); "Legacy of Life" → **Di sản sự sống**; "Echoes of the Past" → **Tiếng vọng quá khứ**; "Echoes of Time" → **Thước phim quá khứ**. Ghi chú "không phải mẫu thật" ở thẻ hiện vật, thẻ Brachiosaurus và tab Di sản sự sống gom thành dòng ⓘ "Về hiện vật số". Mục "Tiếng vọng quá khứ" ẩn khi hiện vật chưa có âm thanh. | `v5-app.js`, `index.html`, `LearningHub.js`, `HudShell.js`, `FilmPlayer.js`, `LegacyAssembly.js` |
| 5. Kỹ thuật | Cảnh báo PMREM `sigmaRadians 0.045` hết (đổi 0.04, bằng giá trị ModelViewer đang dùng). Canvas V5 300×150 bị ẩn (chỉ giữ làm khung đo bố cục), bỏ khỏi Tab và trình đọc màn hình. Nút đóng menu có nhãn đúng "Đóng menu". Mọi nút chỉ có biểu tượng được bổ sung `title` từ `aria-label` (kể cả nút tạo động). Logo: các `<img>` đều đã có `alt` (logo trang trí cạnh chữ HPEduVerse dùng `alt=""` + `aria-hidden` là đúng). | `v5-app.js`, `HudShell.js`, `main.js` |

## Kiểm thử (đã chạy thật, bản build production, Chromium headless + SwiftShader)

| Bộ test | Kết quả |
|---|---|
| `tools/tests/phase1-devstrings.cjs` (mới): quét 13 màn hình (sổ tay, sảnh, thẻ hiện vật trung tâm, hồ sơ PaleoDex, danh sách PaleoDex, 5 tab Bảo tàng của tôi, Thiết lập, phòng 07, hồ sơ T. rex) | **0 chuỗi dev** ở bản production (bản trước khi sửa: 18 chuỗi trên cùng 13 màn hình). Với `?dev=1`: 14 chuỗi dev vẫn hiện, công cụ không mất. |
| 7 bộ test cũ (book-ui, hud, final-delta, final-completion, master-directive, directive-v2, directive-v21) | **182/182 PASS**, như trước khi sửa |
| Cảnh báo PMREM trong console | không còn (kiểm tra bằng script dò console) |

Chưa kiểm tra: hiển thị font trên Windows, macOS, Android thật (brief yêu cầu). Trong container chỉ có Chromium Linux. Cần bạn mở thử trên máy thật.

## Chưa làm / dời sang giai đoạn sau

- **Số mảnh khớp số phòng** (phòng 00 → mảnh 01): ảnh `part-NN` đang in sẵn số 01–12 trên ảnh. Đổi số trong HTML mà không đổi ảnh sẽ lệch nhau. Brief Giai đoạn 8 có mục "bỏ số HTML chồng số in trong ảnh / xuất lại ảnh không chữ", nên mình gộp vào đó.
- **Giấy chứng nhận**: chỉ bỏ chữ "Prototype". Thiết kế lại (A4, logo, con dấu, mã) là Giai đoạn 8.
- **Lỗi bố cục có từ trước** ở hộp thoại PaleoDex: khung xem 3D tràn sang cột chữ, làm mất 1–2 ký tự đầu dòng bên phải ("ura," thay vì "Jura,"). Thấy rõ trong ảnh `03-brachiosaurus-ho-so` cả trước và sau. Thuộc Giai đoạn 9 (PaleoDex); nếu bạn muốn mình sửa ngay thì báo.
- Nội dung thẻ Brachiosaurus lấy từ `src/data/rooms/00.json` (PR 3, bản nháp **chờ duyệt khoa học**). Bạn cần duyệt đoạn này cùng phần còn lại của PR 3.

## Rủi ro & rollback

- Rủi ro thấp: chỉ đổi chuỗi, CSS và một hộp thoại. Không đổi key localStorage, không đổi dữ liệu học tập.
- Font: nếu một tệp WOFF2 không tải được, CSS rơi về Palatino/Georgia như cũ.
- Rollback: revert commit của giai đoạn này.

## Ảnh trước/sau

`/mnt/project-files/phase-1-brief/` (bản sao ở `docs/perf/phase-1/`): `before/*.jpg`, `after/*.jpg`, `contact-sheet.jpg`.
