#!/usr/bin/env python3
"""Tạo docs/HPEduVerse_Resource_Collection_Phase2.xlsx (Phase 1 · nhiệm vụ 09–10, 02/12/2026).

Đối chiếu config/assets-manifest.json với file thật trong assets/ (tồn tại, dung lượng) và số liệu GLB đo bằng
gltf-transform (tools: scratch, kết quả dán vào GLB_STATS bên dưới). Không đọc nhị phân; không tự chế dữ liệu khoa học.
Chạy lại:  python3 tools/build-resource-workbook.py
"""
import json, os, datetime
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'HPEduVerse_Resource_Collection_Phase2.xlsx')
MANIFEST = json.load(open(os.path.join(ROOT, 'config', 'assets-manifest.json'), encoding='utf-8'))

# Đo 02/12/2026 bằng @gltf-transform/core (tam giác, số texture, texture lớn nhất). Không có GLB nào bị sửa.
GLB_STATS = {
    'assets/architecture/arch.glb': (4.71, 1842140, '1024'), 'assets/architecture/case.glb': (0.46, 724, '1024'),
    'assets/architecture/coffer.glb': (1.53, 331267, '1024'), 'assets/architecture/column-base.glb': (7.91, 61176, '4096'),
    'assets/architecture/column-capital.glb': (20.37, 515435, '4096'), 'assets/architecture/column-full.glb': (27.17, 712419, '4096'),
    'assets/architecture/column-shaft.glb': (11.13, 144028, '4096'), 'assets/architecture/column.glb': (5.77, 2596044, '-'),
    'assets/architecture/cornice.glb': (0.12, 45925, '-'), 'assets/architecture/film-camera.glb': (10.17, 443084, '1024 ×76'),
    'assets/architecture/floor-uplight.glb': (0.42, 1260, '1024'), 'assets/architecture/main-door.glb': (0.57, 6408, '1024'),
    'assets/architecture/paleo-fieldbook.glb': (2.66, 5432, '1024 ×16'), 'assets/architecture/research-desk.glb': (1.58, 56514, '1024 ×14'),
    'assets/architecture/track-spot.glb': (0.05, 276, '1024'), 'assets/architecture/wall-sconce.glb': (0.51, 59986, '1024'),
    'assets/exhibits/01/anomalocaris.glb': (2.99, 480992, '1024'), 'assets/exhibits/01/trilobite.glb': (1.67, 284878, '1024'),
    'assets/exhibits/02/tiktaalik.glb': (0.43, 60444, '1024'), 'assets/exhibits/03/fern-fossil.glb': (2.13, 817922, '1024'),
    'assets/exhibits/05/coelophysis.glb': (10.54, 4765078, '1024'), 'assets/exhibits/05/plateosaurus-skeleton.glb': (2.94, 249357, '1024'),
    'assets/exhibits/05/plateosaurus.glb': (0.48, 52350, '1024'), 'assets/exhibits/06/archaeopteryx.glb': (1.16, 24118, '1024'),
    'assets/exhibits/06/brachiosaurus.glb': (0.76, 18356, '1024'), 'assets/exhibits/06/ceratosaurus.glb': (0.77, 17466, '1024'),
    'assets/exhibits/06/stegosaurus.glb': (0.61, 13778, '1024'), 'assets/exhibits/07/ankylosaurus.glb': (0.64, 58600, '1024'),
    'assets/exhibits/07/trex-skeleton.glb': (1.82, 96616, '1024'), 'assets/exhibits/07/trex.glb': (0.88, 45126, '1024'),
    'assets/exhibits/07/triceratops.glb': (0.49, 40224, '1024'), 'assets/exhibits/08/ammonite.glb': (2.05, 299982, '1024'),
    'assets/exhibits/09/meteorite.glb': (0.82, 200000, '1024'), 'assets/exhibits/10/mammoth.glb': (1.46, 8685, '1024'),
    'assets/exhibits/11/hominin-skull.glb': (11.15, 1601259, '-'), 'assets/exhibits/11/stone-tool.glb': (0.49, 83142, '1024'),
    'assets/rewards/trex-skeleton-grouped.glb': (1.48, 250240, '1024'), 'assets/skeletons/brachiosaurus-skeleton.glb': (11.02, 4737402, '1024'),
}
DERIVED = {'assets/architecture/arch.glb', 'assets/architecture/column.glb', 'assets/architecture/wall-sconce.glb',
           'assets/skeletons/brachiosaurus-skeleton.glb', 'assets/architecture/column-base.glb', 'assets/architecture/column-shaft.glb',
           'assets/architecture/column-capital.glb'}
BUDGET_EXHIBIT = 120_000  # ngưỡng "cần tối ưu" cho một hiện vật trên UHD 620 (bản gốc; Low dẫn xuất riêng)

CAT = {1: '1 · Đã có, dùng được', 2: '2 · Đã có, cần tối ưu/xử lý', 3: '3 · Tái sử dụng', 4: '4 · Dựng procedural',
       5: '5 · Còn thiếu, cần thu thập', 6: '6 · Tùy chọn'}

# ---------------------------------------------------------------- Sheet 03: kiểm kê
def inventory():
    rows = []
    for a in MANIFEST['assets']:
        p = a.get('path') or ''
        exists = bool(p) and os.path.exists(os.path.join(ROOT, p))
        size = round(os.path.getsize(os.path.join(ROOT, p)) / 1048576, 2) if exists else None
        st = GLB_STATS.get(p)
        note = ''
        if exists:
            cat = 1
            if st and st[1] > BUDGET_EXHIBIT and p not in DERIVED and 'architecture/column-full' not in p and 'coffer' not in p and 'cornice' not in p:
                cat, note = 2, f'{st[1]:,} tam giác > {BUDGET_EXHIBIT:,}: cần bản Low/High dẫn xuất (npm run derive-assets) trước khi đặt vào phòng.'
            if p in DERIVED:
                note = 'Đã có bản dẫn xuất Low/High trong assets-derived/.'
            if p.endswith(('coffer.glb', 'cornice.glb')):
                cat, note = 3, 'Giữ file; sảnh dùng mái vòm/entablature procedural. Có thể tái dùng cho phòng (Phase 2).'
            if p.endswith('column-full.glb'):
                cat, note = 3, 'Chỉ để đối chiếu tỉ lệ; không đặt vào cảnh.'
            if p.endswith('trex-skeleton-grouped.glb'):
                cat, note = 2, 'Có file nhưng KHÔNG có 12 node PART_01–PART_12 (6 node, 4 mesh) → chưa ghép từng mảnh được.'
        else:
            alt = p + '.webp' if p.endswith('.webp') else ''
            if alt and os.path.exists(os.path.join(ROOT, alt)):
                cat, note, size = 2, f'File thật tên {os.path.basename(alt)} (đuôi lặp) và trùng byte với panorama; đang dùng panorama làm dự phòng. Không tự đổi tên.', round(os.path.getsize(os.path.join(ROOT, alt)) / 1048576, 2)
            else:
                cat, note = 5, 'Không có file tại đường dẫn manifest.'
        rows.append(dict(id=a['id'], group=a['group'], loc=a['location'], name=a['name'], pri=a['priority'], fmt=a['format'], path=p,
                         reported=a.get('reportedStatus') or '', exists='Có' if exists else 'Không', mb=size,
                         tri=(f'{st[1]:,}' if st else ''), tex=(st[2] if st else ''), cat=cat, note=note))
    return rows

# ---------------------------------------------------------------- Sheet 02: cần thu thập (tinh gọn)
GLB_SRC = ('Cần xác minh từng mẫu: Smithsonian 3D (3d.si.edu, lọc CC0) · Sketchfab (chỉ "Downloadable", CC-BY/CC0, ghi công) · '
           'MorphoSource (điều khoản riêng từng mẫu, nhiều mẫu cấm thương mại) · NHM London / Digital Atlas of Ancient Life. Ghi URL, tác giả, giấy phép vào manifest.')
REC = dict(poly='≤ 80.000 tam giác (bản gốc); bản Low tự dẫn xuất ≤ 30.000', tex='2048² BaseColor + Normal + ORM, nhúng trong GLB')
SMALL = dict(poly='≤ 25.000 tam giác', tex='1024² BaseColor + Normal + ORM')
SKEL = dict(poly='≤ 200.000 tam giác (gốc); Low dẫn xuất ≤ 80.000', tex='2048² BaseColor + Normal + ORM (xương)')

def g(id, vn, en, typ, room, pos, purpose, edu, fname, size, budget, prompt, kw, pri, cat, notes='', qty=1, fmt='GLB 2.0 (.glb)', folder=None, src=GLB_SRC, status='Chưa có'):
    folder = folder or f'assets/exhibits/{room}/'
    return dict(id=id, vn=vn, en=en, type=typ, room=room, pos=pos, purpose=purpose, edu=edu, qty=qty, fmt=fmt, fname=fname,
                path=folder + fname, size=size, poly=budget['poly'], tex=budget['tex'], prompt=prompt, kw=kw, src=src,
                pri=pri, status=status, notes=notes, cat=CAT[cat])

SCI = ('Scientifically accurate museum reconstruction, neutral standing pose, mouth closed, PBR textures, real-world scale in metres, '
       'single mesh, origin at ground centre between the feet, facing +Z, no base, no scenery, no text.')
COLLECT = [
    # ---- P0/P1: cần cho phương án bố trí (bệ chính hoặc trọng tâm bài học)
    g('M-04-dimetrodon', 'Dimetrodon (phục dựng)', 'Dimetrodon life reconstruction', 'Mô hình phục dựng', '04', 'Bệ chính (apse) x 0, z −9,2', 'Hiện vật trung tâm phòng Permi', 'Synapsid có cánh buồm lưng; KHÔNG phải khủng long – họ hàng xa của thú.', 'dimetrodon.glb', 'Dài 3,0–3,5 m', REC,
      'Dimetrodon limbatus, Early Permian synapsid, tall neural-spine sail, sprawling limbs, differentiated teeth. ' + SCI, 'Dimetrodon 3D model reconstruction; Dimetrodon limbatus GLB', 'P0', 5, 'Không đặt cạnh khủng long trong cùng cảnh; nhãn ghi "Synapsid, ~295–272 triệu năm".'),
    g('M-05-early-dino-track', 'Phiến dấu chân khủng long cổ (bản sao)', 'Early dinosaur trackway slab (cast)', 'Bản sao hóa thạch', '05', 'Tủ kính thấp, sàn trước bệ chính', 'Bằng chứng hành vi đi hai chân', 'Đọc dấu vết hóa thạch (ichnofossil) để suy ra cách đi.', 'early-dino-track.glb', '1,2 × 0,8 m, dày 0,12 m', SMALL,
      'Museum cast of a Late Triassic theropod trackway (Grallator-type three-toed footprints) on red sandstone slab, photogrammetry look. Real scale.', 'Grallator footprint 3D scan; dinosaur trackway photogrammetry', 'P0', 5, 'Ưu tiên bản quét thật (photogrammetry) hơn mô hình AI.'),
    g('SK-03', 'Người tham chiếu 1,80 m', 'Human scale reference 1.80 m', 'Mô hình tham chiếu', 'Chung', 'Studio so sánh kích thước (mọi phòng)', 'So sánh kích thước sinh vật – người', 'Giúp học sinh cảm nhận tỉ lệ thật.', 'human-reference.glb', 'Cao đúng 1,80 m', SMALL,
      'Neutral adult human mannequin, gender-neutral, plain grey material, standing A-pose, exactly 1.80 m tall, low poly, origin at feet.', 'human scale reference mannequin GLB CC0', 'P0', 5, 'Đường dẫn manifest giữ nguyên.', folder='assets/models/'),
    g('M-08-mosasaurus', 'Mosasaurus (phục dựng)', 'Mosasaurus life reconstruction', 'Mô hình phục dựng', '08', 'Bệ chính (apse) x 0, z −11,0; treo thấp như đang bơi', 'Hiện vật trung tâm phòng đại dương', 'Bò sát biển Phấn Trắng muộn – không phải khủng long.', 'mosasaurus.glb', 'Dài 12–15 m (trưng bày thu nhỏ tối đa 0,54R)', REC,
      'Mosasaurus hoffmannii, Late Cretaceous marine squamate, shark-like tail fluke, paddle limbs. ' + SCI, 'Mosasaurus 3D model; Mosasaurus hoffmannii reconstruction GLB', 'P1', 5, 'Khu "Trung Sinh" của phòng 08.'),
    g('M-08-ichthyosaur', 'Ichthyosaurus (phục dựng)', 'Ichthyosaurus life reconstruction', 'Mô hình phục dựng', '08', 'Bệ phụ trái trước x −12,2, z 1', 'So sánh hội tụ hình dạng với cá heo', 'Tiến hóa hội tụ (convergent evolution).', 'ichthyosaurus.glb', 'Dài ~2 m', REC,
      'Ichthyosaurus communis, Early Jurassic, dolphin-like body, dorsal fin, crescent tail. ' + SCI, 'Ichthyosaurus 3D model reconstruction', 'P1', 5, 'Khu "Trung Sinh".'),
    g('M-08-megalodon-tooth', 'Răng Otodus megalodon (bản sao)', 'Otodus megalodon tooth (cast)', 'Bản sao hóa thạch', '08', 'Tủ kính khu "Tân Sinh"', 'Mẫu vật Tân Sinh duy nhất của phòng 08', 'Ước tính kích thước cá từ răng.', 'megalodon-tooth.glb', 'Cao 15–17 cm', SMALL,
      'Museum cast of a fossil Otodus megalodon tooth, serrated triangular crown, dark mineralised enamel. Photogrammetry, real scale.', 'megalodon tooth 3D scan photogrammetry', 'P1', 5, 'Ghi rõ Miocen–Pliocen (~23–3,6 triệu năm), tách khỏi bò sát biển Trung Sinh.'),
    g('M-07-trex-tooth', 'Răng T. rex (bản sao)', 'Tyrannosaurus rex tooth (cast)', 'Bản sao hóa thạch', '07', 'Tủ kính x −20,5, z 5,5', 'Hiện vật Legacy of Life phòng 07', 'Răng cưa và lực cắn của động vật ăn thịt.', 'trex-tooth.glb', 'Dài ~20–30 cm', SMALL,
      'Museum cast of a Tyrannosaurus rex tooth with root, serrated carinae, photogrammetry look, real scale.', 'Tyrannosaurus rex tooth 3D scan', 'P1', 5),
    g('M-07-triceratops-skull', 'Hộp sọ Triceratops (bản sao)', 'Triceratops skull (cast)', 'Bản sao hóa thạch', '07', 'Bệ thấp x 20,5, z 5,5', 'Đối chiếu mô hình phục dựng Triceratops', 'Diềm cổ và sừng: nhận diện loài từ hộp sọ.', 'triceratops-skull.glb', 'Dài ~2 m', REC,
      'Museum cast of a Triceratops horridus skull, three horns, frill, beak, fossil bone colour. Photogrammetry look, real scale.', 'Triceratops skull 3D scan Smithsonian', 'P1', 5),
    g('M-06-archaeopteryx-fossil', 'Phiến hóa thạch Archaeopteryx (bản sao)', 'Archaeopteryx Solnhofen slab (cast)', 'Bản sao hóa thạch', '06', 'Tủ kính tường x −22,5, z 5,5', 'Hiện vật Legacy of Life phòng 06', 'Dạng chuyển tiếp khủng long – chim.', 'archaeopteryx-fossil.glb', '0,5 × 0,4 m', SMALL,
      'Museum cast of the Berlin Archaeopteryx specimen on Solnhofen limestone slab, feather impressions, relief. Real scale.', 'Archaeopteryx Berlin specimen 3D scan cast', 'P1', 5),
    g('M-10-mammoth-tusk', 'Ngà voi ma mút (bản sao)', 'Woolly mammoth tusk (cast)', 'Bản sao hóa thạch', '10', 'Bệ dài thấp x −10,2, z 10', 'Hiện vật Legacy of Life phòng 10', 'Ngà là răng cửa; vòng tăng trưởng.', 'mammoth-tusk.glb', 'Dài 3–4 m', SMALL,
      'Museum cast of a curved woolly mammoth tusk, weathered ivory with growth cracks, real scale.', 'mammoth tusk 3D scan', 'P1', 5),
    g('M-10-smilodon', 'Smilodon (phục dựng)', 'Smilodon fatalis life reconstruction', 'Mô hình phục dựng', '10', 'Bệ phụ phải trước x 10,2, z 1', 'Thú ăn thịt Pleistocen', 'Răng nanh kiếm – thích nghi săn mồi lớn.', 'smilodon.glb', 'Dài ~1,8 m', REC,
      'Smilodon fatalis, Pleistocene sabre-toothed cat, robust forelimbs, short tail. ' + SCI, 'Smilodon 3D model reconstruction', 'P1', 5),
    g('SK-R10', 'Bộ xương voi ma mút lông dài (bản sao)', 'Woolly mammoth skeleton (cast)', 'Bộ xương', '10', 'Bệ chính (apse) x 0, z −9,2, cạnh mô hình phục dựng', 'Đối chiếu xương – cơ thể', 'Đọc giải phẫu từ bộ xương.', 'mammoth-skeleton.glb', 'Cao vai ~3 m', SKEL,
      'Museum mounted skeleton cast of Mammuthus primigenius, curved tusks, real scale, fossil bone colour, no base.', 'woolly mammoth skeleton 3D model', 'P1', 5, 'Phòng 10 thuộc nhóm phòng bộ xương (V5 skeletonRooms).'),
    g('SK-R08', 'Bộ xương Mosasaurus (bản sao)', 'Mosasaurus skeleton (cast)', 'Bộ xương', '08', 'Treo trên bệ chính, cao 3,5 m', 'Đối chiếu xương – cơ thể', 'Xương chi biến thành mái chèo.', 'mosasaurus-skeleton.glb', 'Dài trưng bày ≤ 13 m', SKEL,
      'Museum mounted skeleton cast of Mosasaurus, paddle limbs, long skull, real scale, fossil bone colour.', 'Mosasaurus skeleton 3D model', 'P1', 5),
    g('M-11-homo-erectus', 'Homo erectus (phục dựng)', 'Homo erectus life reconstruction', 'Mô hình phục dựng', '11', 'Bệ chính (apse) x 0, z −9,2', 'Hiện vật trung tâm phòng 11', 'Tiến hóa phân nhánh, không phải "chuỗi tiến hóa thẳng".', 'homo-erectus.glb', 'Cao ~1,6 m', REC,
      'Homo erectus adult, forensic-style museum reconstruction, simple hide clothing, neutral pose, respectful depiction. ' + SCI, 'Homo erectus reconstruction 3D model', 'P1', 5, 'Không trình bày theo hàng "khỉ → người".'),
    g('M-11-homo-sapiens-skull', 'Homo sapiens thời đồ đá (phục dựng)', 'Early Homo sapiens reconstruction', 'Mô hình phục dựng', '11', 'Bệ phụ phải trước x 10,2, z 1', 'So sánh hai loài người', 'Đặc điểm hộp sọ và văn hóa công cụ.', 'homo-sapiens.glb', 'Cao ~1,7 m', REC,
      'Early Homo sapiens adult, Upper Palaeolithic, forensic-style museum reconstruction, neutral pose, respectful depiction. ' + SCI, 'early Homo sapiens reconstruction 3D', 'P1', 5),
    g('M-02-dunkleosteus', 'Dunkleosteus (phục dựng)', 'Dunkleosteus life reconstruction', 'Mô hình phục dựng', '02', 'Bệ chính (apse) x 0, z −9,2 (treo thấp)', 'Hiện vật trung tâm phòng 02', 'Cá giáp Devon – giáp đầu, hàm lưỡi cắt.', 'dunkleosteus.glb', 'Dài 4 m (trưng bày)', REC,
      'Dunkleosteus terrelli, Late Devonian placoderm, armoured head shield, shearing jaw plates. ' + SCI, 'Dunkleosteus 3D model reconstruction', 'P1', 5, 'Chỉ phần giáp đầu là hóa thạch; thân phía sau là suy luận – ghi rõ trên nhãn.'),
    g('M-02-acanthostega', 'Acanthostega (phục dựng)', 'Acanthostega life reconstruction', 'Mô hình phục dựng', '02', 'Bệ phụ phải trước x 10,2, z 1', 'Chuỗi chuyển tiếp nước – cạn', 'Chi có 8 ngón, vẫn sống chủ yếu dưới nước.', 'acanthostega.glb', 'Dài ~0,6 m', REC,
      'Acanthostega gunnari, Late Devonian early tetrapod, eight-digit limbs, tail fin. ' + SCI, 'Acanthostega 3D model', 'P1', 5),
    g('M-03-meganeura', 'Meganeura (phục dựng)', 'Meganeura life reconstruction', 'Mô hình phục dựng', '03', 'Treo trên bệ phụ trái trước, cao 2,4 m', 'Côn trùng khổng lồ kỷ Than Đá', 'Liên hệ nồng độ oxy và kích thước côn trùng (giả thuyết, ghi rõ).', 'meganeura.glb', 'Sải cánh ~0,65–0,7 m', SMALL,
      'Meganeura monyi, Late Carboniferous griffinfly, four long veined wings, dragonfly-like body. Scientifically accurate, real scale.', 'Meganeura 3D model griffinfly', 'P1', 5),
    g('M-03-arthropleura', 'Arthropleura (phục dựng)', 'Arthropleura life reconstruction', 'Mô hình phục dựng', '03', 'Bệ chính (apse) x 0, z −9,2', 'Hiện vật trung tâm phòng 03', 'Động vật chân khớp trên cạn lớn nhất đã biết.', 'arthropleura.glb', 'Dài ~2,5 m', REC,
      'Arthropleura armata, Carboniferous giant myriapod, segmented flat body, many legs. ' + SCI, 'Arthropleura 3D model reconstruction', 'P1', 5),
    g('M-04-lystrosaurus', 'Lystrosaurus (phục dựng)', 'Lystrosaurus life reconstruction', 'Mô hình phục dựng', '04', 'Bệ phụ phải trước x 10,2, z 1', 'Loài sống sót qua đại tuyệt chủng Permi', 'Chọn lọc và phục hồi sau tuyệt chủng.', 'lystrosaurus.glb', 'Dài ~1 m', REC,
      'Lystrosaurus, latest Permian–Early Triassic dicynodont, beak with two tusks, stocky body. ' + SCI, 'Lystrosaurus 3D model', 'P1', 5, 'Ghi rõ "vượt qua ranh giới Permi–Tam Điệp".'),
    g('SK-02', 'Bộ xương T. rex 12 nhóm (bản tách nhóm)', 'T. rex skeleton split into 12 named groups', 'Bộ xương (phần thưởng)', 'My Museum', 'Phòng trưng bày 3D My Museum, bệ trung tâm', 'Ghép dần 12 mảnh theo tiến độ học', 'Giải phẫu bộ xương theo vùng.', 'trex-skeleton-grouped.glb', 'Dài ~12 m (trưng bày thu nhỏ)', SKEL,
      '', 'Tyrannosaurus skeleton separate bones GLB', 'P1', 2, 'Đã có file 1,48 MB nhưng không có node PART_01…PART_12. Cần xuất lại (Blender) với 12 node đặt tên đúng partNames trong src/data/rewards.js. Giữ nguyên tên file.',
      folder='assets/rewards/', status='Có file, cần tách nhóm'),
    g('VID-ECHOES', 'Thước phim quá khứ (11 phim)', 'Echoes of Time documentary clips', 'Video', '01–11', 'Hộp thoại "Thước phim quá khứ" trong từng phòng', 'Phim tư liệu ngắn mỗi phòng', 'Củng cố bài học bằng hình ảnh động.', '01-video.mp4 … 11-video.mp4', '1920×1080, 2–4 phút/phim', dict(poly='—', tex='—'),
      '', 'paleontology documentary clip licence education <tên kỷ>', 'P2', 5, 'Tên file theo bộ nhận diện V5 (^NN-video.mp4). Mỗi phim kèm phụ đề NN-video.vi.vtt. Có thể thay bằng YouTube có quyền nhúng.',
      qty=11, fmt='MP4 H.264 + AAC, ≤ 8 Mb/s; phụ đề WebVTT', folder='assets/video/', src='Cần xác minh quyền nhúng/phân phối giáo dục; ưu tiên tự sản xuất hoặc CC-BY.'),
    # ---- P2: hoàn thiện danh mục phòng
    g('M-01-hallucigenia', 'Hallucigenia (phục dựng)', 'Hallucigenia life reconstruction', 'Mô hình phục dựng', '01', 'Tủ kính x −16,5, z 5,5 (phóng to ×20, ghi rõ)', 'Sinh vật Burgess Shale', 'Ví dụ về diễn giải hóa thạch bị sửa (lộn ngược).', 'hallucigenia.glb', 'Thật ~1–3 cm; trưng bày phóng to', SMALL,
      'Hallucigenia sparsa, Cambrian lobopodian, paired dorsal spines, tentacle-like legs, correct orientation (spines up). Scientifically accurate.', 'Hallucigenia 3D model', 'P2', 5, 'Nhãn ghi tỉ lệ phóng to.'),
    g('M-01-opabinia', 'Opabinia (phục dựng)', 'Opabinia life reconstruction', 'Mô hình phục dựng', '01', 'Tủ kính x 16,5, z 5,5 (phóng to ×10)', 'Sinh vật Burgess Shale', 'Đa dạng hình thái kỷ Cambri.', 'opabinia.glb', 'Thật ~7 cm; trưng bày phóng to', SMALL,
      'Opabinia regalis, Cambrian, five stalked eyes, flexible proboscis with claw, lateral lobes. Scientifically accurate.', 'Opabinia 3D model', 'P2', 5),
    g('SK-R04', 'Bộ xương Dimetrodon (bản sao)', 'Dimetrodon skeleton (cast)', 'Bộ xương', '04', 'Bệ chính, cạnh mô hình phục dựng', 'Đối chiếu xương – cơ thể', 'Gai đốt sống tạo "cánh buồm".', 'dimetrodon-skeleton.glb', 'Dài ~3 m', SKEL,
      'Museum mounted skeleton cast of Dimetrodon, elongated neural spines, real scale.', 'Dimetrodon skeleton 3D scan', 'P2', 5),
    g('SK-R02', 'Giáp đầu Dunkleosteus (bản sao)', 'Dunkleosteus head armour (cast)', 'Bản sao hóa thạch', '02', 'Bệ thấp x −10,2, z 1', 'Phần thực sự được hóa thạch hóa', 'Phân biệt bằng chứng và suy luận.', 'dunkleosteus-skeleton.glb', 'Dài ~1 m', SMALL,
      'Museum cast of Dunkleosteus terrelli armoured skull and jaw plates, fossil colour, real scale.', 'Dunkleosteus skull 3D scan', 'P2', 5, 'Giữ tên file manifest (SK-R02).'),
    # ---- Tùy chọn (không bắt buộc cho Phase 2)
    g('M-07-pteranodon', 'Pteranodon (phục dựng)', 'Pteranodon life reconstruction', 'Mô hình phục dựng', '07', 'Treo trần khu lối vào, cao 7 m', 'Thằn lằn bay', 'Không phải khủng long; sống ~86–84 triệu năm, KHÔNG cùng thời T. rex.', 'pteranodon.glb', 'Sải cánh ~6 m', REC, 'Pteranodon longiceps, Late Cretaceous pterosaur, toothless beak, cranial crest. ' + SCI, 'Pteranodon 3D model', 'Tùy chọn', 6, 'Nếu đặt, nhãn phải ghi rõ khác thời với T. rex.'),
    g('M-07-quetzalcoatlus', 'Quetzalcoatlus (phục dựng)', 'Quetzalcoatlus life reconstruction', 'Mô hình phục dựng', '07', 'Bệ phụ x −18,2, z −4,6', 'Thằn lằn bay lớn nhất', 'Kích thước giới hạn bay.', 'quetzalcoatlus.glb', 'Cao đứng ~3 m', REC, 'Quetzalcoatlus northropi, Maastrichtian azhdarchid pterosaur, standing quadrupedal on folded wings. ' + SCI, 'Quetzalcoatlus 3D model', 'Tùy chọn', 6),
    g('M-06-rhamphorhynchus', 'Rhamphorhynchus (phục dựng)', 'Rhamphorhynchus life reconstruction', 'Mô hình phục dựng', '06', 'Treo cạnh tủ Archaeopteryx', 'Thằn lằn bay đuôi dài', 'So sánh với Archaeopteryx (chim).', 'rhamphorhynchus.glb', 'Sải cánh ~1,5 m', SMALL, 'Rhamphorhynchus muensteri, Late Jurassic long-tailed pterosaur, diamond tail vane. Scientifically accurate.', 'Rhamphorhynchus 3D model', 'Tùy chọn', 6),
    g('M-08-plesiosaur', 'Plesiosaurus (phục dựng)', 'Plesiosaurus life reconstruction', 'Mô hình phục dựng', '08', 'Bệ phụ phải trước x 12,2, z 1', 'Bò sát biển cổ dài', 'Bốn mái chèo – kiểu bơi khác cá.', 'plesiosaurus.glb', 'Dài ~3,5 m', REC, 'Plesiosaurus dolichodeirus, Early Jurassic, long neck, four flippers. ' + SCI, 'Plesiosaurus 3D model', 'Tùy chọn', 6),
    g('M-10-woolly-rhino', 'Tê giác lông (phục dựng)', 'Woolly rhinoceros life reconstruction', 'Mô hình phục dựng', '10', 'Bệ phụ x −15,2, z −3,8', 'Hệ động vật kỷ Băng hà', 'Thích nghi khí hậu lạnh.', 'woolly-rhino.glb', 'Dài ~3,5 m', REC, 'Coelodonta antiquitatis, Pleistocene woolly rhinoceros, two horns, thick fur. ' + SCI, 'woolly rhinoceros 3D model', 'Tùy chọn', 6),
    g('NAR-01-11', 'Thuyết minh giọng đọc (12 file)', 'Narration voice-over', 'Âm thanh', '00–11', 'Nút "Đọc" / thuyết minh', 'Thay giọng đọc máy (speechSynthesis)', 'Tiếp cận cho người đọc chậm.', '00-narration.mp3 … 11-narration.mp3', '60–120 s/file', dict(poly='—', tex='—'), '', 'Vietnamese museum narration voice', 'Tùy chọn', 6,
      'Hiện ứng dụng đọc bằng giọng máy; file thu âm chỉ nâng chất lượng.', qty=12, fmt='MP3 128 kb/s mono, −16 LUFS', folder='assets/audio/narration/', src='Tự thu âm hoặc giọng tổng hợp có quyền thương mại/giáo dục.'),
]
# Mục chỉ ghi để KHÔNG thu thập (dựng procedural hoặc tái sử dụng) — hiện ở sheet 03/04, không ở sheet 02.
PROCEDURAL = [
    ('V5-timeline-map', 'Bản đồ dòng thời gian', 'Vành dòng thời gian 12 biển đồng gắn lan can quanh bệ (procedural, canvas text)'),
    ('M-04-permi-rock', 'Địa tầng cuối Permi', 'Khối địa tầng nhiều lớp: sandstone + basalt + đất sét (procedural, texture sẵn có)'),
    ('M-09-kpg-layer', 'Mẫu địa tầng K–Pg', 'Khối địa tầng với lớp sét iridi mỏng (procedural)'),
    ('M-09-chicxulub', 'Cấu trúc Chicxulub', 'Sa bàn tròn địa hình hố va chạm (procedural heightfield + nhãn)'),
    ('M-09-dino-eggs', 'Trứng khủng long hóa thạch', 'Ổ trứng ellipsoid trên phiến sandstone – ghi "mô hình minh họa" (procedural)'),
    ('M-02-cooksonia', 'Thực vật trên cạn sơ khai', 'Cụm thân rẽ nhánh đôi cao ~5 cm, phóng to (procedural)'),
    ('M-03-lepidodendron', 'Lepidodendron', 'Thân cột có vết sẹo lá hình thoi (procedural + texture)'),
    ('M-11-hearth', 'Dấu tích bếp lửa', 'Vòng đá + than (procedural, không có lửa động)'),
    ('TX-17', 'Trần phòng (acoustic)', 'Tái dùng dome-plaster / procedural; không cần thu thập'),
]

# ---------------------------------------------------------------- Sheet 04: phương án 12 không gian
R = {1: 20, 2: 20, 3: 20, 4: 20, 5: 20, 6: 26, 7: 24, 8: 24, 9: 20, 10: 20, 11: 20}
def slots(n):
    r = R[n]
    return dict(main=f'Bệ chính apse (0; −{0.46*r:.1f})', fl=f'Bệ phụ trái trước (−{0.51*r:.1f}; 1)', fr=f'Bệ phụ phải trước ({0.51*r:.1f}; 1)',
                bl=f'Bệ phụ trái sau (−{0.52*r:.1f}; 10)', br=f'Bệ phụ phải sau ({0.52*r:.1f}; 10)', cl=f'Tủ kính trái (−{r-3.5:.1f}; 5,5)', cr=f'Tủ kính phải ({r-3.5:.1f}; 5,5)',
                wl=f'Vách bằng chứng trái (−{r-0.52:.1f}; 8,5)', wr=f'Vách bằng chứng phải ({r-0.52:.1f}; 8,5)')
H = 'Có sẵn'; P = 'Procedural'; C = 'Cần thu thập'; O = 'Tùy chọn'
PLAN = [  # (không gian, vị trí, hiện vật, loại, file/ID, trạng thái, tủ/bệ, giá trị giáo dục, thứ tự tuyến, ghi chú)
    ('00 Sảnh', 'Tâm sảnh, bệ tròn r 7,2', 'Bộ xương Brachiosaurus', 'Bộ xương (mô hình bản sao)', 'assets/skeletons/brachiosaurus-skeleton.glb', H, 'Bệ tròn + lan can nhung r 8,0', 'Điểm nhấn trung tâm; tỉ lệ trưng bày ×1,8 ghi trên bảng tên', 1, 'Giữ là hiện vật lớn duy nhất của sảnh.'),
    ('00 Sảnh', 'Vành lan can r 8,0, 12 biển ngay hướng mỗi cổng', 'Vành dòng thời gian 540 triệu năm', 'Bảng khoa học', 'V5-timeline-map', P, '12 biển đồng nghiêng 30°, cao 0,95 m trên trụ lan can', 'Nối mỗi cổng với kỷ địa chất của nó', 2, 'Không thêm vật cản; dùng trụ lan can sẵn có.'),
    ('00 Sảnh', 'r 12,5 tại 45°, 135°, 225°, 315° (giữa hai cổng)', '4 tủ kính "mẫu vật mở đầu": bọ ba thùy, lá hóa thạch, cúc đá, răng T. rex', 'Mô hình bản sao trong tủ', 'assets/architecture/case.glb + GLB có sẵn/cần thu thập', H, 'case.glb (724 tam giác) – tái sử dụng', 'Giới thiệu trước nội dung 4 nhóm phòng', 3, 'Tủ đứng giữa hai cổng, không nằm trên tuyến tâm → cổng.'),
    ('00 Sảnh', 'Hai bên cổng chính, r 14, ±15°', '2 bục thông tin: "Cách đọc nhãn hiện vật" và "Hóa thạch, bản sao, phục dựng khác nhau thế nào"', 'Bảng khoa học', 'Procedural (canvas text)', P, 'Bục nghiêng cao 1,1 m', 'Dạy cách phân biệt loại hiện vật ngay từ lối vào', 0, 'Thấp, không che tầm nhìn từ cổng vào bộ xương.'),
    ('00 Sảnh', 'r 11 tại 75° và 285°', '2 ghế nghỉ bảo tàng hướng vào bộ xương', 'Nội thất', 'Procedural (walnut + bronze, texture sẵn có)', P, '—', 'Chỗ dừng quan sát, đọc bảng', 4, 'Không đặt trên đường thẳng tâm → cổng.'),
    ('00 Sảnh', '—', 'Không thêm bộ xương lớn khác', 'Nguyên tắc', '—', '—', '—', 'Giữ Brachiosaurus là điểm nhấn duy nhất', '—', 'Không lấp đầy vành trống; giữ tầm nhìn sảnh ↔ 11 cổng.'),
]
ROOMS = {
    1: ('Sự bùng nổ của sự sống', 'Cambri, 539–485 triệu năm', [('main', 'Anomalocaris', 'Mô hình phục dựng', 'assets/exhibits/01/anomalocaris.glb', H), ('fl', 'Bọ ba thùy', 'Mô hình phục dựng', 'assets/exhibits/01/trilobite.glb', H),
        ('cl', 'Hallucigenia (phóng to)', 'Mô hình phục dựng', 'assets/exhibits/01/hallucigenia.glb', C), ('cr', 'Opabinia (phóng to)', 'Mô hình phục dựng', 'assets/exhibits/01/opabinia.glb', C)],
        'Đa dạng hình thái đột ngột; cách nhà khoa học sửa diễn giải (Hallucigenia).'),
    2: ('Sự sống chinh phục đất liền', 'Ordovic–Silur–Devon, 485–359 triệu năm', [('main', 'Dunkleosteus', 'Mô hình phục dựng', 'assets/exhibits/02/dunkleosteus.glb', C), ('fl', 'Giáp đầu Dunkleosteus', 'Bản sao hóa thạch', 'assets/exhibits/02/dunkleosteus-skeleton.glb', C),
        ('fr', 'Acanthostega', 'Mô hình phục dựng', 'assets/exhibits/02/acanthostega.glb', C), ('bl', 'Tiktaalik', 'Mô hình phục dựng', 'assets/exhibits/02/tiktaalik.glb', H), ('cr', 'Thực vật trên cạn sơ khai', 'Mô hình minh họa', 'Procedural', P)],
        'Chuỗi chuyển tiếp cá → bốn chân: Tiktaalik → Acanthostega.'),
    3: ('Rừng Than Đá khổng lồ', 'Than Đá, 359–299 triệu năm', [('main', 'Arthropleura', 'Mô hình phục dựng', 'assets/exhibits/03/arthropleura.glb', C), ('fl', 'Meganeura (treo cao 2,4 m)', 'Mô hình phục dựng', 'assets/exhibits/03/meganeura.glb', C),
        ('cl', 'Lá dương xỉ hóa thạch', 'Mô hình bản sao', 'assets/exhibits/03/fern-fossil.glb (cần Low)', H), ('br', 'Thân Lepidodendron', 'Mô hình minh họa', 'Procedural', P)],
        'Rừng than đá tạo ra than; côn trùng khổng lồ và giả thuyết oxy (ghi rõ là giả thuyết).'),
    4: ('Kỷ Permi – Cuộc đại tuyệt chủng', 'Permi, 299–252 triệu năm', [('main', 'Dimetrodon + bộ xương', 'Phục dựng + bộ xương bản sao', 'dimetrodon.glb / dimetrodon-skeleton.glb', C), ('fr', 'Lystrosaurus', 'Mô hình phục dựng', 'assets/exhibits/04/lystrosaurus.glb', C),
        ('cr', 'Khối địa tầng cuối Permi', 'Mô hình minh họa', 'Procedural', P)],
        'Synapsid ≠ khủng long; tuyệt chủng lớn nhất lịch sử; loài sống sót.'),
    5: ('Bình minh của khủng long', 'Tam Điệp, 252–201 triệu năm', [('main', 'Plateosaurus + bộ xương', 'Phục dựng + bộ xương', 'plateosaurus.glb / plateosaurus-skeleton.glb (cần Low)', H), ('fl', 'Coelophysis', 'Mô hình phục dựng', 'assets/exhibits/05/coelophysis.glb (4,77 triệu tam giác – bắt buộc Low)', H),
        ('cl', 'Phiến dấu chân khủng long cổ', 'Bản sao hóa thạch', 'assets/exhibits/05/early-dino-track.glb', C)],
        'Khủng long đầu tiên nhỏ, đi hai chân; dấu chân là bằng chứng hành vi.'),
    6: ('Kỷ Jura – Thời đại khổng lồ', 'Jura, 201–145 triệu năm', [('main', 'Brachiosaurus (phục dựng)', 'Mô hình phục dựng', 'assets/exhibits/06/brachiosaurus.glb', H), ('fl', 'Stegosaurus', 'Mô hình phục dựng', 'assets/exhibits/06/stegosaurus.glb', H),
        ('fr', 'Ceratosaurus', 'Mô hình phục dựng', 'assets/exhibits/06/ceratosaurus.glb', H), ('bl', 'Archaeopteryx', 'Mô hình phục dựng', 'assets/exhibits/06/archaeopteryx.glb', H), ('cl', 'Phiến Archaeopteryx Solnhofen', 'Bản sao hóa thạch', 'assets/exhibits/06/archaeopteryx-fossil.glb', C)],
        'Gigantism ở sauropod; Archaeopteryx là dạng chuyển tiếp chim.'),
    7: ('Kỷ Phấn Trắng – Đỉnh cao đa dạng', 'Phấn Trắng, 145–66 triệu năm', [('main', 'Bộ xương T. rex + phục dựng', 'Bộ xương + phục dựng', 'trex-skeleton.glb / trex.glb', H), ('fl', 'Triceratops', 'Mô hình phục dựng', 'assets/exhibits/07/triceratops.glb', H),
        ('fr', 'Ankylosaurus', 'Mô hình phục dựng', 'assets/exhibits/07/ankylosaurus.glb', H), ('cl', 'Răng T. rex', 'Bản sao hóa thạch', 'assets/exhibits/07/trex-tooth.glb', C), ('cr', 'Hộp sọ Triceratops', 'Bản sao hóa thạch', 'assets/exhibits/07/triceratops-skull.glb', C)],
        'Hệ sinh thái Maastricht (T. rex, Triceratops, Ankylosaurus cùng thời). Pteranodon nếu có phải tách nhãn – khác thời.'),
    8: ('Những bá chủ đại dương', 'Chuyên đề: khu Trung Sinh | khu Tân Sinh', [('main', 'Mosasaurus + bộ xương (treo)', 'Phục dựng + bộ xương', 'mosasaurus.glb / mosasaurus-skeleton.glb', C), ('fl', 'Ichthyosaurus', 'Mô hình phục dựng', 'assets/exhibits/08/ichthyosaurus.glb', C),
        ('cl', 'Cúc đá', 'Mô hình bản sao', 'assets/exhibits/08/ammonite.glb (cần Low)', H), ('cr', 'Răng Otodus megalodon (khu Tân Sinh)', 'Bản sao hóa thạch', 'assets/exhibits/08/megalodon-tooth.glb', C)],
        'Bò sát biển ≠ khủng long; vách ngăn thấp + nhãn màu tách Trung Sinh / Tân Sinh.'),
    9: ('Đại tuyệt chủng – Dấu mốc 66 triệu năm', 'Ranh giới K–Pg', [('main', 'Mẫu thiên thạch đại diện', 'Mô hình minh họa', 'assets/exhibits/09/meteorite.glb (cần Low)', H), ('fl', 'Sa bàn Chicxulub', 'Mô hình minh họa', 'Procedural', P),
        ('fr', 'Khối địa tầng K–Pg (lớp iridi)', 'Mô hình minh họa', 'Procedural', P), ('cl', 'Ổ trứng khủng long', 'Mô hình minh họa', 'Procedural', P)],
        'Chuỗi bằng chứng: lớp iridi → hố va chạm → tuyệt chủng chọn lọc.'),
    10: ('Kỷ nguyên động vật có vú', 'Tân Sinh, trọng tâm Pleistocen', [('main', 'Voi ma mút lông dài + bộ xương', 'Phục dựng + bộ xương', 'mammoth.glb / mammoth-skeleton.glb', C), ('fr', 'Smilodon', 'Mô hình phục dựng', 'assets/exhibits/10/smilodon.glb', C),
        ('bl', 'Ngà voi ma mút', 'Bản sao hóa thạch', 'assets/exhibits/10/mammoth-tusk.glb', C)],
        'Thích nghi kỷ Băng hà; liên hệ tuyệt chủng thú lớn.'),
    11: ('Hành trình tiến hóa của con người', 'Tiền sử nhân loại', [('main', 'Homo erectus', 'Mô hình phục dựng', 'assets/exhibits/11/homo-erectus.glb', C), ('fr', 'Homo sapiens thời đồ đá', 'Mô hình phục dựng', 'assets/exhibits/11/homo-sapiens.glb', C),
        ('cl', 'Hộp sọ hominin', 'Mô hình bản sao', 'assets/exhibits/11/hominin-skull.glb (1,6 triệu tam giác – cần Low)', H), ('cr', 'Công cụ đá', 'Mô hình bản sao', 'assets/exhibits/11/stone-tool.glb', H), ('br', 'Dấu tích bếp lửa', 'Mô hình minh họa', 'Procedural', P)],
        'Cây phân nhánh, không phải chuỗi thẳng; công cụ và lửa.'),
}
for n, (title, era, items, edu) in ROOMS.items():
    s = slots(n); order = 1
    for key, name, kind, f, st in items:
        PLAN.append((f'{n:02d} {title}', s[key], name, kind, f, st, 'Bệ 0,46 m + nhãn đồng' if key[0] in 'mfb' else 'Tủ kính V5 (dài 2,4 m)', edu if order == 1 else '', order, era if order == 1 else ''))
        order += 1
    PLAN.append((f'{n:02d} {title}', 'Hai vách bên z 8,5 / góc lối vào', 'Vách bằng chứng (2) + máy quay phim + bàn nghiên cứu', 'Bảng khoa học + nội thất', 'film-camera.glb, research-desk.glb, procedural', H, '—', 'Giữ nguyên bố cục V5', order, 'Không đặt hiện vật trước panorama apse cao hơn 2/3 tường; lối giữa rộng ≥ 3 m từ cửa tới bệ chính.'))

STANDARDS = [
    ('GLB', 'Định dạng', 'glTF 2.0 binary (.glb), một file một hiện vật; không Draco/meshopt ở bản nguồn (bước derive tự nén).'),
    ('GLB', 'Đơn vị & trục', 'Mét, Y lên, nhìn về +Z, gốc toạ độ ở mặt đất giữa hai chân (hoặc giữa đáy với vật không chân).'),
    ('GLB', 'Kích thước', 'Đúng kích thước thật (hoặc ghi rõ tỉ lệ phóng/thu trong tên ghi chú và nhãn).'),
    ('GLB', 'Ngân sách tam giác (bản gốc)', 'Phục dựng trên bệ ≤ 80.000 · bộ xương ≤ 200.000 · hiện vật tủ kính ≤ 25.000 · nội thất ≤ 10.000. Bản Low dẫn xuất bằng npm run derive-assets.'),
    ('GLB', 'Vật liệu', 'PBR metallic-roughness; BaseColor sRGB, Normal, ORM tuyến tính; ≤ 3 vật liệu mỗi file; không đèn, không camera, không animation (Phase 2).'),
    ('GLB', 'Texture', 'Nhúng trong GLB; 2048² cho hiện vật chính, 1024² cho vật nhỏ; cạnh là luỹ thừa của 2.'),
    ('Ảnh', 'Định dạng', 'WebP chất lượng 85; panorama 4096×1024 hoặc đúng tỉ lệ tường; ảnh UI ≤ 2048 cạnh dài.'),
    ('Âm thanh', 'Định dạng', 'MP3 128–192 kb/s, −16 LUFS tích hợp, đỉnh ≤ −1 dBTP; nhạc nền lặp liền mạch.'),
    ('Video', 'Định dạng', 'MP4 H.264 High + AAC 128 kb/s, 1920×1080, ≤ 8 Mb/s, phụ đề WebVTT tiếng Việt.'),
    ('Đặt tên', 'Quy tắc', 'chữ thường, gạch nối, không dấu, không khoảng trắng; giữ đúng basename trong manifest; KHÔNG đổi tên file đang dùng.'),
    ('Đường dẫn', 'Thư mục', 'assets/exhibits/NN/ · assets/skeletons/ · assets/rewards/ · assets/models/ · assets/textures/<vật liệu>/ · assets/ui/ · assets/audio/<nhóm>/ · assets/video/.'),
    ('Khoa học', 'Phân loại hiện vật', 'Mỗi hiện vật ghi một trong: Hóa thạch thật (quét từ mẫu) · Bản sao (cast) · Mô hình phục dựng · Mô hình minh họa. Ghi niên đại đúng kỷ.'),
    ('Giấy phép', 'Bắt buộc', 'Ghi URL nguồn, tác giả, giấy phép, ngày tải vào manifest trước khi dùng; không dùng mẫu "NoDerivatives" nếu cần chỉnh sửa; kiểm tra điều khoản NC.'),
    ('Hiệu năng', 'Mục tiêu', 'Intel UHD 620 chế độ Low: 30 FPS ở 1366×768–1920×1080 (cần đo trên máy thật). Mỗi phòng ≤ 1,5 triệu tam giác hiển thị ở Low, ≤ 250 draw call.'),
]

# ---------------------------------------------------------------- Xuất workbook
NAVY, CORAL, BRASS = '0B2B4D', 'FF6036', 'C8A34E'
HDR = PatternFill('solid', fgColor=NAVY); HFONT = Font(color='FFFFFF', bold=True)
THIN = Border(bottom=Side(style='thin', color='D9D2C3'))
CATFILL = {1: 'E7F3EA', 2: 'FFF4D6', 3: 'E8EEF6', 4: 'EFE8F6', 5: 'FDE3DA', 6: 'F2F2F2'}

def table(ws, headers, rows, widths, start=1):
    for c, h in enumerate(headers, 1):
        cell = ws.cell(row=start, column=c, value=h); cell.fill = HDR; cell.font = HFONT; cell.alignment = Alignment(wrap_text=True, vertical='center')
    for r, row in enumerate(rows, start + 1):
        for c, v in enumerate(row, 1):
            cell = ws.cell(row=r, column=c, value=v); cell.alignment = Alignment(wrap_text=True, vertical='top'); cell.border = THIN
    for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = ws.cell(row=start + 1, column=3)
    ws.auto_filter.ref = f'A{start}:{get_column_letter(len(headers))}{start + len(rows)}'
    ws.row_dimensions[start].height = 34

inv = inventory()
wb = Workbook()
ws = wb.active; ws.title = '01 Tổng quan'
from collections import Counter
cc = Counter(r['cat'] for r in inv); col = Counter(i['cat'] for i in COLLECT); pri = Counter(i['pri'] for i in COLLECT if i['cat'] in (CAT[5], CAT[2]))
lines = [
    ('HPEduVerse · The Rotunda of Life — Tài nguyên cho Phase 2', None),
    (f'Lập ngày {datetime.date(2026, 12, 2).strftime("%d/%m/%Y")} · Phase 1 (chưa nghiệm thu) · chỉ là kế hoạch, chưa triển khai hiện vật mới.', None),
    ('', None),
    ('Nguồn đối chiếu', None),
    ('config/assets-manifest.json', f'revision {MANIFEST["revision"]}, {len(MANIFEST["assets"])} mục'),
    ('Thư mục assets/ thực tế', 'Kiểm tra tồn tại + dung lượng từng đường dẫn; GLB đo tam giác bằng gltf-transform'),
    ('docs/checklist-v7.xlsx', 'Có — dùng làm gốc mã ID, từ khóa, quy tắc tên'),
    ('docs/HPEduVerse_Danh_muc_tai_nguyen_bo_sung.xlsx', 'KHÔNG có trong repository — chưa đối chiếu được'),
    ('', None),
    ('Kiểm kê manifest (sheet 03)', 'Số mục'),
] + [(CAT[k], cc.get(k, 0)) for k in range(1, 7)] + [
    ('', None), ('Cần bạn thu thập (sheet 02)', 'Số mục'),
] + [(k, v) for k, v in sorted(col.items())] + [
    ('', None), ('Ưu tiên (nhóm 2 + 5)', 'Số mục')] + [(k, v) for k, v in sorted(pri.items())] + [
    ('', None),
    ('Không cần thu thập lại', 'Bìa sách, floor-uplight, các GLB/texture đang dùng, bộ UI SFX mới (bạn tự bổ sung sau), mọi mục dựng procedural ở sheet 04.'),
    ('Nguyên tắc tinh gọn', 'Mẫu treo tường (WALL-*) và tủ phụ (CASE-*) trong manifest KHÔNG bắt buộc: bố trí dùng bảng khoa học + mẫu đã có. Chúng giữ nhóm 5 trong kiểm kê nhưng không nằm trong danh sách thu thập.'),
    ('Lưu ý khoa học', 'Mọi hiện vật hiện là mô hình kỹ thuật số. Nhãn phải ghi rõ: Hóa thạch thật (quét) / Bản sao / Mô hình phục dựng / Mô hình minh họa, và niên đại đúng.'),
]
for r, (a, b) in enumerate(lines, 1):
    ws.cell(row=r, column=1, value=a); ws.cell(row=r, column=2, value=b)
    ws.cell(row=r, column=1).alignment = ws.cell(row=r, column=2).alignment = Alignment(wrap_text=True, vertical='top')
ws['A1'].font = Font(size=16, bold=True, color=NAVY)
for r, (a, b) in enumerate(lines, 1):
    if b in ('Số mục',) or a in ('Nguồn đối chiếu',): ws.cell(row=r, column=1).font = Font(bold=True, color=CORAL)
ws.column_dimensions['A'].width = 52; ws.column_dimensions['B'].width = 110

ws2 = wb.create_sheet('02 Cần thu thập')
H2 = ['ID', 'Tên tiếng Việt', 'Tên tiếng Anh', 'Loại tài nguyên', 'Phòng sử dụng', 'Vị trí trưng bày', 'Công dụng', 'Giá trị giáo dục', 'Số lượng', 'Định dạng',
      'Tên file chính xác', 'Đường dẫn từ gốc repository', 'Kích thước / tỉ lệ', 'Ngân sách đa giác', 'Độ phân giải texture', 'Prompt AI (tiếng Anh)', 'Từ khóa tìm kiếm (tiếng Anh)',
      'Nguồn & giấy phép cần xác minh', 'Ưu tiên', 'Trạng thái thu thập', 'Ghi chú', 'Nhóm phân loại']
order = {'P0': 0, 'P1': 1, 'P2': 2, 'Tùy chọn': 3}
rows2 = [[i['id'], i['vn'], i['en'], i['type'], i['room'], i['pos'], i['purpose'], i['edu'], i['qty'], i['fmt'], i['fname'], i['path'], i['size'], i['poly'], i['tex'],
          i['prompt'] or '— (nên dùng nguồn thật, không tạo bằng AI)', i['kw'], i['src'], i['pri'], i['status'], i['notes'], i['cat']] for i in sorted(COLLECT, key=lambda x: (order[x['pri']], x['room']))]
table(ws2, H2, rows2, [20, 28, 30, 18, 10, 30, 26, 34, 8, 22, 28, 40, 22, 26, 26, 60, 34, 50, 9, 18, 44, 24])
for r in range(2, len(rows2) + 2):
    p = ws2.cell(row=r, column=19)
    p.font = Font(bold=True, color={'P0': 'B3261E', 'P1': CORAL, 'P2': '8D6B2C'}.get(p.value, '666666'))

ws3 = wb.create_sheet('03 Kiểm kê hiện có')
H3 = ['ID', 'Nhóm', 'Vị trí', 'Tên', 'Ưu tiên', 'Định dạng', 'Đường dẫn manifest', 'Trạng thái người dùng báo', 'File tồn tại', 'Dung lượng (MB)', 'Tam giác', 'Texture lớn nhất', 'Nhóm phân loại', 'Ghi chú kiểm kê']
proc = {p[0]: p for p in PROCEDURAL}
rows3 = []
for r in inv:
    cat, note = r['cat'], r['note']
    if r['id'] in proc: cat, note = 4, proc[r['id']][2]
    elif r['id'].startswith(('WALL-', 'CASE-')) or r['id'] in ('M-05-early-archosaur', 'M-08-megalodon', 'M-10-early-mammal', 'M-10-megatherium', 'M-07-pteranodon', 'M-07-quetzalcoatlus', 'M-06-rhamphorhynchus', 'M-08-plesiosaur', 'M-10-woolly-rhino'):
        if not os.path.exists(os.path.join(ROOT, r['path'])): cat, note = 6, 'Tùy chọn: thay bằng bảng khoa học/mẫu có sẵn trong phương án Phase 2.'
    rows3.append([r['id'], r['group'], r['loc'], r['name'], r['pri'], r['fmt'], r['path'], r['reported'], r['exists'], r['mb'], r['tri'], r['tex'], CAT[cat], note])
table(ws3, H3, rows3, [20, 18, 9, 36, 8, 10, 46, 16, 9, 11, 12, 12, 26, 70])
for i, row in enumerate(rows3, 2):
    k = int(row[12][0]); ws3.cell(row=i, column=13).fill = PatternFill('solid', fgColor=CATFILL[k])

ws4 = wb.create_sheet('04 Bố trí 12 không gian')
H4 = ['Không gian', 'Vị trí (x; z mét, hệ phòng: lối vào z dương, apse z âm)', 'Hiện vật / hạng mục', 'Loại hiện vật', 'File / ID', 'Trạng thái tài nguyên', 'Tủ kính / bệ', 'Giá trị giáo dục', 'Thứ tự tuyến tham quan', 'Thời kỳ / lưu ý']
table(ws4, H4, [list(p) for p in PLAN], [30, 36, 40, 26, 46, 16, 28, 48, 10, 52])

ws5 = wb.create_sheet('05 Tiêu chuẩn kỹ thuật')
table(ws5, ['Nhóm', 'Mục', 'Tiêu chuẩn'], [list(s) for s in STANDARDS], [14, 26, 130])

wb.save(OUT)
print('saved', OUT, '| sheet02', len(rows2), '| sheet03', len(rows3), '| sheet04', len(PLAN))
print('inventory', dict(Counter(r[12] for r in rows3)))
