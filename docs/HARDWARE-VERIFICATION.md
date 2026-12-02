# Hướng dẫn kiểm tra trên máy thật (Hardware Verification)

Trạng thái: **PENDING**. Mọi số đo trong báo cáo đến nay chạy trên SwiftShader (WebGL giả lập bằng CPU, headless).
SwiftShader cho số draw call và số tam giác đáng tin, nhưng **không cho FPS thật**. Cần đo trên máy mục tiêu
(Intel i5-8350U, 16 GB, Intel UHD 620) trước khi kết luận về hiệu năng.

## Chuẩn bị

1. `npm install`, rồi `npx vite build && npx vite preview --port 4173 --host 127.0.0.1` (hoặc đúp chuột `start-windows.bat`).
2. Mở Chrome hoặc Edge bản mới, cửa sổ 1920×1080 (hoặc toàn màn hình), cắm sạc, chế độ nguồn "Best performance".
3. Tắt các tab/ứng dụng nặng khác. Kiểm tra `chrome://gpu`: dòng WebGL2 phải là "Hardware accelerated".

## Cách đo

- Nhấn **F3** để mở bảng thông số (FPS, ms/khung, draw call, tam giác, texture, chế độ).
- Đổi chất lượng trong **Thiết lập → Chất lượng đồ hoạ**: `Thấp · UHD 620` (render scale 0,62), `Vừa` (0,82, mặc định), `Cao` (1,0 + mô hình bản High).
- Ở mỗi cảnh, đứng yên 10 giây rồi ghi FPS trung bình; sau đó đi một vòng 20 giây (WASD) và ghi FPS thấp nhất.

| Cảnh | Cách tới | Vị trí đo |
|---|---|---|
| Sảnh Rotunda | Bước vào bảo tàng | Ngay lối vào, nhìn về bộ xương |
| Phòng 07 (Kỷ Phấn Trắng) | Phím M → 07 | Cửa phòng, nhìn vào apse |
| My Museum | Menu → Bảo tàng của tôi → Phòng trưng bày 3D, hoặc đi qua cổng trong sảnh | Lối vào, nhìn bệ T. rex |

## Bảng ghi kết quả (điền trên máy thật)

| Cảnh | Chất lượng | FPS đứng yên | FPS thấp nhất khi đi | Draw call | Ghi chú |
|---|---|---|---|---|---|
| Sảnh | Thấp | | | | |
| Sảnh | Vừa | | | | |
| Sảnh | Cao | | | | |
| Phòng 07 | Thấp | | | | |
| Phòng 07 | Vừa | | | | |
| Phòng 07 | Cao | | | | |
| My Museum | Thấp | | | | |
| My Museum | Vừa | | | | |
| My Museum | Cao | | | | |

## Tiêu chí

- UHD 620, chế độ Thấp: ≥ 30 FPS đứng yên, ≥ 24 FPS khi đi ở cả ba cảnh.
- Không giật khi mở/đóng bảng, khi chuyển cảnh (màn tải che toàn bộ quá trình nạp).
- Chuyển qua lại sảnh ↔ phòng 07 ↔ My Museum 5 lần: bộ nhớ tab (Task Manager của Chrome) không tăng mãi.

Gửi lại bảng trên (hoặc ảnh chụp bảng F3) để cập nhật trạng thái **Hardware Verification** trong báo cáo.
