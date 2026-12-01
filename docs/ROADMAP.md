# Lộ trình HPEduVerse · The Rotunda of Life (3 phase)

Cập nhật 2026-12-01 theo yêu cầu "PHASE 1 – ARCHITECTURE, GRAPHICS & UI REFINEMENT". Lộ trình này thay thế cách chia cũ (Phase 1A/1B…).

| Phase | Phạm vi | Trạng thái |
|---|---|---|
| **1. Nền tảng & sảnh** | Vite + AssetManager, sảnh Rotunda (kiến trúc, cột modular, mái vòm coffer, entablature), Brachiosaurus trung tâm, ánh sáng & vật liệu PBR, design tokens + UI (menu sách, HUD, thanh điều khiển, hộp thoại, màn hình tải dùng chung), điều khiển (WASD/mũi tên/click-to-move ×1.5, kéo chuột), tối ưu tài nguyên Low/High | Đang chờ nghiệm thu (PR #1) |
| **2. Phòng & nội dung trưng bày** | 11 phòng theo template dùng chung (ColumnFactory, LightingRig, MaterialLibrary), hiện vật GLB, PaleoDex, thước phim quá khứ, âm thanh, tham quan có hướng dẫn | Chưa bắt đầu — chỉ làm sau khi Phase 1 được nghiệm thu |
| **3. Giáo dục & phát hành** | Sổ giám định cổ sinh, Legacy of Life, My Museum, thành tích, chứng nhận, tối ưu cuối, đóng gói phát hành | Chưa bắt đầu |

Nguyên tắc xuyên suốt: không phá tính năng V5 (V5 là tham chiếu chức năng), không ghi đè tài nguyên gốc, một renderer WebGL, chỉ nạp cảnh hiện hành, Low mặc định cho Intel UHD 620, không tuyên bố FPS chưa đo trên thiết bị thật.
