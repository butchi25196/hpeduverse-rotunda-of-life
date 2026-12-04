# Ghi nhận sử dụng công cụ AI (Master Directive mục 15)

Tài liệu này ghi lại phạm vi các công cụ AI đã tham gia dự án, để phân biệt rõ phần AI hỗ trợ với dữ liệu khoa học,
mẫu vật và phần nghiên cứu của học sinh. Cập nhật mỗi khi có công cụ hoặc phạm vi mới.

| Công cụ | Phạm vi sử dụng | Không dùng cho |
|---|---|---|
| Claude (Claude Code) | Viết và sửa mã nguồn (Three.js, UI, kiểm thử), dựng kiến trúc procedural, tạo bản GLB dẫn xuất Low/High, kiểm kê tài nguyên, cập nhật Master Checklist, viết báo cáo kỹ thuật. | Không tạo dữ liệu khoa học, nguồn trích dẫn hay kết quả nghiên cứu; không tạo ảnh/mô hình mẫu vật. |
| ChatGPT → Tripo (theo sheet "ChatGPT → Tripo" của Master Checklist) | Người dùng tạo ảnh tham chiếu rồi dựng một số GLB phục dựng/minh hoạ. | Các GLB này là **mô hình phục dựng hoặc minh hoạ**, không phải scan hóa thạch thật; nhãn trong bảo tàng ghi đúng loại (`kindLabel` trong `src/data/exhibits.js`). |
| Ảnh minh hoạ 12 mảnh xương T. rex (`assets/rewards/trex-parts/`) | Minh hoạ cụm xương cho Legacy of Life. | Không phải ảnh chụp mẫu vật; giao diện ghi "ảnh minh họa, không phải ảnh mẫu thật". |
| Flow (sheet "Prompt phim Flow") | Dự kiến sản xuất 11 phim Echoes of Time. | Chưa có phim nào trong repo; trình phát báo "chưa có phim", không phát video giả. |

Nguyên tắc:

- Màu da, tóc, mô mềm của Homo erectus/Homo sapiens và các sinh vật phục dựng là giả định phục dựng.
- Dữ liệu khoa học chưa kiểm chứng giữ cờ `review: true` (chờ duyệt) và không có nguồn tự tạo.
- Nhật ký nghiên cứu, dữ liệu gốc và minh chứng thực hiện của học sinh được giữ nguyên; AI không tạo bằng chứng nghiên cứu.
