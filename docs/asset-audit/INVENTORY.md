# Kiểm kê tài nguyên — Master Checklist (02/12/2026, commit 40a8e56)

Sinh tự động bởi `python3 tools/sync-master-checklist.py` từ `docs/HPEduVerse_Master_Resource_Checklist.xlsx` (305 mục) và repository. Căn cứ từng dòng nằm ở cột O của sheet và trong `master-audit.json`.

## Trạng thái trước → sau

| Trạng thái | Trước | Sau |
|---|---:|---:|
| Chưa thu thập | 50 | 99 |
| Đang thu thập | 0 | 0 |
| Đã thu thập | 106 | 16 |
| Đã tích hợp | 19 | 121 |
| Cần kiểm kê | 67 | 0 |
| Cần sửa | 0 | 3 |
| Tạm hoãn | 48 | 48 |
| Không cần | 15 | 18 |

## Cần sửa (3)

| ID | P | Phòng | Tên | Đường dẫn | Việc cần làm |
|---|---|---|---|---|---|
| M-06-archaeopteryx-fossil | P1 | 06 | Hóa thạch Archaeopteryx | `assets/exhibits/06/archaeopteryx-fossil.glb` | Mô hình không có texture/UV và dùng specular-glossiness: hiển thị thành tấm trắng. Cần xuất lại có texture; tủ kính để trống, ghi "chờ xuất lại". |
| MU-P09 | P1 | 09 | Tranh trên cổng – Đại tuyệt chủng – Dấu mốc 66 triệu năm | `assets/murals/09-portal.webp` | File có trong repo nhưng tên sai đuôi kép: assets/murals/09-portal.webp.webp. Đổi tên thành assets/murals/09-portal.webp (không tự đổi tên file người dùng). Hiện không nạp được. |
| MU-P10 | P1 | 10 | Tranh trên cổng – Kỷ nguyên động vật có vú | `assets/murals/10-portal.webp` | File có trong repo nhưng tên sai đuôi kép: assets/murals/10-portal.webp.webp. Đổi tên thành assets/murals/10-portal.webp (không tự đổi tên file người dùng). Hiện không nạp được. |

## Người dùng đã chuẩn bị, chờ chuyển vào repo (2)

Checklist ghi "Đã thu thập" nhưng file chưa có trong repository. Không yêu cầu tạo lại; chỉ cần chép file vào đúng đường dẫn.

| ID | P | Phòng | Tên | Đường dẫn |
|---|---|---|---|---|
| RW-DIMETRODON-SKULL | P1 | My Museum | Hộp sọ Dimetrodon làm di sản | `assets/rewards/04-dimetrodon-skull.glb` |
| TX-17 | P2 | Chung | Trần phòng | `assets/textures/acoustic/basecolor.webp` |

## Còn thiếu thật (99)

| ID | P | Phòng | Nhóm | Tên | Đường dẫn |
|---|---|---|---|---|---|
| VO-00-01 | P1 | 00 | Thuyết minh | Điểm 01: Chào mừng và định hướng | `assets/audio/narration/00/stop-01.mp3` |
| VO-00-02 | P1 | 00 | Thuyết minh | Điểm 02: Brachiosaurus | `assets/audio/narration/00/stop-02.mp3` |
| VO-00-03 | P1 | 00 | Thuyết minh | Điểm 03: Dòng thời gian sự sống | `assets/audio/narration/00/stop-03.mp3` |
| VO-00-04 | P1 | 00 | Thuyết minh | Điểm 04: Bản đồ 11 phòng | `assets/audio/narration/00/stop-04.mp3` |
| VO-01-01 | P1 | 01 | Thuyết minh | Điểm 01: Biển Cambri | `assets/audio/narration/01/stop-01.mp3` |
| VO-01-02 | P1 | 01 | Thuyết minh | Điểm 02: Bọ ba thùy | `assets/audio/narration/01/stop-02.mp3` |
| VO-01-03 | P1 | 01 | Thuyết minh | Điểm 03: Anomalocaris | `assets/audio/narration/01/stop-03.mp3` |
| VO-01-04 | P1 | 01 | Thuyết minh | Điểm 04: Đa dạng hóa sinh vật | `assets/audio/narration/01/stop-04.mp3` |
| VO-02-01 | P1 | 02 | Thuyết minh | Điểm 01: Sự sống lên cạn | `assets/audio/narration/02/stop-01.mp3` |
| VO-02-02 | P1 | 02 | Thuyết minh | Điểm 02: Dunkleosteus | `assets/audio/narration/02/stop-02.mp3` |
| VO-02-03 | P1 | 02 | Thuyết minh | Điểm 03: Tiktaalik | `assets/audio/narration/02/stop-03.mp3` |
| VO-02-04 | P1 | 02 | Thuyết minh | Điểm 04: Acanthostega | `assets/audio/narration/02/stop-04.mp3` |
| WALL-02-2 | P1 | 02 | Hiện vật 3D | Mẫu treo tường — Tiktaalik | `assets/exhibits/02/tiktaalik-wall-fossil.glb` |
| VO-03-01 | P1 | 03 | Thuyết minh | Điểm 01: Rừng Than Đá | `assets/audio/narration/03/stop-01.mp3` |
| VO-03-02 | P1 | 03 | Thuyết minh | Điểm 02: Lá hóa thạch | `assets/audio/narration/03/stop-02.mp3` |
| VO-03-03 | P1 | 03 | Thuyết minh | Điểm 03: Meganeura | `assets/audio/narration/03/stop-03.mp3` |
| VO-03-04 | P1 | 03 | Thuyết minh | Điểm 04: Arthropleura | `assets/audio/narration/03/stop-04.mp3` |
| VO-04-01 | P1 | 04 | Thuyết minh | Điểm 01: Kỷ Permi | `assets/audio/narration/04/stop-01.mp3` |
| VO-04-02 | P1 | 04 | Thuyết minh | Điểm 02: Dimetrodon | `assets/audio/narration/04/stop-02.mp3` |
| VO-04-03 | P1 | 04 | Thuyết minh | Điểm 03: Lystrosaurus | `assets/audio/narration/04/stop-03.mp3` |
| VO-04-04 | P1 | 04 | Thuyết minh | Điểm 04: Đại tuyệt chủng | `assets/audio/narration/04/stop-04.mp3` |
| WALL-04-1 | P1 | 04 | Hiện vật 3D | Mẫu treo tường — Dimetrodon | `assets/exhibits/04/dimetrodon-wall-fossil.glb` |
| VO-05-01 | P1 | 05 | Thuyết minh | Điểm 01: Kỷ Tam Điệp | `assets/audio/narration/05/stop-01.mp3` |
| VO-05-02 | P1 | 05 | Thuyết minh | Điểm 02: Plateosaurus | `assets/audio/narration/05/stop-02.mp3` |
| VO-05-03 | P1 | 05 | Thuyết minh | Điểm 03: Coelophysis | `assets/audio/narration/05/stop-03.mp3` |
| VO-05-04 | P1 | 05 | Thuyết minh | Điểm 04: Dấu chân | `assets/audio/narration/05/stop-04.mp3` |
| WALL-05-1 | P1 | 05 | Hiện vật 3D | Mẫu treo tường — Plateosaurus | `assets/exhibits/05/plateosaurus-wall-fossil.glb` |
| WALL-05-2 | P1 | 05 | Hiện vật 3D | Mẫu treo tường — Coelophysis | `assets/exhibits/05/coelophysis-wall-fossil.glb` |
| CASE-06 | P1 | 06 | Hiện vật 3D | Mẫu hóa thạch nhỏ — Brachiosaurus | `assets/exhibits/06/brachiosaurus-fossil.glb` |
| VO-06-01 | P1 | 06 | Thuyết minh | Điểm 01: Kỷ Jura | `assets/audio/narration/06/stop-01.mp3` |
| VO-06-02 | P1 | 06 | Thuyết minh | Điểm 02: Brachiosaurus | `assets/audio/narration/06/stop-02.mp3` |
| VO-06-03 | P1 | 06 | Thuyết minh | Điểm 03: Stegosaurus | `assets/audio/narration/06/stop-03.mp3` |
| VO-06-04 | P1 | 06 | Thuyết minh | Điểm 04: Ceratosaurus | `assets/audio/narration/06/stop-04.mp3` |
| WALL-06-1 | P1 | 06 | Hiện vật 3D | Mẫu treo tường — Brachiosaurus | `assets/exhibits/06/brachiosaurus-wall-fossil.glb` |
| WALL-06-2 | P1 | 06 | Hiện vật 3D | Mẫu treo tường — Stegosaurus | `assets/exhibits/06/stegosaurus-wall-fossil.glb` |
| M-07-triceratops-skull | P1 | 07 | Hiện vật 3D | Hộp sọ Triceratops | `assets/exhibits/07/triceratops-skull.glb` |
| VO-07-01 | P1 | 07 | Thuyết minh | Điểm 01: Kỷ Phấn Trắng | `assets/audio/narration/07/stop-01.mp3` |
| VO-07-02 | P1 | 07 | Thuyết minh | Điểm 02: T. rex | `assets/audio/narration/07/stop-02.mp3` |
| VO-07-03 | P1 | 07 | Thuyết minh | Điểm 03: Triceratops | `assets/audio/narration/07/stop-03.mp3` |
| VO-07-04 | P1 | 07 | Thuyết minh | Điểm 04: Ankylosaurus | `assets/audio/narration/07/stop-04.mp3` |
| WALL-07-1 | P1 | 07 | Hiện vật 3D | Mẫu treo tường — Tyrannosaurus rex | `assets/exhibits/07/trex-wall-fossil.glb` |
| WALL-07-2 | P1 | 07 | Hiện vật 3D | Mẫu treo tường — Triceratops | `assets/exhibits/07/triceratops-wall-fossil.glb` |
| CASE-08 | P1 | 08 | Hiện vật 3D | Mẫu hóa thạch nhỏ — Mosasaurus | `assets/exhibits/08/mosasaurus-fossil.glb` |
| M-08-ichthyosaur | P1 | 08 | Hiện vật 3D | Ichthyosaurus | `assets/exhibits/08/ichthyosaurus.glb` |
| M-08-megalodon-tooth | P1 | 08 | Hiện vật 3D | Răng Otodus megalodon | `assets/exhibits/08/megalodon-tooth.glb` |
| M-08-mosasaurus | P1 | 08 | Hiện vật 3D | Mosasaurus | `assets/exhibits/08/mosasaurus.glb` |
| VO-08-01 | P1 | 08 | Thuyết minh | Điểm 01: Biển tiền sử | `assets/audio/narration/08/stop-01.mp3` |
| VO-08-02 | P1 | 08 | Thuyết minh | Điểm 02: Mosasaurus | `assets/audio/narration/08/stop-02.mp3` |
| VO-08-03 | P1 | 08 | Thuyết minh | Điểm 03: Ichthyosaurus | `assets/audio/narration/08/stop-03.mp3` |
| VO-08-04 | P1 | 08 | Thuyết minh | Điểm 04: Cúc đá | `assets/audio/narration/08/stop-04.mp3` |
| WALL-08-1 | P1 | 08 | Hiện vật 3D | Mẫu treo tường — Mosasaurus | `assets/exhibits/08/mosasaurus-wall-fossil.glb` |
| WALL-08-2 | P1 | 08 | Hiện vật 3D | Mẫu treo tường — Cúc đá | `assets/exhibits/08/ammonite-wall-fossil.glb` |
| IM-05 | P1 | 09 | Ảnh khoa học | Ảnh thạch anh biến dạng | `assets/evidence/09/shocked-quartz.webp` |
| IM-06 | P1 | 09 | Ảnh khoa học | Ảnh hạt cầu va chạm | `assets/evidence/09/impact-spherules.webp` |
| IM-08 | P1 | 09 | Ảnh khoa học | Bản đồ cấu trúc Chicxulub | `assets/evidence/09/chicxulub-map.webp` |
| M-09-chicxulub | P1 | 09 | Hiện vật 3D | Mô hình cấu trúc Chicxulub | `assets/exhibits/09/chicxulub.glb` |
| VO-09-01 | P1 | 09 | Thuyết minh | Điểm 01: Ranh giới K–Pg | `assets/audio/narration/09/stop-01.mp3` |
| VO-09-02 | P1 | 09 | Thuyết minh | Điểm 02: Mẫu thiên thạch | `assets/audio/narration/09/stop-02.mp3` |
| VO-09-03 | P1 | 09 | Thuyết minh | Điểm 03: Chicxulub | `assets/audio/narration/09/stop-03.mp3` |
| VO-09-04 | P1 | 09 | Thuyết minh | Điểm 04: Bằng chứng địa tầng | `assets/audio/narration/09/stop-04.mp3` |
| WALL-09-1 | P1 | 09 | Hiện vật 3D | Mẫu treo tường — Mẫu thiên thạch đại diện | `assets/exhibits/09/meteorite-wall-fossil.glb` |
| M-10-smilodon | P1 | 10 | Hiện vật 3D | Smilodon | `assets/exhibits/10/smilodon.glb` |
| VO-10-01 | P1 | 10 | Thuyết minh | Điểm 01: Kỷ nguyên thú | `assets/audio/narration/10/stop-01.mp3` |
| VO-10-02 | P1 | 10 | Thuyết minh | Điểm 02: Ma mút | `assets/audio/narration/10/stop-02.mp3` |
| VO-10-03 | P1 | 10 | Thuyết minh | Điểm 03: Smilodon | `assets/audio/narration/10/stop-03.mp3` |
| VO-10-04 | P1 | 10 | Thuyết minh | Điểm 04: Ngà hóa thạch | `assets/audio/narration/10/stop-04.mp3` |
| WALL-10-1 | P1 | 10 | Hiện vật 3D | Mẫu treo tường — Voi ma mút lông dài | `assets/exhibits/10/mammoth-wall-fossil.glb` |
| WALL-10-2 | P1 | 10 | Hiện vật 3D | Mẫu treo tường — Smilodon | `assets/exhibits/10/smilodon-wall-fossil.glb` |
| VO-11-01 | P1 | 11 | Thuyết minh | Điểm 01: Tiến hóa phân nhánh | `assets/audio/narration/11/stop-01.mp3` |
| VO-11-02 | P1 | 11 | Thuyết minh | Điểm 02: Hộp sọ hominin | `assets/audio/narration/11/stop-02.mp3` |
| VO-11-03 | P1 | 11 | Thuyết minh | Điểm 03: Homo erectus | `assets/audio/narration/11/stop-03.mp3` |
| VO-11-04 | P1 | 11 | Thuyết minh | Điểm 04: Công cụ đá | `assets/audio/narration/11/stop-04.mp3` |
| WALL-11-1 | P1 | 11 | Hiện vật 3D | Mẫu treo tường — Homo erectus | `assets/exhibits/11/homo-erectus-wall-fossil.glb` |
| WALL-11-2 | P1 | 11 | Hiện vật 3D | Mẫu treo tường — Homo sapiens | `assets/exhibits/11/homo-sapiens-wall-fossil.glb` |
| IM-07 | P1 | Chung | Ảnh khoa học | Bản đồ cổ địa lý chọn lọc | `assets/evidence/paleomaps/` |
| IM-04 | P1 | My Museum | Chứng nhận | Nền chứng chỉ A4 ngang | `assets/ui/certificate-background.png` |
| FILM-01 | P2 | 01 | Phim tư liệu | Echoes of Time – Sự bùng nổ của sự sống | `assets/videos/01-film.mp4` |
| FILM-02 | P2 | 02 | Phim tư liệu | Echoes of Time – Sự sống chinh phục đất liền | `assets/videos/02-film.mp4` |
| M-02-cooksonia | P2 | 02 | Hiện vật 3D | Thực vật trên cạn sơ khai | `assets/exhibits/02/land-plants.glb` |
| FILM-03 | P2 | 03 | Phim tư liệu | Echoes of Time – Rừng Than Đá khổng lồ | `assets/videos/03-film.mp4` |
| FILM-04 | P2 | 04 | Phim tư liệu | Echoes of Time – Kỷ Permi | `assets/videos/04-film.mp4` |
| FILM-05 | P2 | 05 | Phim tư liệu | Echoes of Time – Bình minh của khủng long | `assets/videos/05-film.mp4` |
| M-05-early-archosaur | P2 | 05 | Hiện vật 3D | Archosaur đại diện | `assets/exhibits/05/early-archosaur.glb` |
| FILM-06 | P2 | 06 | Phim tư liệu | Echoes of Time – Kỷ Jura | `assets/videos/06-film.mp4` |
| M-06-rhamphorhynchus | P2 | 06 | Hiện vật 3D | Rhamphorhynchus | `assets/exhibits/06/rhamphorhynchus.glb` |
| FILM-07 | P2 | 07 | Phim tư liệu | Echoes of Time – Kỷ Phấn Trắng | `assets/videos/07-film.mp4` |
| M-07-pteranodon | P2 | 07 | Hiện vật 3D | Pteranodon | `assets/exhibits/07/pteranodon.glb` |
| M-07-quetzalcoatlus | P2 | 07 | Hiện vật 3D | Quetzalcoatlus | `assets/exhibits/07/quetzalcoatlus.glb` |
| FILM-08 | P2 | 08 | Phim tư liệu | Echoes of Time – Những bá chủ đại dương | `assets/videos/08-film.mp4` |
| M-08-megalodon | P2 | 08 | Hiện vật 3D | Otodus megalodon | `assets/exhibits/08/megalodon.glb` |
| M-08-plesiosaur | P2 | 08 | Hiện vật 3D | Plesiosaurus | `assets/exhibits/08/plesiosaurus.glb` |
| FILM-09 | P2 | 09 | Phim tư liệu | Echoes of Time – Đại tuyệt chủng | `assets/videos/09-film.mp4` |
| M-09-dino-eggs | P2 | 09 | Hiện vật 3D | Trứng khủng long hóa thạch | `assets/exhibits/09/dino-eggs.glb` |
| FILM-10 | P2 | 10 | Phim tư liệu | Echoes of Time – Kỷ nguyên động vật có vú | `assets/videos/10-film.mp4` |
| M-10-early-mammal | P2 | 10 | Hiện vật 3D | Thú nhỏ đầu Tân Sinh | `assets/exhibits/10/early-mammal.glb` |
| M-10-megatherium | P2 | 10 | Hiện vật 3D | Lười đất khổng lồ | `assets/exhibits/10/megatherium.glb` |
| M-10-woolly-rhino | P2 | 10 | Hiện vật 3D | Tê giác lông | `assets/exhibits/10/woolly-rhino.glb` |
| FILM-11 | P2 | 11 | Phim tư liệu | Echoes of Time – Hành trình tiến hóa của con người | `assets/videos/11-film.mp4` |
| M-11-hearth | P2 | 11 | Hiện vật 3D | Dấu tích bếp lửa | `assets/exhibits/11/hearth.glb` |

## Đề nghị tài nguyên (P0/P1 còn thiếu: 76)

Mỗi mục: lý do, prompt/từ khoá (lấy từ cột L/M của checklist, không tự chế dữ liệu khoa học), yêu cầu kỹ thuật, tiêu chí nghiệm thu, phương án thay thế.

### VO-00-01 · P1 · phòng 00 · Điểm 01: Chào mừng và định hướng

- File: `stop-01.mp3` → `assets/audio/narration/00/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 00 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Chào mừng và định hướng. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-00-02 · P1 · phòng 00 · Điểm 02: Brachiosaurus

- File: `stop-02.mp3` → `assets/audio/narration/00/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 00 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Brachiosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-00-03 · P1 · phòng 00 · Điểm 03: Dòng thời gian sự sống

- File: `stop-03.mp3` → `assets/audio/narration/00/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 00 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Dòng thời gian sự sống. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-00-04 · P1 · phòng 00 · Điểm 04: Bản đồ 11 phòng

- File: `stop-04.mp3` → `assets/audio/narration/00/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 00 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Bản đồ 11 phòng. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-01-01 · P1 · phòng 01 · Điểm 01: Biển Cambri

- File: `stop-01.mp3` → `assets/audio/narration/01/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 01 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Biển Cambri. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-01-02 · P1 · phòng 01 · Điểm 02: Bọ ba thùy

- File: `stop-02.mp3` → `assets/audio/narration/01/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 01 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Bọ ba thùy. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-01-03 · P1 · phòng 01 · Điểm 03: Anomalocaris

- File: `stop-03.mp3` → `assets/audio/narration/01/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 01 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Anomalocaris. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-01-04 · P1 · phòng 01 · Điểm 04: Đa dạng hóa sinh vật

- File: `stop-04.mp3` → `assets/audio/narration/01/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 01 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Đa dạng hóa sinh vật. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-02-01 · P1 · phòng 02 · Điểm 01: Sự sống lên cạn

- File: `stop-01.mp3` → `assets/audio/narration/02/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 02 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Sự sống lên cạn. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-02-02 · P1 · phòng 02 · Điểm 02: Dunkleosteus

- File: `stop-02.mp3` → `assets/audio/narration/02/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 02 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Dunkleosteus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-02-03 · P1 · phòng 02 · Điểm 03: Tiktaalik

- File: `stop-03.mp3` → `assets/audio/narration/02/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 02 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Tiktaalik. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-02-04 · P1 · phòng 02 · Điểm 04: Acanthostega

- File: `stop-04.mp3` → `assets/audio/narration/02/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 02 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Acanthostega. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-02-2 · P1 · phòng 02 · Mẫu treo tường — Tiktaalik

- File: `tiktaalik-wall-fossil.glb` → `assets/exhibits/02/tiktaalik-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 02 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: tiktaalik fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Tiktaalik. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-03-01 · P1 · phòng 03 · Điểm 01: Rừng Than Đá

- File: `stop-01.mp3` → `assets/audio/narration/03/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 03 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Rừng Than Đá. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-03-02 · P1 · phòng 03 · Điểm 02: Lá hóa thạch

- File: `stop-02.mp3` → `assets/audio/narration/03/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 03 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Lá hóa thạch. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-03-03 · P1 · phòng 03 · Điểm 03: Meganeura

- File: `stop-03.mp3` → `assets/audio/narration/03/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 03 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Meganeura. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-03-04 · P1 · phòng 03 · Điểm 04: Arthropleura

- File: `stop-04.mp3` → `assets/audio/narration/03/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 03 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Arthropleura. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-04-01 · P1 · phòng 04 · Điểm 01: Kỷ Permi

- File: `stop-01.mp3` → `assets/audio/narration/04/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 04 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Kỷ Permi. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-04-02 · P1 · phòng 04 · Điểm 02: Dimetrodon

- File: `stop-02.mp3` → `assets/audio/narration/04/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 04 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Dimetrodon. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-04-03 · P1 · phòng 04 · Điểm 03: Lystrosaurus

- File: `stop-03.mp3` → `assets/audio/narration/04/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 04 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Lystrosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-04-04 · P1 · phòng 04 · Điểm 04: Đại tuyệt chủng

- File: `stop-04.mp3` → `assets/audio/narration/04/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 04 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Đại tuyệt chủng. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-04-1 · P1 · phòng 04 · Mẫu treo tường — Dimetrodon

- File: `dimetrodon-wall-fossil.glb` → `assets/exhibits/04/dimetrodon-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 04 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: dimetrodon fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Dimetrodon. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-05-01 · P1 · phòng 05 · Điểm 01: Kỷ Tam Điệp

- File: `stop-01.mp3` → `assets/audio/narration/05/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 05 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Kỷ Tam Điệp. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-05-02 · P1 · phòng 05 · Điểm 02: Plateosaurus

- File: `stop-02.mp3` → `assets/audio/narration/05/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 05 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Plateosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-05-03 · P1 · phòng 05 · Điểm 03: Coelophysis

- File: `stop-03.mp3` → `assets/audio/narration/05/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 05 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Coelophysis. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-05-04 · P1 · phòng 05 · Điểm 04: Dấu chân

- File: `stop-04.mp3` → `assets/audio/narration/05/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 05 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Dấu chân. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-05-1 · P1 · phòng 05 · Mẫu treo tường — Plateosaurus

- File: `plateosaurus-wall-fossil.glb` → `assets/exhibits/05/plateosaurus-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 05 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: plateosaurus fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Plateosaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### WALL-05-2 · P1 · phòng 05 · Mẫu treo tường — Coelophysis

- File: `coelophysis-wall-fossil.glb` → `assets/exhibits/05/coelophysis-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 05 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: coelophysis fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Coelophysis. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### CASE-06 · P1 · phòng 06 · Mẫu hóa thạch nhỏ — Brachiosaurus

- File: `brachiosaurus-fossil.glb` → `assets/exhibits/06/brachiosaurus-fossil.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 06 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: brachiosaurus fossil fragment museum specimen scan
- Prompt: Create an isolated scientifically plausible reference image of Mẫu hóa thạch nhỏ — Brachiosaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-06-01 · P1 · phòng 06 · Điểm 01: Kỷ Jura

- File: `stop-01.mp3` → `assets/audio/narration/06/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 06 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Kỷ Jura. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-06-02 · P1 · phòng 06 · Điểm 02: Brachiosaurus

- File: `stop-02.mp3` → `assets/audio/narration/06/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 06 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Brachiosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-06-03 · P1 · phòng 06 · Điểm 03: Stegosaurus

- File: `stop-03.mp3` → `assets/audio/narration/06/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 06 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Stegosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-06-04 · P1 · phòng 06 · Điểm 04: Ceratosaurus

- File: `stop-04.mp3` → `assets/audio/narration/06/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 06 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Ceratosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-06-1 · P1 · phòng 06 · Mẫu treo tường — Brachiosaurus

- File: `brachiosaurus-wall-fossil.glb` → `assets/exhibits/06/brachiosaurus-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 06 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: brachiosaurus fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Brachiosaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### WALL-06-2 · P1 · phòng 06 · Mẫu treo tường — Stegosaurus

- File: `stegosaurus-wall-fossil.glb` → `assets/exhibits/06/stegosaurus-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 06 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: stegosaurus fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Stegosaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### M-07-triceratops-skull · P1 · phòng 07 · Hộp sọ Triceratops

- File: `triceratops-skull.glb` → `assets/exhibits/07/triceratops-skull.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 07 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: triceratops skull scientific reconstruction fossil 3D GLB
- Prompt: Create an isolated scientifically plausible reference image of Hộp sọ Triceratops. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-07-01 · P1 · phòng 07 · Điểm 01: Kỷ Phấn Trắng

- File: `stop-01.mp3` → `assets/audio/narration/07/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 07 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Kỷ Phấn Trắng. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-07-02 · P1 · phòng 07 · Điểm 02: T. rex

- File: `stop-02.mp3` → `assets/audio/narration/07/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 07 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: T. rex. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-07-03 · P1 · phòng 07 · Điểm 03: Triceratops

- File: `stop-03.mp3` → `assets/audio/narration/07/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 07 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Triceratops. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-07-04 · P1 · phòng 07 · Điểm 04: Ankylosaurus

- File: `stop-04.mp3` → `assets/audio/narration/07/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 07 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Ankylosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-07-1 · P1 · phòng 07 · Mẫu treo tường — Tyrannosaurus rex

- File: `trex-wall-fossil.glb` → `assets/exhibits/07/trex-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 07 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: trex fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Tyrannosaurus rex. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### WALL-07-2 · P1 · phòng 07 · Mẫu treo tường — Triceratops

- File: `triceratops-wall-fossil.glb` → `assets/exhibits/07/triceratops-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 07 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: triceratops fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Triceratops. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### CASE-08 · P1 · phòng 08 · Mẫu hóa thạch nhỏ — Mosasaurus

- File: `mosasaurus-fossil.glb` → `assets/exhibits/08/mosasaurus-fossil.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: mosasaurus fossil fragment museum specimen scan
- Prompt: Create an isolated scientifically plausible reference image of Mẫu hóa thạch nhỏ — Mosasaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### M-08-ichthyosaur · P1 · phòng 08 · Ichthyosaurus

- File: `ichthyosaurus.glb` → `assets/exhibits/08/ichthyosaurus.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: ichthyosaur scientific reconstruction fossil 3D GLB
- Prompt: Create an isolated scientifically plausible reference image of Ichthyosaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### M-08-megalodon-tooth · P1 · phòng 08 · Răng Otodus megalodon

- File: `megalodon-tooth.glb` → `assets/exhibits/08/megalodon-tooth.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: megalodon tooth scientific reconstruction fossil 3D GLB
- Prompt: Create an isolated scientifically plausible reference image of Răng Otodus megalodon. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### M-08-mosasaurus · P1 · phòng 08 · Mosasaurus

- File: `mosasaurus.glb` → `assets/exhibits/08/mosasaurus.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: mosasaurus scientific reconstruction fossil 3D GLB
- Prompt: Create an isolated scientifically plausible reference image of Mosasaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-08-01 · P1 · phòng 08 · Điểm 01: Biển tiền sử

- File: `stop-01.mp3` → `assets/audio/narration/08/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Biển tiền sử. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-08-02 · P1 · phòng 08 · Điểm 02: Mosasaurus

- File: `stop-02.mp3` → `assets/audio/narration/08/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Mosasaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-08-03 · P1 · phòng 08 · Điểm 03: Ichthyosaurus

- File: `stop-03.mp3` → `assets/audio/narration/08/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Ichthyosaurus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-08-04 · P1 · phòng 08 · Điểm 04: Cúc đá

- File: `stop-04.mp3` → `assets/audio/narration/08/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Cúc đá. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-08-1 · P1 · phòng 08 · Mẫu treo tường — Mosasaurus

- File: `mosasaurus-wall-fossil.glb` → `assets/exhibits/08/mosasaurus-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: mosasaurus fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Mosasaurus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### WALL-08-2 · P1 · phòng 08 · Mẫu treo tường — Cúc đá

- File: `ammonite-wall-fossil.glb` → `assets/exhibits/08/ammonite-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 08 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: ammonite fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Cúc đá. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### IM-05 · P1 · phòng 09 · Ảnh thạch anh biến dạng

- File: `shocked-quartz.webp` → `assets/evidence/09/shocked-quartz.webp` (WebP)
- Lý do: Ảnh khoa học P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: Ảnh thạch anh biến dạng
- Prompt: —
- Yêu cầu kỹ thuật: Đúng định dạng ghi ở cột Định dạng; đặt đúng đường dẫn trong checklist.
- Tiêu chí nghiệm thu: Nạp được trong ứng dụng, không lỗi console, đúng nội dung khoa học đã xác minh.
- Phương án thay thế: Để trống có nhãn; không dựng nội dung giả.

### IM-06 · P1 · phòng 09 · Ảnh hạt cầu va chạm

- File: `impact-spherules.webp` → `assets/evidence/09/impact-spherules.webp` (WebP)
- Lý do: Ảnh khoa học P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: Ảnh hạt cầu va chạm
- Prompt: —
- Yêu cầu kỹ thuật: Đúng định dạng ghi ở cột Định dạng; đặt đúng đường dẫn trong checklist.
- Tiêu chí nghiệm thu: Nạp được trong ứng dụng, không lỗi console, đúng nội dung khoa học đã xác minh.
- Phương án thay thế: Để trống có nhãn; không dựng nội dung giả.

### IM-08 · P1 · phòng 09 · Bản đồ cấu trúc Chicxulub

- File: `chicxulub-map.webp` → `assets/evidence/09/chicxulub-map.webp` (SVG/WebP)
- Lý do: Ảnh khoa học P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: Bản đồ cấu trúc Chicxulub
- Prompt: —
- Yêu cầu kỹ thuật: Đúng định dạng ghi ở cột Định dạng; đặt đúng đường dẫn trong checklist.
- Tiêu chí nghiệm thu: Nạp được trong ứng dụng, không lỗi console, đúng nội dung khoa học đã xác minh.
- Phương án thay thế: Để trống có nhãn; không dựng nội dung giả.

### M-09-chicxulub · P1 · phòng 09 · Mô hình cấu trúc Chicxulub

- File: `chicxulub.glb` → `assets/exhibits/09/chicxulub.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: chicxulub scientific reconstruction fossil 3D GLB
- Prompt: Create an isolated scientifically plausible reference image of Mô hình cấu trúc Chicxulub. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-09-01 · P1 · phòng 09 · Điểm 01: Ranh giới K–Pg

- File: `stop-01.mp3` → `assets/audio/narration/09/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Ranh giới K–Pg. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-09-02 · P1 · phòng 09 · Điểm 02: Mẫu thiên thạch

- File: `stop-02.mp3` → `assets/audio/narration/09/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Mẫu thiên thạch. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-09-03 · P1 · phòng 09 · Điểm 03: Chicxulub

- File: `stop-03.mp3` → `assets/audio/narration/09/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Chicxulub. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-09-04 · P1 · phòng 09 · Điểm 04: Bằng chứng địa tầng

- File: `stop-04.mp3` → `assets/audio/narration/09/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Bằng chứng địa tầng. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-09-1 · P1 · phòng 09 · Mẫu treo tường — Mẫu thiên thạch đại diện

- File: `meteorite-wall-fossil.glb` → `assets/exhibits/09/meteorite-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 09 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: meteorite fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Mẫu thiên thạch đại diện. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### M-10-smilodon · P1 · phòng 10 · Smilodon

- File: `smilodon.glb` → `assets/exhibits/10/smilodon.glb` (GLB)
- Lý do: Hiện vật 3D P1 của phòng 10 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: smilodon scientific reconstruction fossil 3D GLB
- Prompt: Create an isolated scientifically plausible reference image of Smilodon. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-10-01 · P1 · phòng 10 · Điểm 01: Kỷ nguyên thú

- File: `stop-01.mp3` → `assets/audio/narration/10/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 10 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Kỷ nguyên thú. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-10-02 · P1 · phòng 10 · Điểm 02: Ma mút

- File: `stop-02.mp3` → `assets/audio/narration/10/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 10 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Ma mút. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-10-03 · P1 · phòng 10 · Điểm 03: Smilodon

- File: `stop-03.mp3` → `assets/audio/narration/10/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 10 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Smilodon. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-10-04 · P1 · phòng 10 · Điểm 04: Ngà hóa thạch

- File: `stop-04.mp3` → `assets/audio/narration/10/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 10 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Ngà hóa thạch. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-10-1 · P1 · phòng 10 · Mẫu treo tường — Voi ma mút lông dài

- File: `mammoth-wall-fossil.glb` → `assets/exhibits/10/mammoth-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 10 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: mammoth fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Voi ma mút lông dài. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### WALL-10-2 · P1 · phòng 10 · Mẫu treo tường — Smilodon

- File: `smilodon-wall-fossil.glb` → `assets/exhibits/10/smilodon-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 10 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: smilodon fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Smilodon. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### VO-11-01 · P1 · phòng 11 · Điểm 01: Tiến hóa phân nhánh

- File: `stop-01.mp3` → `assets/audio/narration/11/stop-01.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 11 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Tiến hóa phân nhánh. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-11-02 · P1 · phòng 11 · Điểm 02: Hộp sọ hominin

- File: `stop-02.mp3` → `assets/audio/narration/11/stop-02.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 11 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Hộp sọ hominin. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-11-03 · P1 · phòng 11 · Điểm 03: Homo erectus

- File: `stop-03.mp3` → `assets/audio/narration/11/stop-03.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 11 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Homo erectus. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### VO-11-04 · P1 · phòng 11 · Điểm 04: Công cụ đá

- File: `stop-04.mp3` → `assets/audio/narration/11/stop-04.mp3` (MP3 + VTT)
- Lý do: Thuyết minh P1 của phòng 11 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: —
- Prompt: Vietnamese museum narration, clear and warm, suitable for lower secondary students, steady pace, accurate scientific pronunciation. Topic: Công cụ đá. Read only the approved Vietnamese script; no music or sound effects.
- Yêu cầu kỹ thuật: MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.
- Tiêu chí nghiệm thu: Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.
- Phương án thay thế: Giữ đọc bằng giọng máy (Web Speech) hiện có.

### WALL-11-1 · P1 · phòng 11 · Mẫu treo tường — Homo erectus

- File: `homo-erectus-wall-fossil.glb` → `assets/exhibits/11/homo-erectus-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 11 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: homo-erectus fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Homo erectus. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### WALL-11-2 · P1 · phòng 11 · Mẫu treo tường — Homo sapiens

- File: `homo-sapiens-wall-fossil.glb` → `assets/exhibits/11/homo-sapiens-wall-fossil.glb` (GLB / ảnh dự phòng)
- Lý do: Hiện vật 3D P1 của phòng 11 chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: homo-sapiens fossil specimen slab museum wall display
- Prompt: Create an isolated scientifically plausible reference image of Mẫu treo tường — Homo sapiens. Museum-quality, neutral lighting, clean background, accurate anatomy or fossil morphology, no text, no watermark. Use verified references; label reconstruction separately from authentic specimens. For 3D reconstruction, preserve silhouette and proportions.
- Yêu cầu kỹ thuật: GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.
- Tiêu chí nghiệm thu: Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.
- Phương án thay thế: Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.

### IM-07 · P1 · phòng Chung · Bản đồ cổ địa lý chọn lọc

- File: `` → `assets/evidence/paleomaps/` (SVG/WebP)
- Lý do: Ảnh khoa học P1 của phòng Chung chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: Bản đồ cổ địa lý chọn lọc
- Prompt: —
- Yêu cầu kỹ thuật: Đúng định dạng ghi ở cột Định dạng; đặt đúng đường dẫn trong checklist.
- Tiêu chí nghiệm thu: Nạp được trong ứng dụng, không lỗi console, đúng nội dung khoa học đã xác minh.
- Phương án thay thế: Để trống có nhãn; không dựng nội dung giả.

### IM-04 · P1 · phòng My Museum · Nền chứng chỉ A4 ngang

- File: `certificate-background.png` → `assets/ui/certificate-background.png` (SVG/PNG)
- Lý do: Chứng nhận P1 của phòng My Museum chưa có file; vị trí trưng bày hiện để trống có nhãn.
- Từ khoá tìm: Nền chứng chỉ A4 ngang
- Prompt: —
- Yêu cầu kỹ thuật: Đúng định dạng ghi ở cột Định dạng; đặt đúng đường dẫn trong checklist.
- Tiêu chí nghiệm thu: Nạp được trong ứng dụng, không lỗi console, đúng nội dung khoa học đã xác minh.
- Phương án thay thế: Để trống có nhãn; không dựng nội dung giả.

