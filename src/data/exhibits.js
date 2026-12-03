// Phase 2 · WP-C (02/12/2026): danh mục hiện vật có GLB thật trong kho, nối vào các vị trí (modelSlots) mà V5 dựng sẵn.
// - Không đoán theo basename: mỗi vị trí chỉ trỏ tới đường dẫn đã có trong config/assets-manifest.json.
// - `kind` là loại hiện vật hiển thị trên nhãn (mục 15 Master Directive). Kho hiện chưa có hóa thạch thật quét từ mẫu,
//   nên mọi mục là mô hình: bản sao/mô hình hóa thạch, mô hình phục dựng, hoặc mô hình dấu vết.
// - `size` (m) ghi đè kích thước trưng bày của V5 khi cần; `height: true` chuẩn hóa theo chiều cao (người, cây, tượng bán thân);
//   `scaleNote` ghi tỉ lệ khi hiện vật được phóng to so với kích thước thật.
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
};

/** slotId (id vị trí của V5) -> GLB trong kho. */
export const REPO_MODELS = {
  // Sảnh / studio so sánh
  'brachiosaurus-skeleton': { path: 'assets/skeletons/brachiosaurus-skeleton.glb', kind: 'skeleton' },
  'human-reference': { path: 'assets/models/human-reference.glb', kind: 'reconstruction', height: true, studioOnly: true },
  // 01 Cambri
  anomalocaris: { path: 'assets/exhibits/01/anomalocaris.glb', kind: 'reconstruction', size: 1.2, scaleNote: 'Phóng to để quan sát' },
  trilobite: { path: 'assets/exhibits/01/trilobite.glb', kind: 'cast', size: 0.9, scaleNote: 'Phóng to để quan sát' },
  hallucigenia: { path: 'assets/exhibits/01/hallucigenia.glb', kind: 'reconstruction', size: 0.6, scaleNote: 'Phóng to ≈ ×17 (dài thật ≈ 3,5 cm)' },
  opabinia: { path: 'assets/exhibits/01/opabinia.glb', kind: 'reconstruction', size: 0.8, scaleNote: 'Phóng to ≈ ×11 (dài thật ≈ 7 cm)' },
  'anomalocaris-fossil': { path: 'assets/exhibits/01/anomalocaris-fossil.glb', kind: 'cast' },
  'anomalocaris-wall-fossil': { path: 'assets/exhibits/01/anomalocaris-wall-fossil.glb', kind: 'cast', wall: true },
  'trilobite-wall-fossil': { path: 'assets/exhibits/01/trilobite-wall-fossil.glb', kind: 'cast', wall: true },
  // 02 Ordovic–Devon
  dunkleosteus: { path: 'assets/exhibits/02/dunkleosteus.glb', kind: 'reconstruction' },
  tiktaalik: { path: 'assets/exhibits/02/tiktaalik.glb', kind: 'reconstruction' },
  acanthostega: { path: 'assets/exhibits/02/acanthostega.glb', kind: 'reconstruction' },
  'dunkleosteus-fossil': { path: 'assets/exhibits/02/dunkleosteus-fossil.glb', kind: 'cast', size: 0.62 },
  // 03 Than Đá
  arthropleura: { path: 'assets/exhibits/03/arthropleura.glb', kind: 'reconstruction' },
  meganeura: { path: 'assets/exhibits/03/meganeura.glb', kind: 'reconstruction' },
  lepidodendron: { path: 'assets/exhibits/03/lepidodendron.glb', kind: 'reconstruction', height: true, size: 4.2, scaleNote: 'Thu nhỏ (cây thật cao tới hàng chục mét)' },
  'fern-fossil': { path: 'assets/exhibits/03/fern-fossil.glb', kind: 'cast' },
  'coal-specimen': { path: 'assets/exhibits/03/coal-specimen.glb', kind: 'rock' },
  'lepidodendron-fossil': { path: 'assets/exhibits/03/lepidodendron-fossil.glb', kind: 'cast', size: 0.62 },
  'arthropleura-wall-fossil': { path: 'assets/exhibits/03/arthropleura-wall-fossil.glb', kind: 'cast', wall: true },
  'meganeura-wall-fossil': { path: 'assets/exhibits/03/meganeura-wall-fossil.glb', kind: 'cast', wall: true },
  // 04 Permi
  'dimetrodon-skeleton': { path: 'assets/exhibits/04/dimetrodon-skeleton.glb', kind: 'skeleton' },
  dimetrodon: { path: 'assets/exhibits/04/dimetrodon.glb', kind: 'reconstruction' },
  lystrosaurus: { path: 'assets/exhibits/04/lystrosaurus.glb', kind: 'reconstruction' },
  edaphosaurus: { path: 'assets/exhibits/04/edaphosaurus.glb', kind: 'reconstruction' },
  inostrancevia: { path: 'assets/exhibits/04/inostrancevia.glb', kind: 'reconstruction' },
  'glossopteris-fossil': { path: 'assets/exhibits/04/glossopteris-fossil.glb', kind: 'cast' },
  // 05 Tam Điệp
  'plateosaurus-skeleton': { path: 'assets/exhibits/05/plateosaurus-skeleton.glb', kind: 'skeleton' },
  plateosaurus: { path: 'assets/exhibits/05/plateosaurus.glb', kind: 'reconstruction' },
  coelophysis: { path: 'assets/exhibits/05/coelophysis.glb', kind: 'reconstruction' },
  'early-dino-track': { path: 'assets/exhibits/05/early-dino-track.glb', kind: 'trace', size: 0.62 },
  // 06 Jura
  brachiosaurus: { path: 'assets/exhibits/06/brachiosaurus.glb', kind: 'reconstruction' },
  stegosaurus: { path: 'assets/exhibits/06/stegosaurus.glb', kind: 'reconstruction' },
  ceratosaurus: { path: 'assets/exhibits/06/ceratosaurus.glb', kind: 'reconstruction' },
  archaeopteryx: { path: 'assets/exhibits/06/archaeopteryx.glb', kind: 'reconstruction' },
  'archaeopteryx-fossil': { path: 'assets/exhibits/06/archaeopteryx-fossil.glb', kind: 'cast', size: 0.62,
    defect: 'Không có texture và UV (12/12 primitive), vật liệu specular-glossiness: hiển thị thành tấm trắng. Cần xuất lại; tủ để trống.' },
  // 07 Phấn Trắng
  'trex-skeleton': { path: 'assets/exhibits/07/trex-skeleton.glb', kind: 'skeleton' },
  trex: { path: 'assets/exhibits/07/trex.glb', kind: 'reconstruction' },
  triceratops: { path: 'assets/exhibits/07/triceratops.glb', kind: 'reconstruction' },
  ankylosaurus: { path: 'assets/exhibits/07/ankylosaurus.glb', kind: 'reconstruction' },
  'trex-tooth': { path: 'assets/exhibits/07/trex-tooth.glb', kind: 'cast', size: 0.45, scaleNote: 'Phóng to (răng thật dài tới ≈ 30 cm kể cả chân răng)' },
  // 08 Đại dương
  'mosasaurus-skeleton': { path: 'assets/exhibits/08/mosasaurus-skeleton.glb', kind: 'skeleton' },
  ammonite: { path: 'assets/exhibits/08/ammonite.glb', kind: 'cast', size: 0.9 },
  // 09 K–Pg
  meteorite: { path: 'assets/exhibits/09/meteorite.glb', kind: 'meteorite', size: 1.0 },
  'kpg-layer': { path: 'assets/exhibits/09/kpg-layer.glb', kind: 'rock' },
  // 10 Kỷ Băng hà
  'mammoth-skeleton': { path: 'assets/exhibits/10/mammoth-skeleton.glb', kind: 'skeleton' },
  mammoth: { path: 'assets/exhibits/10/mammoth.glb', kind: 'reconstruction' },
  'mammoth-tusk': { path: 'assets/exhibits/10/mammoth-tusk.glb', kind: 'cast', size: 0.62, scaleNote: 'Thu nhỏ (ngà thật dài tới ≈ 4 m)' },
  // 11 Tiến hóa loài người
  'homo-erectus': { path: 'assets/exhibits/11/homo-erectus.glb', kind: 'reconstruction', height: true, size: 1.6 },
  'homo-sapiens': { path: 'assets/exhibits/11/homo-sapiens.glb', kind: 'reconstruction', height: true, size: 1.7 },
  'homo-erectus-bust': { path: 'assets/exhibits/11/homo-erectus-bust.glb', kind: 'bust', height: true, size: 0.62 },
  'homo-sapiens-bust': { path: 'assets/exhibits/11/homo-sapiens-bust.glb', kind: 'bust', height: true, size: 0.62 },
  // File là một DÃY 11 hộp sọ xếp theo kích thước (đo 02/12), không phải một hộp sọ: trưng bày trải dài trong tủ, nhãn nói rõ không phải dòng dõi thẳng.
  'hominin-skull': { path: 'assets/exhibits/11/hominin-skull.glb', kind: 'cast', size: 2.15, scaleNote: 'Dãy hộp sọ để so sánh hình thái, không phải chuỗi tổ tiên thẳng hàng' },
  'stone-tool': { path: 'assets/exhibits/11/stone-tool.glb', kind: 'tool', size: 0.3 },
};

/**
 * Hiện vật mới (không có trong dữ liệu V5) — bổ sung vào danh sách loài khi chạy, để V5 tự xếp bệ/tủ theo cùng quy tắc.
 * `fossil: true` -> xếp vào tủ kính (fossilIds). Nội dung chờ duyệt khoa học; `source` để trống thay vì tự tạo trích dẫn.
 */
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
  { id: 'archaeopteryx-fossil', name: 'Phiến đá Archaeopteryx', size: 0.6, measure: false, room: 6, fossil: true, source: '', review: true,
    fact: 'Mô hình phiến đá vôi kiểu Solnhofen (Đức, Jura muộn) với dấu lông vũ. Archaeopteryx là dạng chuyển tiếp mang cả đặc điểm bò sát và chim. Đây là mô hình, không phải mẫu thật.' },
];

/** Phòng 11: hai chân dung phục dựng đặt trên đế gỗ riêng (mục 5 Master Directive). Không dùng làm mẫu so sánh chiều cao. */
export const ROOM11_BUSTS = [
  { id: 'homo-erectus-bust', name: 'Homo erectus · hộp sọ và chân dung', species: 'homo-erectus' },
  { id: 'homo-sapiens-bust', name: 'Homo sapiens · hộp sọ và chân dung', species: 'homo-sapiens' },
];

/** Phòng có bộ xương thật trong kho cho bệ chính (V5 cũ gán cả phòng 02 nhưng kho chưa có dunkleosteus-skeleton). */
export const SKELETON_ROOMS = [4, 5, 6, 7, 8, 10];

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
  'homo-erectus': [['skull', 'hominin-skull']],
  'homo-sapiens': [['skull', 'hominin-skull']],
  mammoth: [['tusk', 'mammoth-tusk']],
  lepidodendron: [['fossil', 'lepidodendron-fossil']],
};
const MODE_LABEL = { life: 'Phục dựng sinh vật', skeleton: 'Bộ xương', fossil: 'Hóa thạch', wall: 'Hóa thạch phiến', tooth: 'Răng hóa thạch', tusk: 'Ngà', skull: 'Hộp sọ', bust: 'Chân dung', specimen: 'Mẫu vật' };
const MODE_ORDER = ['life', 'skeleton', 'fossil', 'wall', 'tooth', 'tusk', 'skull', 'bust', 'specimen'];
/** Loài trong hồ sơ (s: bản ghi species) -> danh sách chế độ quan sát có tài nguyên hợp lệ, phục dựng sống đứng đầu. */
export function speciesModes(s) {
  if (!s) return [];
  const id = s.id === 'brachiosaurus-skeleton' ? 'brachiosaurus' : s.id;
  const out = [], add = (key, mid) => {
    const m = repoModel(mid); if (!m || out.some((o) => o.path === m.path)) return;
    const sci = (key === 'life' || key === 'skeleton') && s.measure && s.size > 0 ? { size: s.size, axis: m.height ? 'height' : 'length', review: !!s.review } : null;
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
