# Kịch bản thuyết minh — bản nháp chờ duyệt (Directive V2.0 §38)

Trạng thái chung: **CHỜ NGHIA DUYỆT — chưa sản xuất MP3.** Chưa có tệp narration nào trong `assets/` (kiểm tra 03/12/2026).

Nguyên tắc soạn:
- Chỉ dùng câu đã có trong dữ liệu dự án (`src/data/rooms.js` trích V5, `src/data/species.js`, `EXTRA_SPECIES` trong `src/data/exhibits.js`). Không thêm số liệu hay trích dẫn mới.
- Nguồn ghi đúng URL đang có trong dữ liệu. Mục có nguồn trống hoặc đánh dấu chờ duyệt khoa học được ghi rõ.
- Tên MP3 là đề xuất theo quy ước `assets/audio/narration/narr-NN-<điểm>.mp3`; chưa có trong manifest.
- Phụ đề dùng nguyên văn lời thuyết minh (một dòng ≤ 2 câu khi hiển thị).
- Trùng lặp: lời thuyết minh hiện lặp lại nguyên văn câu `fact` của hồ sơ phòng và PaleoDex. Đề xuất khi duyệt: narration chỉ giữ câu mở và câu nối giữa các hiện vật, phần chi tiết để PaleoDex.

## Sảnh 00 — Sảnh Dòng thời gian

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 00-a | Brachiosaurus (bộ xương) | Nhận biết bộ xương trung tâm là bản phục dựng kỹ thuật số, tỉ lệ trưng bày | Brachiosaurus là khủng long ăn thực vật cổ dài, chi trước dài hơn chi sau. Bộ xương trưng bày là bản phục dựng kỹ thuật số. | https://stratigraphy.org/chart/ | narr-00-brachiosaurus.mp3 | Chờ duyệt |

## Phòng 01 — Sự bùng nổ của sự sống

Cambri, khoảng 539–485 triệu năm trước. Nguồn phòng: https://ucmp.berkeley.edu/cambrian/cambrian.php

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 01-a | Mở đầu phòng | Định vị thời kỳ: Cambri, khoảng 539–485 triệu năm trước | Sự bùng nổ của sự sống. Động vật chân khớp biển có bộ xương ngoài phân đốt. Động vật biển Cambri có phần phụ bắt mồi đặc trưng. Sinh vật biển nhỏ có gai và các phần phụ dạng chân. Sinh vật Cambri nổi bật với năm mắt và vòi phía trước. | https://ucmp.berkeley.edu/cambrian/cambrian.php | narr-01-intro.mp3 | Chờ duyệt |
| 01-b | Bọ ba thùy | Quan sát đặc điểm và bằng chứng của Bọ ba thùy | Động vật chân khớp biển có bộ xương ngoài phân đốt. | https://ucmp.berkeley.edu/cambrian/cambrian.php | narr-01-trilobite.mp3 | Chờ duyệt |
| 01-c | Anomalocaris | Quan sát đặc điểm và bằng chứng của Anomalocaris | Động vật biển Cambri có phần phụ bắt mồi đặc trưng. | https://ucmp.berkeley.edu/cambrian/cambrian.php | narr-01-anomalocaris.mp3 | Chờ duyệt |
| 01-d | Hallucigenia | Quan sát đặc điểm và bằng chứng của Hallucigenia | Sinh vật biển nhỏ có gai và các phần phụ dạng chân. | https://ucmp.berkeley.edu/cambrian/cambrian.php | narr-01-hallucigenia.mp3 | Chờ duyệt |
| 01-e | Opabinia | Quan sát đặc điểm và bằng chứng của Opabinia | Sinh vật Cambri nổi bật với năm mắt và vòi phía trước. | https://ucmp.berkeley.edu/cambrian/cambrian.php | narr-01-opabinia.mp3 | Chờ duyệt |

## Phòng 02 — Sự sống chinh phục đất liền

Ordovic–Silur–Devon, khoảng 485–359 triệu năm trước. Nguồn phòng: https://ucmp.berkeley.edu/devonian/devonian.php

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 02-a | Mở đầu phòng | Định vị thời kỳ: Ordovic–Silur–Devon, khoảng 485–359 triệu năm trước | Sự sống chinh phục đất liền. Cá Devon muộn có vây mang các xương tương đồng với chi động vật bốn chi. Cá có giáp đầu và các tấm xương hàm sắc, sống vào Devon. Động vật bốn chi sơ khai có các ngón nhưng vẫn thích nghi nhiều với nước. Thực vật trên cạn phát triển và làm thay đổi môi trường sống. | https://ucmp.berkeley.edu/devonian/devonian.php | narr-02-intro.mp3 | Chờ duyệt |
| 02-b | Tiktaalik | Quan sát đặc điểm và bằng chứng của Tiktaalik | Cá Devon muộn có vây mang các xương tương đồng với chi động vật bốn chi. | https://ucmp.berkeley.edu/devonian/devonian.php | narr-02-tiktaalik.mp3 | Chờ duyệt |
| 02-c | Dunkleosteus | Quan sát đặc điểm và bằng chứng của Dunkleosteus | Cá có giáp đầu và các tấm xương hàm sắc, sống vào Devon. | https://ucmp.berkeley.edu/devonian/devonian.php | narr-02-dunkleosteus.mp3 | Chờ duyệt |
| 02-d | Acanthostega | Quan sát đặc điểm và bằng chứng của Acanthostega | Động vật bốn chi sơ khai có các ngón nhưng vẫn thích nghi nhiều với nước. | https://ucmp.berkeley.edu/devonian/devonian.php | narr-02-acanthostega.mp3 | Chờ duyệt |
| 02-e | Thực vật trên cạn sơ khai | Quan sát đặc điểm và bằng chứng của Thực vật trên cạn sơ khai | Thực vật trên cạn phát triển và làm thay đổi môi trường sống. | https://ucmp.berkeley.edu/devonian/devonian.php | narr-02-land-plants.mp3 | Chờ duyệt |

## Phòng 03 — Rừng Than Đá khổng lồ

Than Đá, khoảng 359–299 triệu năm trước. Nguồn phòng: https://ucmp.berkeley.edu/carboniferous/carboniferous.php

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 03-a | Mở đầu phòng | Định vị thời kỳ: Than Đá, khoảng 359–299 triệu năm trước | Rừng Than Đá khổng lồ. Hóa thạch lá giúp nhận biết thực vật cổ và môi trường lắng đọng. Côn trùng bay cổ thuộc nhóm griffinfly; không phải chuồn chuồn hiện đại. Động vật nhiều chân lớn sống trong đại Cổ Sinh. Thực vật dạng cây thuộc nhóm thạch tùng cổ, phổ biến trong rừng Than Đá. | https://ucmp.berkeley.edu/carboniferous/carboniferous.php | narr-03-intro.mp3 | Chờ duyệt |
| 03-b | Lá hóa thạch | Quan sát đặc điểm và bằng chứng của Lá hóa thạch | Hóa thạch lá giúp nhận biết thực vật cổ và môi trường lắng đọng. | https://ucmp.berkeley.edu/carboniferous/carboniferous.php | narr-03-fern-fossil.mp3 | Chờ duyệt |
| 03-c | Meganeura | Quan sát đặc điểm và bằng chứng của Meganeura | Côn trùng bay cổ thuộc nhóm griffinfly; không phải chuồn chuồn hiện đại. | https://ucmp.berkeley.edu/carboniferous/carboniferous.php | narr-03-meganeura.mp3 | Chờ duyệt |
| 03-d | Arthropleura | Quan sát đặc điểm và bằng chứng của Arthropleura | Động vật nhiều chân lớn sống trong đại Cổ Sinh. | https://ucmp.berkeley.edu/carboniferous/carboniferous.php | narr-03-arthropleura.mp3 | Chờ duyệt |
| 03-e | Lepidodendron | Quan sát đặc điểm và bằng chứng của Lepidodendron | Thực vật dạng cây thuộc nhóm thạch tùng cổ, phổ biến trong rừng Than Đá. | https://ucmp.berkeley.edu/carboniferous/carboniferous.php | narr-03-lepidodendron.mp3 | Chờ duyệt |
| 03-f | Mẫu than đá | Quan sát đặc điểm và bằng chứng của Mẫu than đá | Than đá hình thành từ xác thực vật đầm lầy bị chôn vùi, nén chặt và biến đổi trong hàng triệu năm; phần lớn than kỷ Than Đá có nguồn gốc như vậy. | (trống — cần nguồn trước khi sản xuất) | narr-03-coal-specimen.mp3 | Chờ duyệt khoa học + duyệt lời |
| 03-g | Vỏ thân Lepidodendron | Quan sát đặc điểm và bằng chứng của Vỏ thân Lepidodendron | Vỏ thân cây vảy Lepidodendron có các sẹo lá hình thoi xếp xoắn. Đây là mô hình minh họa mẫu hóa thạch, không phải mẫu thật. | (trống — cần nguồn trước khi sản xuất) | narr-03-lepidodendron-fossil.mp3 | Chờ duyệt khoa học + duyệt lời |

## Phòng 04 — Kỷ Permi – Cuộc đại tuyệt chủng

Permi, khoảng 299–252 triệu năm trước. Nguồn phòng: https://ucmp.berkeley.edu/permian/permian.php

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 04-a | Mở đầu phòng | Định vị thời kỳ: Permi, khoảng 299–252 triệu năm trước | Kỷ Permi – Cuộc đại tuyệt chủng. Động vật một cung bên cổ có vây lưng lớn, không phải khủng long. Động vật dạng thú ăn thực vật tồn tại qua ranh giới Permi–Tam Điệp. Ranh giới ghi lại cuộc đại tuyệt chủng cuối Permi. | https://ucmp.berkeley.edu/permian/permian.php | narr-04-intro.mp3 | Chờ duyệt |
| 04-b | Dimetrodon | Quan sát đặc điểm và bằng chứng của Dimetrodon | Động vật một cung bên cổ có vây lưng lớn, không phải khủng long. | https://ucmp.berkeley.edu/permian/permian.php | narr-04-dimetrodon.mp3 | Chờ duyệt |
| 04-c | Lystrosaurus | Quan sát đặc điểm và bằng chứng của Lystrosaurus | Động vật dạng thú ăn thực vật tồn tại qua ranh giới Permi–Tam Điệp. | https://ucmp.berkeley.edu/permian/permian.php | narr-04-lystrosaurus.mp3 | Chờ duyệt |
| 04-d | Địa tầng cuối Permi | Quan sát đặc điểm và bằng chứng của Địa tầng cuối Permi | Ranh giới ghi lại cuộc đại tuyệt chủng cuối Permi. | https://ucmp.berkeley.edu/permian/permian.php | narr-04-permi-boundary.mp3 | Chờ duyệt |
| 04-e | Edaphosaurus | Quan sát đặc điểm và bằng chứng của Edaphosaurus | Synapsid ăn thực vật có cánh buồm trên lưng, sống cuối kỷ Than Đá đến đầu kỷ Permi. Không phải khủng long; khác Dimetrodon về răng và chế độ ăn. | (trống — cần nguồn trước khi sản xuất) | narr-04-edaphosaurus.mp3 | Chờ duyệt khoa học + duyệt lời |
| 04-f | Inostrancevia | Quan sát đặc điểm và bằng chứng của Inostrancevia | Gorgonopsid săn mồi lớn cuối kỷ Permi. Thuộc nhóm synapsid, không phải khủng long; biến mất trong đại tuyệt chủng cuối Permi. | (trống — cần nguồn trước khi sản xuất) | narr-04-inostrancevia.mp3 | Chờ duyệt khoa học + duyệt lời |
| 04-g | Lá Glossopteris | Quan sát đặc điểm và bằng chứng của Lá Glossopteris | Glossopteris là thực vật có hạt phổ biến ở kỷ Permi. Hóa thạch lá của nó có mặt trên nhiều lục địa từng thuộc Gondwana, một bằng chứng cổ điển cho trôi dạt lục địa. Đây là mô hình, không phải mẫu thật. | (trống — cần nguồn trước khi sản xuất) | narr-04-glossopteris-fossil.mp3 | Chờ duyệt khoa học + duyệt lời |

## Phòng 05 — Bình minh của khủng long

Tam Điệp, khoảng 252–201 triệu năm trước. Nguồn phòng: https://ucmp.berkeley.edu/triassic/triassic.php

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 05-a | Mở đầu phòng | Định vị thời kỳ: Tam Điệp, khoảng 252–201 triệu năm trước | Bình minh của khủng long. Khủng long theropod nhỏ, sống cuối Tam Điệp. Khủng long sauropodomorph cổ ăn thực vật. Dấu chân hóa thạch cung cấp bằng chứng về sự di chuyển. | https://ucmp.berkeley.edu/triassic/triassic.php | narr-05-intro.mp3 | Chờ duyệt |
| 05-b | Coelophysis | Quan sát đặc điểm và bằng chứng của Coelophysis | Khủng long theropod nhỏ, sống cuối Tam Điệp. | https://ucmp.berkeley.edu/triassic/triassic.php | narr-05-coelophysis.mp3 | Chờ duyệt |
| 05-c | Plateosaurus | Quan sát đặc điểm và bằng chứng của Plateosaurus | Khủng long sauropodomorph cổ ăn thực vật. | https://ucmp.berkeley.edu/triassic/triassic.php | narr-05-plateosaurus.mp3 | Chờ duyệt |
| 05-d | Dấu chân khủng long cổ | Quan sát đặc điểm và bằng chứng của Dấu chân khủng long cổ | Dấu chân hóa thạch cung cấp bằng chứng về sự di chuyển. | https://ucmp.berkeley.edu/triassic/triassic.php | narr-05-early-dino-track.mp3 | Chờ duyệt |

## Phòng 06 — Kỷ Jura – Thời đại khổng lồ

Jura, khoảng 201–145 triệu năm trước. Nguồn phòng: https://www.nhm.ac.uk/discover/dino-directory.html

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 06-a | Mở đầu phòng | Định vị thời kỳ: Jura, khoảng 201–145 triệu năm trước | Kỷ Jura – Thời đại khổng lồ. Khủng long ăn thực vật cổ dài, chi trước dài hơn chi sau. Khủng long ăn thực vật có các tấm xương trên lưng và gai đuôi. Khủng long theropod ăn thịt, có sừng trên mũi. Chim cổ có lông vũ, răng và đuôi xương dài. Thằn lằn bay đuôi dài thuộc Jura; không phải khủng long. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-06-intro.mp3 | Chờ duyệt |
| 06-b | Brachiosaurus | Quan sát đặc điểm và bằng chứng của Brachiosaurus | Khủng long ăn thực vật cổ dài, chi trước dài hơn chi sau. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-06-brachiosaurus.mp3 | Chờ duyệt |
| 06-c | Stegosaurus | Quan sát đặc điểm và bằng chứng của Stegosaurus | Khủng long ăn thực vật có các tấm xương trên lưng và gai đuôi. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-06-stegosaurus.mp3 | Chờ duyệt |
| 06-d | Ceratosaurus | Quan sát đặc điểm và bằng chứng của Ceratosaurus | Khủng long theropod ăn thịt, có sừng trên mũi. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-06-ceratosaurus.mp3 | Chờ duyệt |
| 06-e | Archaeopteryx | Quan sát đặc điểm và bằng chứng của Archaeopteryx | Chim cổ có lông vũ, răng và đuôi xương dài. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-06-archaeopteryx.mp3 | Chờ duyệt |
| 06-f | Rhamphorhynchus | Quan sát đặc điểm và bằng chứng của Rhamphorhynchus | Thằn lằn bay đuôi dài thuộc Jura; không phải khủng long. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-06-rhamphorhynchus.mp3 | Chờ duyệt |
| 06-g | Phiến đá Archaeopteryx | Quan sát đặc điểm và bằng chứng của Phiến đá Archaeopteryx | Mô hình phiến đá vôi kiểu Solnhofen (Đức, Jura muộn) với dấu lông vũ. Archaeopteryx là dạng chuyển tiếp mang cả đặc điểm bò sát và chim. Đây là mô hình, không phải mẫu thật. | (trống — cần nguồn trước khi sản xuất) | narr-06-archaeopteryx-fossil.mp3 | Chờ duyệt khoa học + duyệt lời |

## Phòng 07 — Kỷ Phấn Trắng – Đỉnh cao đa dạng

Phấn Trắng, khoảng 145–66 triệu năm trước. Nguồn phòng: https://www.nhm.ac.uk/discover/dino-directory.html

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 07-a | Mở đầu phòng | Định vị thời kỳ: Phấn Trắng, khoảng 145–66 triệu năm trước | Kỷ Phấn Trắng – Đỉnh cao đa dạng. Khủng long theropod ăn thịt, hộp sọ lớn và răng khỏe; sống cuối Phấn Trắng. Khủng long ăn thực vật có ba sừng và diềm xương lớn. Khủng long ăn thực vật có giáp xương và chùy đuôi. Răng hóa thạch giúp suy luận chế độ ăn, không ghi lại chính xác mọi hành vi. Thằn lằn bay Phấn Trắng, không phải khủng long. Thằn lằn bay lớn thuộc Phấn Trắng muộn. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-07-intro.mp3 | Chờ duyệt |
| 07-b | Tyrannosaurus rex | Quan sát đặc điểm và bằng chứng của Tyrannosaurus rex | Khủng long theropod ăn thịt, hộp sọ lớn và răng khỏe; sống cuối Phấn Trắng. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-07-trex.mp3 | Chờ duyệt |
| 07-c | Triceratops | Quan sát đặc điểm và bằng chứng của Triceratops | Khủng long ăn thực vật có ba sừng và diềm xương lớn. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-07-triceratops.mp3 | Chờ duyệt |
| 07-d | Ankylosaurus | Quan sát đặc điểm và bằng chứng của Ankylosaurus | Khủng long ăn thực vật có giáp xương và chùy đuôi. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-07-ankylosaurus.mp3 | Chờ duyệt |
| 07-e | Răng T. rex | Quan sát đặc điểm và bằng chứng của Răng T. rex | Răng hóa thạch giúp suy luận chế độ ăn, không ghi lại chính xác mọi hành vi. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-07-trex-tooth.mp3 | Chờ duyệt |
| 07-f | Pteranodon | Quan sát đặc điểm và bằng chứng của Pteranodon | Thằn lằn bay Phấn Trắng, không phải khủng long. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-07-pteranodon.mp3 | Chờ duyệt |
| 07-g | Quetzalcoatlus | Quan sát đặc điểm và bằng chứng của Quetzalcoatlus | Thằn lằn bay lớn thuộc Phấn Trắng muộn. | https://www.nhm.ac.uk/discover/dino-directory.html | narr-07-quetzalcoatlus.mp3 | Chờ duyệt |

## Phòng 08 — Những bá chủ đại dương

Chuyên đề xuyên thời kỳ, Trung Sinh và Tân Sinh tách riêng. Nguồn phòng: https://www.nhm.ac.uk/discover.html

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 08-a | Mở đầu phòng | Định vị thời kỳ: Chuyên đề xuyên thời kỳ, Trung Sinh và Tân Sinh tách riêng | Những bá chủ đại dương. Động vật thân mềm chân đầu có vỏ hóa thạch, biến mất cuối Phấn Trắng. Bò sát biển Phấn Trắng, không phải khủng long. Bò sát biển dạng cá sống trong Jura sớm. Bò sát biển cổ có bốn chi dạng mái chèo. Cá mập Tân Sinh; cần trưng bày riêng niên đại với bò sát biển Trung Sinh. | https://www.nhm.ac.uk/discover.html | narr-08-intro.mp3 | Chờ duyệt |
| 08-b | Cúc đá | Quan sát đặc điểm và bằng chứng của Cúc đá | Động vật thân mềm chân đầu có vỏ hóa thạch, biến mất cuối Phấn Trắng. | https://www.nhm.ac.uk/discover.html | narr-08-ammonite.mp3 | Chờ duyệt |
| 08-c | Mosasaurus | Quan sát đặc điểm và bằng chứng của Mosasaurus | Bò sát biển Phấn Trắng, không phải khủng long. | https://www.nhm.ac.uk/discover.html | narr-08-mosasaurus.mp3 | Chờ duyệt |
| 08-d | Ichthyosaurus | Quan sát đặc điểm và bằng chứng của Ichthyosaurus | Bò sát biển dạng cá sống trong Jura sớm. | https://www.nhm.ac.uk/discover.html | narr-08-ichthyosaurus.mp3 | Chờ duyệt |
| 08-e | Plesiosaurus | Quan sát đặc điểm và bằng chứng của Plesiosaurus | Bò sát biển cổ có bốn chi dạng mái chèo. | https://www.nhm.ac.uk/discover.html | narr-08-plesiosaurus.mp3 | Chờ duyệt |
| 08-f | Otodus megalodon | Quan sát đặc điểm và bằng chứng của Otodus megalodon | Cá mập Tân Sinh; cần trưng bày riêng niên đại với bò sát biển Trung Sinh. | https://www.nhm.ac.uk/discover.html | narr-08-megalodon.mp3 | Chờ duyệt |

## Phòng 09 — Đại tuyệt chủng – Dấu mốc 66 triệu năm

Ranh giới K–Pg, khoảng 66 triệu năm trước. Nguồn phòng: https://www.amnh.org/explore/videos/shelf-life/six-extinctions

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 09-a | Mở đầu phòng | Định vị thời kỳ: Ranh giới K–Pg, khoảng 66 triệu năm trước | Đại tuyệt chủng – Dấu mốc 66 triệu năm. Mẫu đại diện, không được coi là mảnh thiên thể Chicxulub đã xác nhận. Lớp ranh giới giàu iridium là một bằng chứng về va chạm khoảng 66 triệu năm trước. Hố va chạm ở Yucatán có đường kính khoảng 180 km. Trứng cung cấp bằng chứng sinh sản, không mặc định có niên đại đúng ngày va chạm. | https://www.amnh.org/explore/videos/shelf-life/six-extinctions | narr-09-intro.mp3 | Chờ duyệt |
| 09-b | Mẫu thiên thạch đại diện | Quan sát đặc điểm và bằng chứng của Mẫu thiên thạch đại diện | Mẫu đại diện, không được coi là mảnh thiên thể Chicxulub đã xác nhận. | https://www.amnh.org/explore/videos/shelf-life/six-extinctions | narr-09-meteorite.mp3 | Chờ duyệt |
| 09-c | Địa tầng K–Pg | Quan sát đặc điểm và bằng chứng của Địa tầng K–Pg | Lớp ranh giới giàu iridium là một bằng chứng về va chạm khoảng 66 triệu năm trước. | https://www.amnh.org/explore/videos/shelf-life/six-extinctions | narr-09-kpg-layer.mp3 | Chờ duyệt |
| 09-d | Cấu trúc Chicxulub | Quan sát đặc điểm và bằng chứng của Cấu trúc Chicxulub | Hố va chạm ở Yucatán có đường kính khoảng 180 km. | https://www.amnh.org/explore/videos/shelf-life/six-extinctions | narr-09-chicxulub.mp3 | Chờ duyệt |
| 09-e | Trứng khủng long hóa thạch | Quan sát đặc điểm và bằng chứng của Trứng khủng long hóa thạch | Trứng cung cấp bằng chứng sinh sản, không mặc định có niên đại đúng ngày va chạm. | https://www.amnh.org/explore/videos/shelf-life/six-extinctions | narr-09-dino-eggs.mp3 | Chờ duyệt |

## Phòng 10 — Kỷ nguyên động vật có vú

Đại Tân Sinh, trọng tâm Pleistocen 2,58 triệu–11.700 năm trước. Nguồn phòng: https://www.amnh.org/exhibitions/dinosaurs-ancient-fossils/extinction/dinosaurs-survive

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 10-a | Mở đầu phòng | Định vị thời kỳ: Đại Tân Sinh, trọng tâm Pleistocen 2,58 triệu–11.700 năm trước | Kỷ nguyên động vật có vú. Động vật có vú thích nghi khí hậu lạnh bằng lông dày và lớp mỡ. Ngà là răng cửa biến đổi, có thể cung cấp dữ liệu về quá trình sinh trưởng. Mèo răng kiếm có răng nanh dài, sống ở châu Mỹ. Thú lớn có lông thích nghi với môi trường lạnh ở Á–Âu. | https://www.amnh.org/exhibitions/dinosaurs-ancient-fossils/extinction/dinosaurs-survive | narr-10-intro.mp3 | Chờ duyệt |
| 10-b | Voi ma mút lông dài | Quan sát đặc điểm và bằng chứng của Voi ma mút lông dài | Động vật có vú thích nghi khí hậu lạnh bằng lông dày và lớp mỡ. | https://www.amnh.org/exhibitions/dinosaurs-ancient-fossils/extinction/dinosaurs-survive | narr-10-mammoth.mp3 | Chờ duyệt |
| 10-c | Ngà voi ma mút | Quan sát đặc điểm và bằng chứng của Ngà voi ma mút | Ngà là răng cửa biến đổi, có thể cung cấp dữ liệu về quá trình sinh trưởng. | https://www.amnh.org/exhibitions/dinosaurs-ancient-fossils/extinction/dinosaurs-survive | narr-10-mammoth-tusk.mp3 | Chờ duyệt |
| 10-d | Smilodon | Quan sát đặc điểm và bằng chứng của Smilodon | Mèo răng kiếm có răng nanh dài, sống ở châu Mỹ. | https://www.amnh.org/exhibitions/dinosaurs-ancient-fossils/extinction/dinosaurs-survive | narr-10-smilodon.mp3 | Chờ duyệt |
| 10-e | Tê giác lông | Quan sát đặc điểm và bằng chứng của Tê giác lông | Thú lớn có lông thích nghi với môi trường lạnh ở Á–Âu. | https://www.amnh.org/exhibitions/dinosaurs-ancient-fossils/extinction/dinosaurs-survive | narr-10-woolly-rhino.mp3 | Chờ duyệt |

## Phòng 11 — Hành trình tiến hóa của con người

Tiền sử nhân loại, tiến hóa phân nhánh. Nguồn phòng: https://humanorigins.si.edu/

| Điểm | Hiện vật | Mục tiêu học tập | Nội dung (nháp) | Nguồn | MP3 đề xuất | Trạng thái |
|---|---|---|---|---|---|---|
| 11-a | Mở đầu phòng | Định vị thời kỳ: Tiền sử nhân loại, tiến hóa phân nhánh | Hành trình tiến hóa của con người. Hóa thạch hộp sọ giúp nghiên cứu tiến hóa phân nhánh của người. Công cụ đá là bằng chứng khảo cổ về hoạt động của người tiền sử. Một loài người cổ có lịch sử tồn tại lâu dài, không phải bậc thang tiến hóa bắt buộc. Loài người hiện đại; tiến hóa người có dạng phân nhánh. | https://humanorigins.si.edu/ | narr-11-intro.mp3 | Chờ duyệt |
| 11-b | Hộp sọ hominin | Quan sát đặc điểm và bằng chứng của Hộp sọ hominin | Hóa thạch hộp sọ giúp nghiên cứu tiến hóa phân nhánh của người. | https://humanorigins.si.edu/ | narr-11-hominin-skull.mp3 | Chờ duyệt |
| 11-c | Công cụ đá | Quan sát đặc điểm và bằng chứng của Công cụ đá | Công cụ đá là bằng chứng khảo cổ về hoạt động của người tiền sử. | https://humanorigins.si.edu/ | narr-11-stone-tool.mp3 | Chờ duyệt |
| 11-d | Homo erectus | Quan sát đặc điểm và bằng chứng của Homo erectus | Một loài người cổ có lịch sử tồn tại lâu dài, không phải bậc thang tiến hóa bắt buộc. | https://humanorigins.si.edu/ | narr-11-homo-erectus.mp3 | Chờ duyệt |
| 11-e | Homo sapiens | Quan sát đặc điểm và bằng chứng của Homo sapiens | Loài người hiện đại; tiến hóa người có dạng phân nhánh. | https://humanorigins.si.edu/ | narr-11-homo-sapiens.mp3 | Chờ duyệt |

## Phim "Echoes of Time" (11 phim)

Không có tệp phim nào trong kho (`assets/` không có .mp4/.webm cho 11 phòng). Trình phát giữ nguyên và hiện trạng thái "Chưa có phim"; không phát video giả, không tự lấy media bên ngoài.
