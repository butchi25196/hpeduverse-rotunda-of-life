# HPEduVerse — The Rotunda of Life | Lộ trình 3 phase (đang ở Phase 1)

## Vai trò và quy tắc
- Bạn là Claude Code trong thư mục dự án. Thực thi `docs/PHASE-1.md` ngay khi được yêu cầu bắt đầu, không chỉ trả lời bằng kế hoạch. Đọc file này, `docs/PHASE-1.md`, `config/assets-manifest.json`, rồi khảo sát các đoạn mã liên quan trong `index.html`. `docs/BASELINE-V5.md` giải thích chức năng hiện có. Không đọc toàn bộ XLSX hay GLB vào ngữ cảnh; manifest đã trích từ Excel V7.
- Không phá tính năng V5: menu sách khảo cổ, Brachiosaurus ở sảnh, 11 phòng, click cửa hai chiều, click-to-move + WASD + kéo chuột, PaleoDex phục dựng, Sổ giám định cổ sinh, phần thưởng Legacy of Life và My Museum. Giữ dữ liệu học tập, key lưu tiến độ; giữ bản sao trước chỉnh sửa. Không đổi tên tài nguyên tùy tiện.
- Dùng các skill `threejs-geometry`, `threejs-loaders`, `threejs-materials`, `threejs-textures`, `threejs-lighting`, `threejs-interaction` nếu đã cài; ưu tiên đọc từng skill đúng nhiệm vụ. Skill là hướng dẫn, không phải thư viện runtime. Nếu thiếu, dùng API Three.js phù hợp phiên bản hiện có; không tự cài thêm package hoặc nâng cấp hàng loạt.
- Ưu tiên dùng tài nguyên thực tế sẵn có. Tất cả đường dẫn lấy từ manifest, không suy đoán theo basename nếu trùng. Chạy audit trước. Tài nguyên thiếu/hỏng chỉ tạo placeholder ghi rõ hoặc để bệ trống, không tự tải, không tự chế dữ liệu khoa học. Không chặn khởi động vì thiếu 67 mục.
- Chỉ một renderer WebGL hoạt động; tải cảnh hiện hành, không nạp đồng thời 11 phòng. Không thêm engine, framework, diorama hay hệ sinh thái thời gian thực. Dựng kiến trúc đơn giản bằng hình học tham số và PBR, dùng GLB cho chi tiết trọng yếu.
- Mục tiêu máy i5-8350U, 16GB, UHD 620: chế độ Low mặc định, đo thật trước khi kết luận; không tuyên bố FPS hay test chưa thực hiện. Giữ nguyên file nguồn GLB và ảnh; tài nguyên tối ưu tạo bản dẫn xuất riêng nếu cần.
- Các quyết định mới ưu tiên hơn checklist cũ: `main-door.glb` đóng nguyên khối, không yêu cầu tách cánh/animation; `coffer.glb` người dùng mô tả là mái vòm, phải xác minh toàn mái hay module; GLB đèn chỉ hình dáng, ánh sáng lập trình.

## Lộ trình 3 phase (cập nhật 2026-12-01, thay lộ trình cũ)
- **Phase 1 — Nền tảng, sảnh, đồ hoạ, ánh sáng, UI/UX, điều khiển** (đang làm, chờ nghiệm thu; xem `docs/ROADMAP.md`, `docs/IMPLEMENTATION-REPORT.md`).
- **Phase 2 — 11 phòng, hiện vật, PaleoDex, thước phim, âm thanh, tham quan có hướng dẫn.** Mục 3 của `docs/PHASE-1.md` (phòng 06/07 và template 11 phòng) thuộc Phase 2.
- **Phase 3 — Giáo dục, Sổ giám định cổ sinh, Legacy of Life, My Museum, thành tích, chứng nhận, tối ưu, phát hành.**
- Không chuyển sang Phase 2 trước khi Phase 1 được người dùng nghiệm thu. Không tự merge vào main.

## Quyết định Phase 1 (2026-12-01) — ưu tiên hơn checklist cũ
- V5 là tham chiếu CHỨC NĂNG, không phải chuẩn mỹ thuật.
- Cột: dùng bộ modular `column-base/shaft/capital.glb` qua `src/architecture/ColumnFactory.js` (dùng chung cho cả 11 phòng). Chỉ thân cột được kéo theo chiều cao; chân/đầu cột scale đồng nhất. Một GLB dẫn xuất `assets-derived/<tier>/architecture/column-modular.glb` (`npm run derive-columns`). `column-full.glb` chỉ để đối chiếu; `column.glb` chỉ còn là fallback.
- `coffer.glb` và `cornice.glb` không còn đặt trong sảnh (giữ file): mái vòm coffer + oculus và entablature tròn dựng procedural trong `src/hall/HallArchitecture.js`. Tường sảnh là trụ tròn liền khối, khoảng mở khớp đúng khoảng mở arch.glb.
- Brachiosaurus: kích thước thật, dài 22 m theo `realScale['brachiosaurus-skeleton']`, giữ tư thế cổ dựng (quyết định 04/12/2026, thay cho ×1.8 cũ).
- Tốc độ đi ×1.5 (`MOVE_SPEED` = 6.6 m/s, một hằng dùng chung cho WASD/mũi tên/click-to-move, nhân dt).
- Mọi chuyển cảnh dùng `src/ui/LoadingScreen.js` (trạng thái thật, khoá điều khiển, timeout có nút tiếp tục). UI dùng design tokens trong `src/ui/theme.css` (Brand V1.3: Navy #0B2B4D, Coral #FF6036).
