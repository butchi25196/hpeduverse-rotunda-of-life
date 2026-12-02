# Phương án bố trí hiện vật — sảnh và 11 phòng (kế hoạch cho Phase 2)

Lập ngày 02/12/2026, trong Phase 1. **Phương án ban đầu; trạng thái triển khai ở mục ngay dưới.** Bảng chi tiết (toạ độ, file, trạng thái, thứ tự tuyến) ở sheet `04 Bố trí 12 không gian` của `docs/HPEduVerse_Resource_Collection_Phase2.xlsx`. File đó được tạo lại bằng `python3 tools/build-resource-workbook.py`.

## Trạng thái triển khai (cập nhật 02/12/2026, Master Directive WP-C/WP-D)

- **Đã triển khai:** 34 GLB trong kho tự nạp vào 11 phòng qua `REPO_MODELS` (`src/data/exhibits.js`), bản Low/High dẫn xuất; nhãn loại (hóa thạch / bản sao / phục dựng / dấu vết / đá / tượng bán thân / công cụ) lấy từ `kindLabel`; bệ có bục nâng cho mẫu nhỏ; phòng 11 đặt hộp sọ và chân dung trên bệ đá (mô hình đã có giá gỗ riêng), ghi rõ là chuỗi so sánh, không phải đường thẳng tổ tiên; `human-reference.glb` chỉ ở studio tỉ lệ.
- **My Museum** (`src/museum/MyMuseum.js`): cổng 3D trong sảnh ở 345°, phòng 28×34 m, bệ T. rex trung tâm, 12 tủ kỷ vật, vách Legacy 6×2.
- **Còn trống vì chưa có file:** xem `docs/asset-audit/INVENTORY.md` (danh sách thiếu thật, chờ chuyển, cần sửa và đề nghị tài nguyên). Vị trí trống giữ bệ/tủ với nhãn "chờ mô hình", không dựng nội dung giả.
- `archaeopteryx-fossil.glb` không nạp (không texture/UV, specular-glossiness) cho đến khi được xuất lại.

## Nguyên tắc chung

- Mỗi hiện vật ghi đúng một loại: **hóa thạch thật** (quét từ mẫu), **bản sao (cast)**, **mô hình phục dựng** hoặc **mô hình minh họa**. Hiện chưa có hóa thạch thật nào trong kho, nên mọi nhãn hiện ghi "mô hình" hoặc "bản sao".
- Không đặt sinh vật khác thời trong cùng một cảnh. Mỗi nhãn ghi kỷ và khoảng thời gian.
- Không che panorama: hiện vật trước tường apse thấp hơn 2/3 chiều cao tường. Không đặt gì trên trục lối vào → bệ chính, lối rộng ít nhất 3 m.
- Ưu tiên tái sử dụng: các vị trí bệ, tủ kính và vách bằng chứng của V5 (`buildRoom`), `case.glb`, `research-desk.glb`, `film-camera.glb`, và texture đã có.
- Mọi GLB vượt 120.000 tam giác phải có bản Low/High dẫn xuất (`npm run derive-assets`) trước khi đặt. Hiện có 9 file như vậy (sheet 03, nhóm 2), lớn nhất là `coelophysis.glb` với 4,77 triệu tam giác.

## Sảnh trung tâm (00)

Brachiosaurus vẫn là điểm nhấn duy nhất. Không thêm bộ xương lớn nào khác, và không lấp đầy vành trống giữa lan can (r 8,0 m) và tường (r 17,1 m).

| Hạng mục | Vị trí | Lý do |
|---|---|---|
| Vành dòng thời gian: 12 biển đồng | Gắn trên trụ lan can nhung, mỗi biển hướng về một cổng | Nối mỗi cổng với kỷ của nó mà không thêm vật cản trên sàn |
| 4 tủ kính "mẫu vật mở đầu" (`case.glb`) | r 12,5 m tại 45°, 135°, 225°, 315°, nằm giữa hai cổng | Giới thiệu trước bốn nhóm phòng; không nằm trên đường từ tâm ra cổng |
| 2 bục thông tin | Hai bên cổng chính, r 14 m, ±15° | Dạy cách đọc nhãn và cách phân biệt hóa thạch, bản sao, phục dựng ngay từ lối vào |
| 2 ghế nghỉ | r 11 m tại 75° và 285°, hướng vào bộ xương | Có chỗ dừng chân mà không chắn cổng 02/03 và 09/10 |

## Mười một phòng

Toạ độ tính theo hệ của phòng V5. Lối vào nằm ở z dương, apse có panorama ở z âm, bán kính R là 20 m (phòng 07/08 là 24 m, phòng 06 là 26 m).

| Phòng | Thời kỳ | Hiện vật chính (bệ apse) | Bổ sung | Ý chính của bài học |
|---|---|---|---|---|
| 01 Sự bùng nổ của sự sống | Cambri | Anomalocaris (có) | Bọ ba thùy (có); Hallucigenia và Opabinia phóng to trong tủ kính | Đa dạng hình thái; diễn giải hóa thạch có thể bị sửa |
| 02 Chinh phục đất liền | Ordovic–Devon | Dunkleosteus (cần) | Giáp đầu (bản sao), Acanthostega (cần), Tiktaalik (có), thực vật sơ khai (procedural) | Chuỗi chuyển tiếp cá → bốn chân |
| 03 Rừng Than Đá | Than Đá | Arthropleura (cần) | Meganeura treo cao 2,4 m (cần), lá dương xỉ (có, cần Low), thân Lepidodendron (procedural) | Than đá hình thành từ đâu; giả thuyết oxy, ghi rõ là giả thuyết |
| 04 Đại tuyệt chủng Permi | Permi | Dimetrodon và bộ xương (cần) | Lystrosaurus (cần), khối địa tầng (procedural) | Synapsid không phải khủng long; những loài sống sót |
| 05 Bình minh khủng long | Tam Điệp | Plateosaurus và bộ xương (có, cần Low) | Coelophysis (có, bắt buộc Low), phiến dấu chân (cần) | Khủng long đầu tiên; dấu chân là bằng chứng hành vi |
| 06 Kỷ Jura | Jura | Brachiosaurus phục dựng (có) | Stegosaurus, Ceratosaurus, Archaeopteryx (có); phiến Solnhofen (cần) | Sauropod khổng lồ; Archaeopteryx là dạng chuyển tiếp |
| 07 Kỷ Phấn Trắng | Phấn Trắng | Bộ xương T. rex và phục dựng (có) | Triceratops, Ankylosaurus (có); răng T. rex, hộp sọ Triceratops (cần) | Hệ sinh thái Maastricht. Nếu thêm Pteranodon thì tách nhãn vì khác thời |
| 08 Bá chủ đại dương | Chuyên đề | Mosasaurus và bộ xương treo (cần) | Ichthyosaurus (cần), cúc đá (có, cần Low), răng megalodon ở khu Tân Sinh (cần) | Bò sát biển không phải khủng long. Vách thấp tách khu Trung Sinh và Tân Sinh |
| 09 Tuyệt chủng K–Pg | 66 triệu năm | Thiên thạch đại diện (có, cần Low) | Sa bàn Chicxulub, khối địa tầng có lớp iridi, ổ trứng (cả ba procedural) | Chuỗi bằng chứng của vụ va chạm |
| 10 Động vật có vú | Tân Sinh / Pleistocen | Voi ma mút (có) và bộ xương (cần) | Smilodon, ngà ma mút (cần) | Thích nghi kỷ Băng hà |
| 11 Tiến hóa loài người | Tiền sử | Homo erectus (cần) | Homo sapiens (cần), hộp sọ hominin (có, cần Low), công cụ đá (có), bếp lửa (procedural) | Tiến hóa phân nhánh, không phải chuỗi thẳng |

Tuyến tham quan trong mỗi phòng: lối vào → bệ chính → bệ phụ bên phải → tủ kính → vách bằng chứng → bàn nghiên cứu ở góc lối ra. Thứ tự này khớp với thuyết minh V5 (‹ ›).
