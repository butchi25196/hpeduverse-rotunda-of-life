// Phase 2 · WP-C (02/12/2026): danh mục hiện vật có GLB thật trong kho, nối vào các vị trí (modelSlots) mà V5 dựng sẵn.
// - Không đoán theo basename: mỗi vị trí chỉ trỏ tới đường dẫn đã có trong config/assets-manifest.json.
// - `kind` là loại hiện vật hiển thị trên nhãn (mục 15 Master Directive). Kho hiện chưa có hóa thạch thật quét từ mẫu,
//   nên mọi mục là mô hình: bản sao/mô hình hóa thạch, mô hình phục dựng, hoặc mô hình dấu vết.
// - DISPLAY SCALE (V2.0 §18): `size` (m, trục dài; `height: true` = chiều cao) là kích thước TRƯNG BÀY chọn riêng cho từng hiện vật,
//   `displayPrev` = giá trị trước V2.0 (cho báo cáo). Không phải dữ liệu khoa học và không ghi vào hồ sơ loài.
// - SCIENTIFIC SCALE: `species.size` khi `measure: true` (dữ liệu V5). Dùng cho so sánh người 1,80 m và ghi chú tỉ lệ tự động
//   (`scaleNote(id)`); `scaleNote` viết tay chỉ dùng khi không có số đo khoa học.
// - Các nhận định khoa học mới (EXTRA_SPECIES) là nội dung bản nháp: `review` đánh dấu chờ duyệt, không tự tạo nguồn trích dẫn.

export const KIND_LABEL = {
  cast: 'Mô hình hóa thạch (không phải mẫu thật)',
  skeleton: 'Mô hình bộ xương phục dựng',
  reconstruction: 'Mô hình phục dựng sinh vật',
  trace: 'Mô hình hóa thạch dấu vết',
  rock: 'Mô hình mẫu đá / địa tầng',
  bust: 'Mô hình hộp sọ và chân dung phục dựng (mô mềm là giả định)',
  tool: 'Mô hình công cụ đá',
  meteorite: 'Mẫu thiên thạch đại diện (không phải mảnh Chicxulub)',
  map: 'Mô hình bản đồ dòng thời gian',
  feature: 'Mô hình di tích khảo cổ (minh họa)',
};

/** slotId (id vị trí của V5) -> GLB trong kho. */
/** 12 hộp sọ tách từ hominin-skull.glb (tên lấy từ nhóm trong tệp nguồn). `hominin`: thuộc nhánh người (hominin) hay không —
 *  5 mẫu đầu là họ hàng xa hơn (cynodont, thú sơ khai, linh trưởng cổ, vượn cổ), có trong tệp gốc để so sánh. */
export const SKULLS = [
  ['thrinaxodon', 'Thrinaxodon', false],
  ['morganucodon', 'Morganucodon', false],
  ['notharctus', 'Notharctus', false],
  ['aegyptopithecus', 'Aegyptopithecus', false],
  ['proconsul', 'Proconsul', false],
  ['sahelanthropus-tchadensis', 'Sahelanthropus tchadensis', true],
  ['australopithecus-afarensis', 'Australopithecus afarensis', true],
  ['homo-habilis', 'Homo habilis', true],
  ['homo-erectus', 'Homo erectus', true],
  ['jebel-irhoud', 'Homo sapiens (Jebel Irhoud)', true],
  ['homo-neanderthalensis', 'Homo neanderthalensis', true],
  ['homo-sapiens', 'Homo sapiens', true],
];
/** Hộp sọ hiển thị trong từng loại tủ: phòng 11 = các hominin; tủ tròn sảnh = bộ ba so sánh nhỏ gọn. Thứ tự trái -> phải. */
export const SKULL_SETS = {
  'hominin-skull': {
    room: SKULLS.filter((k) => k[2]).map((k) => `skull-${k[0]}`),
    hall: ['skull-australopithecus-afarensis', 'skull-homo-erectus', 'skull-homo-sapiens'],
  },
};
/** Chiều dài (m) đo trên GLB dẫn xuất (assets-derived/derive-report.json, sizeMeters trục Z) — dùng để xếp hàng trong tủ trước khi nạp. */
const SKULL_LENGTH = { thrinaxodon: 0.088, morganucodon: 0.031, notharctus: 0.07, aegyptopithecus: 0.093, proconsul: 0.118, 'sahelanthropus-tchadensis': 0.161, 'australopithecus-afarensis': 0.159, 'homo-habilis': 0.173, 'homo-erectus': 0.21, 'jebel-irhoud': 0.207, 'homo-neanderthalensis': 0.229, 'homo-sapiens': 0.219 };
export const skullLen = (slotId) => SKULL_LENGTH[slotId.replace(/^skull-/, '')] || 0.2;
/** Hộp sọ quá nhỏ để nhìn trong tủ (realScale: mẫu rất nhỏ được phóng to và PHẢI ghi nhãn). Morganucodon dài 3,1 cm. */
export const SKULL_BOOST = {
  'skull-morganucodon': 3,
  // 08/12 (Nghia: "hộp sọ các loài linh trưởng còn quá nhỏ, tăng gấp 2,5 lần") — tủ phòng 10, nhãn ghi "mô hình phóng to ×2,5".
  'skull-notharctus': 2.5, 'skull-aegyptopithecus': 2.5, 'skull-proconsul': 2.5,
};
/** Hộp sọ không thuộc nhánh người: trưng bày ở phòng hợp niên đại (04/12, theo đề xuất điều phối):
 *  Thrinaxodon (cynodont, Tam Điệp sớm, sống sót qua ranh giới Permi–Tam Điệp) -> phòng 04; Morganucodon (thú sơ khai, Tam Điệp muộn) -> 05;
 *  Notharctus, Aegyptopithecus, Proconsul (linh trưởng / vượn Tân Sinh) -> 10. [nhãn tủ, danh sách slot]. */
export const SKULL_ROOM_CASES = {
  4: [['Hộp sọ Thrinaxodon', ['skull-thrinaxodon']]],
  5: [['Hộp sọ Morganucodon', ['skull-morganucodon']]],
  10: [['Hộp sọ linh trưởng cổ', ['skull-notharctus', 'skull-aegyptopithecus', 'skull-proconsul']]],
};
/** Tên hiển thị của một mục skull-* */
export const skullName = (slotId) => SKULLS.find((k) => `skull-${k[0]}` === slotId)?.[1] || null;

export const REPO_MODELS = {
  // Sảnh / studio so sánh
  'brachiosaurus-skeleton': { path: 'assets/skeletons/brachiosaurus-skeleton.glb', kind: 'skeleton' },
  'human-reference': { path: 'assets/models/human-reference.glb', kind: 'reconstruction', height: true, studioOnly: true },
  // 07/12: các GLB Nghia tải lên 04/12 trước đây chưa nạp (bản dẫn xuất Low/High cho tệp ≈ 4,8 triệu tam giác: npm run derive-assets).
  'timeline-map': { path: 'assets/exhibits/00/timeline-map.glb', kind: 'map' },
  'film-camera': { path: 'assets/architecture/film-camera.glb', kind: 'prop', prop: true },
  // 01 Cambri
  anomalocaris: { path: 'assets/exhibits/01/anomalocaris.glb', kind: 'reconstruction', size: 2.4, displayPrev: 1.2 },
  trilobite: { path: 'assets/exhibits/01/trilobite.glb', kind: 'cast', size: 1.4, displayPrev: 0.9 },
  hallucigenia: { path: 'assets/exhibits/01/hallucigenia.glb', kind: 'reconstruction', size: 1.2, displayPrev: 0.6 },
  opabinia: { path: 'assets/exhibits/01/opabinia.glb', kind: 'reconstruction', size: 1.4, displayPrev: 0.8 },
  'anomalocaris-fossil': { path: 'assets/exhibits/01/anomalocaris-fossil.glb', kind: 'cast' },
  'anomalocaris-wall-fossil': { path: 'assets/exhibits/01/anomalocaris-wall-fossil.glb', kind: 'cast', wall: true },
  'trilobite-wall-fossil': { path: 'assets/exhibits/01/trilobite-wall-fossil.glb', kind: 'cast', wall: true },
  // 02 Ordovic–Devon
  dunkleosteus: { path: 'assets/exhibits/02/dunkleosteus.glb', kind: 'reconstruction' },
  tiktaalik: { path: 'assets/exhibits/02/tiktaalik.glb', kind: 'reconstruction' },
  acanthostega: { path: 'assets/exhibits/02/acanthostega.glb', kind: 'reconstruction', size: 1.3, displayPrev: 0.6 },
  'dunkleosteus-fossil': { path: 'assets/exhibits/02/dunkleosteus-fossil.glb', kind: 'cast', size: 0.95, displayPrev: 0.62 },
  'dunkleosteus-skeleton': { path: 'assets/exhibits/02/dunkleosteus-skeleton.glb', kind: 'skeleton' },
  // 03 Than Đá
  arthropleura: { path: 'assets/exhibits/03/arthropleura.glb', kind: 'reconstruction', size: 2.6, displayPrev: 2 },
  meganeura: { path: 'assets/exhibits/03/meganeura.glb', kind: 'reconstruction', size: 1.4, displayPrev: 0.65, scaleNote: 'Phóng to ≈ ×2,3 (sải cánh tham chiếu 0,65 m)' },
  lepidodendron: { path: 'assets/exhibits/03/lepidodendron.glb', kind: 'reconstruction', height: true, size: 12, displayPrev: 4.2, scaleNote: 'Thu nhỏ (cây thật cao tới hàng chục mét)' },
  // V2.0 §19/§25: rừng Lepidodendron phía sau (cùng GLB, cache dùng chung) — bối cảnh rừng than đá, không phải hiện vật riêng.
  'lepidodendron-grove-a': { path: 'assets/exhibits/03/lepidodendron.glb', kind: 'reconstruction', height: true, size: 12, decor: 'lepidodendron', scaleNote: 'Bối cảnh rừng than đá (thu nhỏ)' },
  'lepidodendron-grove-b': { path: 'assets/exhibits/03/lepidodendron.glb', kind: 'reconstruction', height: true, size: 9.5, decor: 'lepidodendron', scaleNote: 'Bối cảnh rừng than đá (thu nhỏ)' },
  'fern-fossil': { path: 'assets/exhibits/03/fern-fossil.glb', kind: 'cast' },
  'coal-specimen': { path: 'assets/exhibits/03/coal-specimen.glb', kind: 'rock', size: 0.7, displayPrev: 0.5 },
  'lepidodendron-fossil': { path: 'assets/exhibits/03/lepidodendron-fossil.glb', kind: 'cast', size: 0.95, displayPrev: 0.62 },
  'arthropleura-wall-fossil': { path: 'assets/exhibits/03/arthropleura-wall-fossil.glb', kind: 'cast', wall: true },
  'meganeura-wall-fossil': { path: 'assets/exhibits/03/meganeura-wall-fossil.glb', kind: 'cast', wall: true },
  // 04 Permi
  'dimetrodon-skeleton': { path: 'assets/exhibits/04/dimetrodon-skeleton.glb', kind: 'skeleton' },
  dimetrodon: { path: 'assets/exhibits/04/dimetrodon.glb', kind: 'reconstruction' },
  lystrosaurus: { path: 'assets/exhibits/04/lystrosaurus.glb', kind: 'reconstruction', size: 1.5, displayPrev: 1 },
  edaphosaurus: { path: 'assets/exhibits/04/edaphosaurus.glb', kind: 'reconstruction' },
  inostrancevia: { path: 'assets/exhibits/04/inostrancevia.glb', kind: 'reconstruction' },
  'glossopteris-fossil': { path: 'assets/exhibits/04/glossopteris-fossil.glb', kind: 'cast' },
  // V2.0 §36: Nghia bổ sung 03/12 (textured, 4,67 triệu tam giác — giữ nguyên, không giảm polygon). Tủ kính phòng 04 + kỷ vật không gian 04.
  'dimetrodon-skull': { path: 'assets/rewards/04-dimetrodon-skull.glb', kind: 'cast', size: 0.9 },
  // 05 Tam Điệp
  'plateosaurus-skeleton': { path: 'assets/exhibits/05/plateosaurus-skeleton.glb', kind: 'skeleton' },
  plateosaurus: { path: 'assets/exhibits/05/plateosaurus.glb', kind: 'reconstruction' },
  coelophysis: { path: 'assets/exhibits/05/coelophysis.glb', kind: 'reconstruction' },
  'early-dino-track': { path: 'assets/exhibits/05/early-dino-track.glb', kind: 'trace', size: 1.0, displayPrev: 0.62 },
  // 06 Jura
  brachiosaurus: { path: 'assets/exhibits/06/brachiosaurus.glb', kind: 'reconstruction' },
  stegosaurus: { path: 'assets/exhibits/06/stegosaurus.glb', kind: 'reconstruction' },
  ceratosaurus: { path: 'assets/exhibits/06/ceratosaurus.glb', kind: 'reconstruction' },
  archaeopteryx: { path: 'assets/exhibits/06/archaeopteryx.glb', kind: 'reconstruction', size: 1.0, displayPrev: 0.5 },
  rhamphorhynchus: { path: 'assets/exhibits/06/rhamphorhynchus.glb', kind: 'reconstruction' },
  'archaeopteryx-fossil': { path: 'assets/exhibits/06/archaeopteryx-fossil.glb', kind: 'cast', size: 0.62,
    defect: 'Không có texture và UV (12/12 primitive), vật liệu specular-glossiness: hiển thị thành tấm trắng. Cần xuất lại; tủ để trống.' },
  // 07 Phấn Trắng
  'trex-skeleton': { path: 'assets/exhibits/07/trex-skeleton.glb', kind: 'skeleton' },
  trex: { path: 'assets/exhibits/07/trex.glb', kind: 'reconstruction' },
  triceratops: { path: 'assets/exhibits/07/triceratops.glb', kind: 'reconstruction' },
  ankylosaurus: { path: 'assets/exhibits/07/ankylosaurus.glb', kind: 'reconstruction' },
  pteranodon: { path: 'assets/exhibits/07/pteranodon.glb', kind: 'reconstruction' },
  quetzalcoatlus: { path: 'assets/exhibits/07/quetzalcoatlus.glb', kind: 'reconstruction' },
  'triceratops-skull': { path: 'assets/exhibits/07/triceratops-skull.glb', kind: 'cast' },
  'trex-tooth': { path: 'assets/exhibits/07/trex-tooth.glb', kind: 'cast', size: 0.62, displayPrev: 0.45, scaleNote: 'Phóng to (răng thật dài tới ≈ 30 cm kể cả chân răng)' },
  // 08 Đại dương
  'mosasaurus-skeleton': { path: 'assets/exhibits/08/mosasaurus-skeleton.glb', kind: 'skeleton' },
  ammonite: { path: 'assets/exhibits/08/ammonite.glb', kind: 'cast', size: 1.2, displayPrev: 0.9 },
  mosasaurus: { path: 'assets/exhibits/08/mosasaurus.glb', kind: 'reconstruction' },
  ichthyosaurus: { path: 'assets/exhibits/08/icthyosaurus.glb', kind: 'reconstruction' }, // tên tệp gốc viết "icthyosaurus", giữ nguyên
  plesiosaurus: { path: 'assets/exhibits/09/plesiosaurus.glb', kind: 'reconstruction' }, // tệp nằm trong 09/, loài thuộc phòng 08
  megalodon: { path: 'assets/exhibits/08/megalodon.glb', kind: 'reconstruction' },
  'megalodon-tooth': { path: 'assets/exhibits/08/megalodon-tooth.glb', kind: 'cast' },
  // 09 K–Pg
  meteorite: { path: 'assets/exhibits/09/meteorite.glb', kind: 'meteorite', size: 1.8, displayPrev: 1.0, scaleNote: 'Mô hình trưng bày, không theo kích thước một mẫu thật' },
  'kpg-layer': { path: 'assets/exhibits/09/kpg-layer.glb', kind: 'rock' },
  'dino-eggs': { path: 'assets/exhibits/09/dino-eggs.glb', kind: 'cast' },
  // 10 Kỷ Băng hà
  'mammoth-skeleton': { path: 'assets/exhibits/10/mammoth-skeleton.glb', kind: 'skeleton' },
  mammoth: { path: 'assets/exhibits/10/mammoth.glb', kind: 'reconstruction' },
  smilodon: { path: 'assets/exhibits/10/smilodon.glb', kind: 'reconstruction' },
  'woolly-rhino': { path: 'assets/exhibits/10/woolly-rhino.glb', kind: 'reconstruction' },
  megatherium: { path: 'assets/exhibits/10/megatherium.glb', kind: 'reconstruction' },
  'mammoth-tusk': { path: 'assets/exhibits/10/mammoth-tusk.glb', kind: 'cast', size: 2.2, displayPrev: 0.62, scaleNote: 'Thu nhỏ (ngà thật dài tới ≈ 4 m)' },
  // 11 Tiến hóa loài người
  'homo-erectus': { path: 'assets/exhibits/11/homo-erectus.glb', kind: 'reconstruction', height: true, size: 1.6 },
  'homo-sapiens': { path: 'assets/exhibits/11/homo-sapiens.glb', kind: 'reconstruction', height: true, size: 1.7 },
  'homo-erectus-bust': { path: 'assets/exhibits/11/homo-erectus-bust.glb', kind: 'bust', height: true, size: 0.62 },
  'homo-sapiens-bust': { path: 'assets/exhibits/11/homo-sapiens-bust.glb', kind: 'bust', height: true, size: 0.62 },
  // File nguồn là một DÃY 12 hộp sọ xếp hàng (đo 04/12). Giai đoạn 4 (04/12, Nghia): tách thành từng hộp sọ (bản dẫn xuất
  // assets-derived/<tier>/exhibits/11/skulls/*.glb, `npm run derive-skulls`), phủ màu hóa thạch, trưng bày KÍCH THƯỚC THẬT.
  // Mục 'hominin-skull' giữ làm id hồ sơ/tủ; mô hình hiển thị là các mục `skull-*` theo SKULL_SETS bên dưới.
  'hominin-skull': { path: 'assets/exhibits/11/hominin-skull.glb', kind: 'cast', size: 2.15, set: 'hominin-skull', scaleNote: 'Kích thước thật · so sánh hình thái, không phải chuỗi tổ tiên thẳng hàng' },
  ...Object.fromEntries(SKULLS.map(([id]) => [`skull-${id}`, { path: `assets/exhibits/11/skulls/${id}.glb`, kind: 'cast', native: true, derivedOnly: true }])),
  hearth: { path: 'assets/exhibits/11/hearth.glb', kind: 'feature' },
  'stone-tool': { path: 'assets/exhibits/11/stone-tool.glb', kind: 'tool', size: 0.42, displayPrev: 0.3, scaleNote: 'Phóng to để quan sát vết ghè' },
};

/**
 * Hiện vật mới (không có trong dữ liệu V5) — bổ sung vào danh sách loài khi chạy, để V5 tự xếp bệ/tủ theo cùng quy tắc.
 * `fossil: true` -> xếp vào tủ kính (fossilIds). Nội dung chờ duyệt khoa học; `source` để trống thay vì tự tạo trích dẫn.
 */
import { species as speciesList } from './species.js';
import { realScale } from './realScale.js';
import { realScaleNote, realSpec, zoneDisplayBoost, effectiveBoost } from '../scene/normalizeExhibit.js';

export const EXTRA_SPECIES = [
  { id: 'coal-specimen', name: 'Mẫu than đá', size: 0.5, measure: false, room: 3, fossil: true, source: '', review: true,
    fact: 'Than đá hình thành từ xác thực vật đầm lầy bị chôn vùi, nén chặt và biến đổi trong hàng triệu năm; phần lớn than kỷ Than Đá có nguồn gốc như vậy.' },
  { id: 'lepidodendron-fossil', name: 'Vỏ thân Lepidodendron', size: 0.6, measure: false, room: 3, fossil: true, source: '', review: true,
    fact: 'Vỏ thân cây vảy Lepidodendron có các sẹo lá hình thoi xếp xoắn. Đây là mô hình minh họa mẫu hóa thạch, không phải mẫu thật.' },
  { id: 'edaphosaurus', name: 'Edaphosaurus', size: 3.0, measure: true, room: 4, source: '', review: true,
    fact: 'Synapsid ăn thực vật có cánh buồm trên lưng, sống cuối kỷ Than Đá đến đầu kỷ Permi. Không phải khủng long; khác Dimetrodon về răng và chế độ ăn.' },
  { id: 'inostrancevia', name: 'Inostrancevia', size: 3.5, measure: true, room: 4, source: '', review: true,
    fact: 'Gorgonopsid săn mồi lớn cuối kỷ Permi. Thuộc nhóm synapsid, không phải khủng long; biến mất trong đại tuyệt chủng cuối Permi.' },
  { id: 'glossopteris-fossil', name: 'Lá Glossopteris', size: 0.5, measure: false, room: 4, fossil: true, source: '', review: true,
    fact: 'Glossopteris là thực vật có hạt phổ biến ở kỷ Permi. Hóa thạch lá của nó có mặt trên nhiều lục địa từng thuộc Gondwana, một bằng chứng cổ điển cho trôi dạt lục địa. Đây là mô hình, không phải mẫu thật.' },
  // 07/12: mục mới cho GLB tải lên 04/12. Nội dung bản nháp (review), số đo kèm nguồn trong realScale.js.
  { id: 'triceratops-skull', name: 'Hộp sọ Triceratops', size: 2, measure: true, room: 7, fossil: true, review: true,
    source: 'https://www.nhm.ac.uk/discover/dino-directory/triceratops.html',
    fact: 'Hộp sọ Triceratops với ba sừng, mỏ như mỏ vẹt và diềm xương lớn là một trong những hộp sọ lớn nhất của động vật trên cạn. Đây là mô hình, không phải mẫu thật.' },
  { id: 'megalodon-tooth', name: 'Răng Megalodon', size: 0.18, measure: true, room: 8, fossil: true, review: true,
    source: 'https://www.nhm.ac.uk/discover/megalodon--the-truth-about-the-largest-shark-that-ever-lived.html',
    fact: 'Tên megalodon nghĩa là "răng lớn": răng của loài cá mập này dài tới khoảng 18 cm. Phần lớn hiểu biết về megalodon đến từ răng và đốt sống hóa thạch vì bộ xương sụn hiếm khi hóa thạch. Đây là mô hình, không phải mẫu thật.' },
  { id: 'megatherium', name: 'Megatherium (lười đất khổng lồ)', size: 6, measure: true, room: 10, review: true,
    source: 'https://en.wikipedia.org/wiki/Megatherium',
    fact: 'Lười đất khổng lồ ở Nam Mỹ thời Pleistocen, dài khoảng 6 m, nặng ngang một con voi; có thể đứng trên hai chân sau để với lá cây. Họ hàng còn sống là các loài lười cây nhỏ.' },
  { id: 'hearth', name: 'Bếp lửa thời tiền sử', size: 1, measure: false, room: 11, fossil: true, review: true, source: '',
    fact: 'Mô hình minh họa một bếp lửa của người tiền sử. Dùng lửa có kiểm soát giúp nấu chín thức ăn, sưởi ấm và xua thú dữ, là một bước quan trọng trong tiến hóa loài người; niên đại bằng chứng sớm nhất vẫn đang được tranh luận.' },
  { id: 'archaeopteryx-fossil', name: 'Phiến đá Archaeopteryx', size: 0.6, measure: false, room: 6, fossil: true, source: '', review: true,
    fact: 'Mô hình phiến đá vôi kiểu Solnhofen (Đức, Jura muộn) với dấu lông vũ. Archaeopteryx là dạng chuyển tiếp mang cả đặc điểm bò sát và chim. Đây là mô hình, không phải mẫu thật.' },
];

/** Phòng 11: hai chân dung phục dựng đặt trên đế gỗ riêng (mục 5 Master Directive). Không dùng làm mẫu so sánh chiều cao. */
export const ROOM11_BUSTS = [
  { id: 'homo-erectus-bust', name: 'Homo erectus · hộp sọ và chân dung', species: 'homo-erectus' },
  { id: 'homo-sapiens-bust', name: 'Homo sapiens · hộp sọ và chân dung', species: 'homo-sapiens' },
];

/** Phòng có bộ xương thật trong kho cho bệ chính (V5 cũ gán cả phòng 02 nhưng kho chưa có dunkleosteus-skeleton). */
export const SKELETON_ROOMS = [2, 4, 5, 6, 7, 8, 10]; // 07/12: phòng 02 có bộ xương Dunkleosteus (GLB 04/12)

/**
 * Ghi chú tỉ lệ trên nhãn (V2.0 §18): ưu tiên ghi chú viết tay; nếu loài có số đo khoa học thì tính tỉ lệ trưng bày / thật.
 * Trả '' khi trưng bày gần đúng kích thước thật (±15 %).
 */
/**
 * 03/12 (Nghia) · Tỉ lệ thế giới: kiến trúc dựng theo mốc chân cửa phòng 3,0 m ≙ 2,2 m người thật, nên một mét "thật" trong phòng
 * trưng bày = WORLD_SCALE đơn vị cảnh. Hiện vật trong phòng (00 sảnh và Studio/PaleoDex không áp) nhân GALLERY_SCALE =
 * WORLD_SCALE × DISPLAY_GRANDEUR: đúng kích thước tương đối với cửa/người, rồi nhỉnh thêm 8 % cho hoành tráng.
 * `size` trong REPO_MODELS / species vẫn là mét thật (khoa học hoặc trưng bày), không đổi.
 */
export const WORLD_SCALE = 3.0 / 2.2;
export const DISPLAY_GRANDEUR = 1.08;
export const GALLERY_SCALE = WORLD_SCALE * DISPLAY_GRANDEUR;

export function scaleNote(id) {
  // Giai đoạn 4: hiện vật có trong realScale.js dùng chung realSize (kích thước thật / trưng bày ×N / mô hình phóng to ×N).
  if (realSpec(id)) return realScaleNote(id);
  const zb = zoneDisplayBoost(id);
  if (zb > 1) return `Mô hình phóng to ×${(Math.round(zb * 100) / 100).toLocaleString('vi-VN')} để trưng bày`;
  const m = REPO_MODELS[id]; if (!m) return '';
  if (m.scaleNote) return m.scaleNote;
  const sp = speciesList.find((x) => x.id === id);
  if (!m.size || !sp?.measure || !(sp.size > 0)) return '';
  const r = (m.size * DISPLAY_GRANDEUR) / sp.size, fmt = (v) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('vi-VN');
  const real = sp.size < 1 ? `${fmt(sp.size * 100)} cm` : `${fmt(sp.size)} m`;
  if (r > 1.15) return `Phóng to ≈ ×${fmt(r)} (dài tham chiếu ≈ ${real})`;
  if (r < 0.87) return `Thu nhỏ ≈ 1:${fmt(1 / r)} (dài tham chiếu ≈ ${real})`;
  return '';
}

/** V2.0 §25 · Sảnh 00: tủ kính tiêu bản tiêu biểu từ các phòng, đặt trước cột giữa hai cổng tương ứng (góc độ theo chiều kim
 *  đồng hồ từ cổng chính), xếp theo dòng thời gian quanh sảnh. Không thêm bộ xương lớn cạnh Brachiosaurus. */
export const HALL_VITRINES = [
  { id: 'trilobite', room: 1, angle: 45 },
  { id: 'early-dino-track', room: 5, angle: 135 },
  { id: 'ammonite', room: 8, angle: 225 },
  { id: 'hominin-skull', room: 11, angle: 315 },
];
export const HALL_VITRINE_RADIUS = 12.6;

/** Chỉ trả về mục dùng được; mục có `defect` (lỗi kỹ thuật đã ghi nhận) không nạp. */
export const repoModel = (id) => (REPO_MODELS[id] && !REPO_MODELS[id].defect ? REPO_MODELS[id] : null);
export const repoDefect = (id) => REPO_MODELS[id]?.defect || null;
export const kindLabel = (id) => KIND_LABEL[REPO_MODELS[id]?.kind] || null;

// ---------------------------------------------------------------------------------------------
// V2.0 mục 26: liên kết tài nguyên PaleoDex theo speciesId. Mô hình MẶC ĐỊNH là phục dựng sinh vật khi còn sống (nếu có),
// không phải GLB của hiện vật vừa bấm. Các chế độ khác chỉ hiện khi có tệp hợp lệ (không defect, không phải tài nguyên đã loại bỏ).
// Hiện vật địa chất/công cụ không thuộc một loài (thiên thạch, lớp K–Pg, than đá, công cụ đá, dấu chân…) dùng hồ sơ hiện vật
// của chính nó, KHÔNG gán speciesId giả.
// ---------------------------------------------------------------------------------------------
/** Liên kết bổ sung không suy ra được từ quy ước tên id (-skeleton, -fossil, -wall-fossil, -bust). */
const SPECIES_EXTRA = {
  trex: [['tooth', 'trex-tooth']],
  dimetrodon: [['skull', 'dimetrodon-skull']],
  'homo-erectus': [['skull', 'skull-homo-erectus']],
  'homo-sapiens': [['skull', 'skull-homo-sapiens']],
  mammoth: [['tusk', 'mammoth-tusk']],
  triceratops: [['skull', 'triceratops-skull']],
  megalodon: [['tooth', 'megalodon-tooth']],
  lepidodendron: [['fossil', 'lepidodendron-fossil']],
};
const MODE_LABEL = { life: 'Phục dựng sinh vật', skeleton: 'Bộ xương', fossil: 'Hóa thạch', wall: 'Hóa thạch phiến', tooth: 'Răng hóa thạch', tusk: 'Ngà', skull: 'Hộp sọ', bust: 'Chân dung', specimen: 'Mẫu vật' };
const MODE_ORDER = ['life', 'skeleton', 'fossil', 'wall', 'tooth', 'tusk', 'skull', 'bust', 'specimen'];
/** Loài trong hồ sơ (s: bản ghi species) -> danh sách chế độ quan sát có tài nguyên hợp lệ, phục dựng sống đứng đầu. */
/** 07/12: số đo hiển thị trong hồ sơ — một nguồn với PaleoDex 3D và "So sánh với người 1,80 m" (realScale trước, species.js sau),
 *  để hồ sơ không ghi 2,5 m trong khi khung so sánh và biển tên ghi 2,7 m. display: hệ số phóng trong phòng trưng bày (nếu có);
 *  roomBoost = ROOM_BOOST của phòng chứa hiện vật (truyền từ v5-app để tránh vòng import). */
export function referenceSize(s, roomBoost = 0) {
  if (!s) return null;
  const id = s.id === 'brachiosaurus-skeleton' ? 'brachiosaurus' : s.id;
  const rs = realScale[id];
  const size = rs ? rs.realSize : (s.measure && s.size > 0 ? s.size : null);
  if (!(size > 0)) return null;
  const word = rs?.axis === 'height' ? 'Chiều cao' : rs?.axis === 'wingspan' ? 'Sải cánh' : 'Chiều dài';
  const fmt = (v) => (v < 1 ? `${Math.round(v * 1000) / 10} cm` : `${Math.round(v * 100) / 100} m`).replace('.', ',');
  const b = roomBoost > 1 ? roomBoost : rs ? effectiveBoost(id) : 1;
  return { size, word, text: fmt(size), display: b > 1.001 ? `phóng to ×${String(Math.round(b * 100) / 100).replace('.', ',')} (${fmt(size * b)})` : '' };
}

/** 08/12 (Nghia: "tăng size Archaeopteryx trong không gian so sánh lên gấp 2"): mẫu quá nhỏ cạnh người 1,80 m được PHÓNG TO
 *  trong khung so sánh và LUÔN ghi nhãn "phóng to ×N" kèm kích thước thật (cùng nguyên tắc nhãn với phòng trưng bày). */
export const COMPARE_BOOST = { archaeopteryx: 2 };

/** Số đo có nguồn chỉ cho khung "So sánh với người 1,80 m" (mô hình phục dựng chưa có realScale). */
const COMPARE_SIZE = {
  // Wikipedia "Woolly mammoth" (lead): con đực cao vai 2,67–3,49 m; lấy 3 m (trong khoảng), đo đỉnh lưng-vai của mô hình.
  mammoth: { size: 3, axis: 'height', range: 'cao vai con đực 2,67–3,49 m' },
  // Smithsonian Human Origins, Homo erectus: "Height: Ranges from … 145 - 185 cm"; lấy 1,65 m (giữa khoảng).
  'homo-erectus': { size: 1.65, axis: 'height', range: 'cao 1,45–1,85 m' },
};

export function speciesModes(s) {
  if (!s) return [];
  const id = s.id === 'brachiosaurus-skeleton' ? 'brachiosaurus' : s.id;
  const out = [], add = (key, mid) => {
    const m = repoModel(mid); if (!m || out.some((o) => o.path === m.path)) return;
    // Giai đoạn 4: PaleoDex đọc chung realSize (realScale.js) khi có; nếu không, số đo khoa học trong species.js.
    // 08/12 (Nghia: "toàn bộ sinh vật phục dựng phải so sánh được với kích thước con người"): thêm sải cánh (thằn lằn bay,
    // côn trùng bay) và COMPARE_SIZE (số đo có nguồn, chỉ dùng cho khung so sánh, không đổi cỡ trưng bày trong phòng).
    const rs = realScale[mid] || realScale[id], cs = key === 'life' ? COMPARE_SIZE[id] : null;
    const body = key === 'life' || key === 'skeleton';
    const sci = body && rs ? { size: rs.realSize, axis: rs.axis === 'height' ? 'height' : rs.axis === 'wingspan' ? 'wingspan' : 'length', review: !!s.review }
      : body && s.measure && s.size > 0 ? { size: s.size, axis: m.height ? 'height' : 'length', review: !!s.review }
      : cs ? { size: cs.size, axis: cs.axis, range: cs.range, review: false } : null;
    if (sci && key === 'life' && COMPARE_BOOST[id] > 1) sci.boost = COMPARE_BOOST[id];
    out.push({ key, label: MODE_LABEL[key], id: mid, path: m.path, kind: KIND_LABEL[m.kind], scientific: sci, speciesName: s.name });
  };
  const own = REPO_MODELS[id];
  if (own && own.kind === 'reconstruction' && !own.studioOnly) add('life', id);
  add('skeleton', `${id}-skeleton`);
  add('fossil', `${id}-fossil`);
  add('wall', `${id}-wall-fossil`);
  for (const [k, mid] of SPECIES_EXTRA[id] || []) add(k, mid);
  add('bust', `${id}-bust`);
  if (own && own.kind !== 'reconstruction' && !own.studioOnly) add(own.kind === 'cast' ? 'fossil' : 'specimen', id); // hồ sơ hiện vật: chính mô hình của nó
  return out.sort((a, b) => MODE_ORDER.indexOf(a.key) - MODE_ORDER.indexOf(b.key));
}

// ---------------------------------------------------------------------------------------------
// Master Directive V2.1 · WP-A01/A02 — PILOT phòng 07 (chờ Nghia nghiệm thu, CHƯA nhân rộng).
// Display Scale bổ sung (`boost`) nhân ĐÚNG MỘT LẦN trên kích thước trưng bày hiện tại (§19: size × GALLERY_SCALE), chỉ cho hiện vật
// phục dựng trung tâm của phòng pilot. Không đổi `size` khoa học, không truyền sang PaleoDex/Studio, không áp cho sảnh,
// tủ kính, hóa thạch nhỏ, nội thất, hàng rào hay người tham chiếu.
// Hoàn nguyên: đặt `enabled: false` (hoặc mở URL `?pilot=0`). Thử nghiệm QA: `?boost=2.0|2.25|2.5`.
// ---------------------------------------------------------------------------------------------
export const DIORAMA_PILOT = {
  enabled: true,
  room: 7,
  livingId: 'trex',            // phục dựng → Habitat Diorama ở vị trí trung tâm
  skeletonId: 'trex-skeleton', // bộ xương → Scientific Specimen (bệ cổ điển) ở vị trí bên
  boost: 2.0,                  // đề xuất sau thử nghiệm ×2,0 / ×2,25 / ×2,5 (xem IMPLEMENTATION-REPORT §20)
  candidates: [2.0, 2.25, 2.5],
  heightRatio: 0.295,          // cao/dài của trex.glb đo bằng glTF-Transform (154,154 / 522,878) — để đặt đèn trước khi GLB tải xong
  palette: 'cretaceous-laramidia',
  // Thứ tự vị trí bên (trái z1, phải z1, trái z10, phải z10, góc cửa trái, góc cửa phải). Đầu T. rex hướng +x (phải):
  // phía phải hàng z1 chỉ đặt hiện vật THẤP (Ankylosaurus) để đường nhìn tới đầu không bị che; bộ xương ở phía đuôi.
  order: ['trex-skeleton', 'ankylosaurus', 'pteranodon', 'triceratops', 'quetzalcoatlus'],
};
/** Khoảng lùi hàng rào quanh tiểu cảnh và khoảng an toàn va chạm (mét thật, nhân WORLD_SCALE khi dựng). */
export const STANCHION_OFFSET_M = 0.7;
export const VISITOR_CLEARANCE_M = 0.3;

const qp = () => { try { return new URLSearchParams(globalThis.location?.search || ''); } catch { return new URLSearchParams(); } };
/** Cấu hình pilot cho phòng hiện hành, hoặc null. URL chỉ dùng cho QA so sánh, không lưu. */
export function pilotConfig(zone) {
  const q = qp();
  if (!DIORAMA_PILOT.enabled || zone !== DIORAMA_PILOT.room || q.get('pilot') === '0') return null;
  const b = parseFloat(q.get('boost'));
  // Giai đoạn 4 (04/12): T. rex có trong realScale -> kích thước do normalizeExhibit quyết định (chế độ trưng bày); bỏ boost ×2,0.
  const base = realScale[DIORAMA_PILOT.livingId] ? 1 : DIORAMA_PILOT.boost;
  return { ...DIORAMA_PILOT, boost: b >= 1 && b <= 3 ? b : base };
}
/** Ghi chú tỉ lệ cho hiện vật pilot: so kích thước trưng bày với kích thước khoa học (size thật × DISPLAY_GRANDEUR × boost). */
export function pilotScaleNote(sizeM, boost) {
  const r = DISPLAY_GRANDEUR * boost, f = (v) => (Math.round(v * 10) / 10).toLocaleString('vi-VN');
  return `Mô hình trưng bày phóng to ≈ ×${f(r)} (dài thật ≈ ${f(sizeM)} m)`;
}
/** QA: FOV dọc thử nghiệm (?fov=50..70); null = giữ mặc định 68°. */
export function qaFov() { const v = parseFloat(qp().get('fov')); return v >= 40 && v <= 75 ? v : null; }

/**
 * 05/12 · Hóa thạch treo tường dạng ảnh (.webp) — cách hiển thị Nghia duyệt 03/12 (tấm phẳng trong tủ kính treo tường,
 * khung dùng chung). Dùng khi ô `<loài>-wall-fossil` chưa có GLB. Đường dẫn lấy đúng tên file trong repo.
 */
export const WALL_IMAGES = {
  'dunkleosteus-wall-fossil': 'assets/exhibits/02/dunkleosteus-wall-fossil.webp',
  'tiktaalik-wall-fossil': 'assets/exhibits/02/tiktaalik-wall-fossil.webp',
  'dimetrodon-wall-fossil': 'assets/exhibits/04/dimetrodon-wall-fossil.webp',
  'lystrosaurus-wall-fossil': 'assets/exhibits/04/lystrosaurus-wall-fossil.webp',
  'coelophysis-wall-fossil': 'assets/exhibits/05/coelophysis-wall-fossil.webp',
  'plateosaurus-wall-fossil': 'assets/exhibits/05/plateosaurus-wall-fossil.webp',
  'brachiosaurus-wall-fossil': 'assets/exhibits/06/brachiosaurus-wall-fossil.webp',
  'stegosaurus-wall-fossil': 'assets/exhibits/06/stegosaurus-wall-fossil.webp',
  'trex-wall-fossil': 'assets/exhibits/07/trex-wall-fossil.webp',
  'triceratops-wall-fossil': 'assets/exhibits/07/triceratops-wall-fossil.webp',
  'ammonite-wall-fossil': 'assets/exhibits/08/ammonite-wall-fossil.webp',
  'mosasaurus-wall-fossil': 'assets/exhibits/08/mosasaurus-wall-fossil.webp',
  'meteorite-wall-fossil': 'assets/exhibits/09/meteorite-wall-fossil.webp',
  'mammoth-wall-fossil': 'assets/exhibits/10/mammoth-wall-fossil.webp',
  'smilodon-wall-fossil': 'assets/exhibits/10/smilodon-wall-fossil.webp',
  'homo-erectus-wall-fossil': 'assets/exhibits/11/homo-erectus-wall.webp',
};
