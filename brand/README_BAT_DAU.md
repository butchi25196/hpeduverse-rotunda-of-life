# HPEduVerse | Bộ nhận diện chính thức v1.3

**Nguồn chuẩn duy nhất:** `00_Ban_Chot_Goc/LOGO_CHOT_ANH_GOC_GIU_NGUY_1448x1086.png` – bản sao nguyên pixel từ ảnh người dùng đã chốt ngày 26/11/2026.

## Các quy định đã chốt
1. Giữ hình lục giác HP hình học và mũ tốt nghiệp; giữ cân đối nét đứng bên trái của chữ P và trục giữa tổng thể.
2. Chỉ dùng **hai màu thương hiệu phẳng**: Deep Navy #0B2B4D và Coral #FF6036. Trắng là nền/khoảng âm, không phải màu nhận diện thứ ba. Không dùng gradient, bóng đổ hay trang trí cong trong logo chính.
3. Chữ viết chính xác: **HPEduVerse** (không tách thành 3 từ).
4. Slogan chính thức: **Khám phá tri thức – Kiến tạo tương lai**. Giữ dấu gạch ngang dài vừa “–” và dấu tiếng Việt.
5. Đường biên nhìn thấy của dòng tên thương hiệu và slogan trong bố cục ngang phải căn cùng mép trái/phải (theo ảnh chốt).
6. Dùng cấu trúc đã chốt không tự ý thay đổi mũ, chữ HP, góc lục giác, tỷ lệ, màu, độ dày nét.
7. Khi thu nhỏ không cố giữ slogan nếu không đủ rõ; ưu tiên bản không slogan và icon.
8. Hai nhánh: **HPEdu Learn** và **HPEdu Explore**; thương hiệu mẹ luôn là HPEduVerse.

## Cấu trúc giao hàng
- **00_Ban_Chot_Goc**: ảnh chuẩn, nguyên vẹn 100%, nền sáng như đã chốt.
- **01_Logo_PNG_Trong_Suot**: tách nền từ ảnh, logo ngang có/không slogan, biểu tượng HP, chữ/slogan riêng, trắng/navy/cam.
- **02_Logo_Vector_Truy_Vet**: SVG **được truy vết từ pixel** (phẳng, có thể phóng to). Đây là bản vector *tái dựng từ ảnh*, không phải tài liệu vector gốc do tác giả cung cấp; tránh dùng thay ảnh chốt để đối chiếu hình dạng pháp lý.
- **03_App_Icon_Favicon**: icon ứng dụng, biểu tượng vuông, favicon theo ảnh chốt.
- **04_An_Pham_So**: banner website, ảnh chia sẻ và nội dung mạng xã hội.
- **05_He_Sinh_Thai**: hai nhánh ứng dụng, chỉ là khóa chữ theo quy chuẩn màu, không thay thế logo mẹ.
- **06_Cam_Nang_Quy_Chuan**: cẩm nang PDF chính thức, bảng màu JSON, quy chuẩn nhận diện.
- **07_Kiem_Tra**: kiểm kê và SHA-256.

## Phân biệt độ trung thực
- **Ảnh gốc** giữ nguyên toàn bộ pixel của file đầu vào.
- **PNG nền trong suốt** được tách nền thuật toán, có nội suy viền, vì vậy có thể khác pixel nguồn ở vùng biên.
- **SVG** là đồ họa truy vết gần đúng, ưu tiên hai màu phẳng và hình học, không khẳng định trùng khớp tuyệt đối từng pixel; hãy duyệt riêng nếu in số lượng lớn.
- **Icon** được cắt từ ảnh gốc và xử lý nền bao quanh, không được dựng lại bằng AI.

Không phát hành kèm file font (font đã được nhúng trong PDF, đường chữ trong SVG được truy vết từ ảnh).
