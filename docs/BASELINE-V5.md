# HPEduVerse — Rotunda Learning V5 · Nhật ký khảo cổ

## Chạy
Mở `index.html` bằng Chrome/Edge. Nếu trình duyệt hạn chế module/CDN khi mở file, chạy từ thư mục này bằng `python -m http.server 8080` hoặc máy chủ tĩnh hiện có rồi truy cập `http://localhost:8080`. Không yêu cầu cài thư viện để xem renderer CPU/WebGL2 dự phòng; tải Three.js qua CDN là tùy điều kiện mạng. Chọn chất lượng thấp nếu dùng UHD 620.

## Điều khiển
- Click sàn trống để đi, WASD/phím mũi tên để di chuyển; giữ kéo chuột để xoay; Esc hủy đường đi hoặc thoát khóa chuột.
- Click nhãn hiện vật để mở PaleoDex. Máy quay cổ (Thước phim quá khứ) và Sổ giám định cổ sinh trên bàn nghiên cứu hỗ trợ click trực tiếp lên hình học hoặc nhãn tương tác.
- Mỗi phòng có một cổng vòm duy nhất: click vào khoảng mở của cổng từ sảnh để vào, click cổng từ trong phòng để về đúng cổng trong sảnh. Có thể đi qua ngưỡng hoặc dùng nút nhìn về cổng ra và nút về sảnh dự phòng. Các phòng được nạp riêng chứ không nối thành một mesh lớn.
- Cổng chính sảnh đóng, chọn để xác nhận về menu sách. Hoạt ảnh đóng/mở cửa chưa làm.

## Tài nguyên
Nạp qua **Tài nguyên** > Chọn nhiều file / Chọn thư mục hoặc các nút nạp riêng. Tệp được giữ trong phiên, không tự lưu GLB lên máy chủ. Tên file không dấu.
- `brachiosaurus-skeleton.glb`: bộ xương sảnh chính (có thể dùng lại ở Jura). `brachiosaurus.glb`: phục dựng sinh vật sống trong PaleoDex.
- `trex-skeleton.glb`: bộ xương trưng bày tại phòng 07; `trex.glb`: phục dựng sinh vật. `trex-skeleton-grouped.glb`: bộ xương 12 nhóm trong My Museum, khác với file trưng bày.
- Mô hình phục dựng bắt buộc: `triceratops.glb`, `brachiosaurus.glb`, `stegosaurus.glb`, `trex.glb`, `ankylosaurus.glb`, `archaeopteryx.glb`, `ceratosaurus.glb`.
- Mô hình chính và mẫu vật bổ sung được liệt kê trong phần **GLB bộ xương và bằng chứng độc lập** khi mở kho tài nguyên tại mỗi phòng. Tên file bộ xương `<id>-skeleton.glb`, mẫu nhỏ `<id>-fossil.glb`, mẫu treo tường `<id>-wall-fossil.glb`. Những file này độc lập với mô hình phục dựng. Mẫu vật chưa có nguồn thì không giả làm hóa thạch thật.
- `01-panorama.webp` đến `11-panorama.webp`: tranh toàn tường cong; `01-portal.webp` đến `11-portal.webp`: tranh trên cổng. Tỷ lệ ảnh phù hợp chiều dài cung / chiều cao; bản mẫu dùng tranh màu tạm. Không cần dựng Diorama.
- Vật liệu: thư mục marble-ivory, marble-burgundy, limestone, dome-plaster, walnut, bronze, fossil-bone với basecolor/normal/roughness; các GLB kiến trúc ngoài danh mục tích hợp chưa tự thay thế.
- MP3 tên loài; `main-theme.mp3`, `explore.mp3`, `my-museum.mp3`; `narration/07/stop-01.mp3` v.v.; `07-video.mp4` hoặc YouTube nhập từ máy quay cổ. Phát thật chưa được thử ở môi trường này.
- Bảy Profile loài bắt buộc có khung lịch sử khám phá với nguồn NHM / Field Museum; không tự đặt tổng số hóa thạch. Các hồ sơ còn lại có trường chờ kiểm chứng.

## Thay đổi V5
- Máy quay đặt trên bệ nhỏ khoảng 1,02 × 0,92 m ở góc gần cửa; bàn nghiên cứu ở góc đối diện, trục giữa dành cho lối tham quan.
- Tên trạm phim: Thước phim quá khứ. Tên trạm đánh giá: Sổ giám định cổ sinh; nộp hồ sơ, đạt 8/10 để nhận phần thưởng như cũ.
- Kiểm thử Chromium headless, trang được nạp bằng set_content do chính sách chặn file:// trong môi trường kiểm thử: click trực tiếp phần mở của 11 cổng từ sảnh và click ngược từ cả 11 phòng (22 thao tác), click máy quay/bàn nghiên cứu tại phòng 07, click sàn di chuyển; không ghi nhận lỗi JS. Node --check đạt. Chưa chạy WebGL2/Three.js, chưa thử với GLB thực tế hoặc đo FPS UHD 620. Không kiểm thử lại đầy đủ ngân hàng câu hỏi và cơ chế phần thưởng trong lượt V5. Các mô hình kiến trúc, hiện vật tạm và tài nguyên chưa tích hợp giữ giới hạn V4.
