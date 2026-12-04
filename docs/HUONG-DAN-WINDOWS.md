# Hướng dẫn khởi chạy trên Windows — HPEduVerse · The Rotunda of Life (Phase 1)

Ứng dụng nạp GLB/texture bằng HTTP, vì vậy **không mở trực tiếp `index.html` bằng đúp chuột** (trình duyệt chặn `file://`). Dùng một trong các cách dưới đây.

## 1. Chuẩn bị (một lần)
1. Cài **Node.js LTS** (khuyến nghị 20.x hoặc 22.x) từ https://nodejs.org — chọn bản *Windows Installer (.msi)*, giữ tùy chọn mặc định (có `npm`).
2. Mở **PowerShell** hoặc **Command Prompt** trong thư mục dự án (trong File Explorer: gõ `cmd` vào thanh địa chỉ rồi Enter).
3. Cài thư viện (cần Internet lần đầu, khoảng vài chục MB):
   ```bat
   npm install
   ```
   Lệnh này cài `three@0.160.1` (đúng phiên bản V5) và `vite` cùng các công cụ dev. Không cần Python cho phần chạy web.

## 2. Chạy nhanh (khuyến nghị)
Đúp chuột **`start-windows.bat`** ở thư mục gốc. Tệp này kiểm tra Node.js, tự chạy `npm install` nếu chưa có `node_modules`, rồi mở trình duyệt tại `http://127.0.0.1:5173`.

Hoặc chạy thủ công:
```bat
npm run dev
```
rồi mở **Chrome** hoặc **Edge** tại `http://127.0.0.1:5173`.

## 3. Bản build tĩnh (giống bản phát hành)
```bat
npm run build
npm run preview
```
Mở `http://127.0.0.1:4173`. Thư mục `dist/` chứa trang đã đóng gói **và bản sao nguyên trạng** của `assets/`, `assets-derived/`, `config/`, `brand/` cùng bộ giải mã Draco (`dist/vendor/draco/`). Có thể phục vụ `dist/` bằng bất kỳ máy chủ tĩnh nào, ví dụ nếu đã có Python:
```bat
py -m http.server 8080 -d dist
```

## 4. Cấu hình đề xuất cho Intel UHD 620 (i5-8350U, 16 GB)
- Dùng Chrome/Edge bản mới, cắm sạc, chế độ nguồn *Best performance*.
- Kiểm tra `chrome://gpu` (hoặc `edge://gpu`): mục *WebGL2* phải là *Hardware accelerated*. Nếu trình duyệt đang chạy phần mềm (SwiftShader) thì FPS sẽ rất thấp.
- Trong thanh điều khiển dưới khung 3D, ô chất lượng:
  - **Thấp · UHD 620** / **Vừa** (mặc định): dùng bộ GLB dẫn xuất *Low*, 5 nguồn sáng (nền, giếng trời, 2 đèn rọi, 1 đèn hắt mái vòm), không bóng đổ động, bóng tiếp xúc giả dưới bộ xương.
  - **Cao**: dùng bộ GLB dẫn xuất *High*, 8 nguồn sáng, 1 bóng đổ — chỉ dành cho GPU rời.
- Góc trên phải khung 3D hiển thị `FPS · số tam giác`. Trong DevTools Console có thể gọi `rotundaPerf()` (draw call, tam giác, texture), `rotundaHall()` (tài nguyên đã nạp/lỗi, thông số đặt GLB), `rotundaAssets()` (trạng thái từng tài nguyên).

## 5. Công cụ kiểm tra tài nguyên
```bat
py tools\audit-assets.py          :: kiểm tra đường dẫn/header theo manifest -> asset-audit.json
npm run inspect-glb               :: đo bounds/tam giác/vật liệu GLB -> docs\asset-inspection.json
npm run derive-assets             :: tạo lại bản dẫn xuất Low/High trong assets-derived\ (không sửa assets\)
npm run derive-columns            :: chỉ tạo lại cột modular column-modular.glb (cần Python + Pillow để đổi cỡ texture)
```
Xem GLB riêng lẻ khi đang `npm run dev`: `http://127.0.0.1:5173/tools/viewer/?f=assets/architecture/arch.glb&view=front` (view: `front|side|top|below|iso|inside`).

## 6. Sự cố thường gặp
| Hiện tượng | Cách xử lý |
|---|---|
| `'npm' is not recognized` | Cài lại Node.js, đóng/mở lại cửa sổ lệnh. |
| Trang trắng khi mở `index.html` trực tiếp | Phải chạy qua `npm run dev` / `npm run preview` / máy chủ tĩnh. |
| Header hiện "Lỗi kết xuất" hoặc renderer CPU | WebGL2 bị tắt; bật *Use hardware acceleration* trong cài đặt trình duyệt. |
| Mái vòm/cột hiện khối đơn giản có nhãn PLACEHOLDER | GLB tương ứng thiếu/hỏng; xem `rotundaHall().failed` trong Console. Sảnh vẫn chạy. |
| Cổng 5173 bận | `npm run dev -- --port 5180`. |
