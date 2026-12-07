// src/data/realScale.js
// Kích thước thật + cách trưng bày cho từng hiện vật (đơn vị: mét).
// Dùng cùng species.js theo `id`. Mọi chỗ đặt mô hình vào cảnh phải đọc file này,
// KHÔNG nhân thêm hệ số "phóng to" nào khác.
//
// axis  : trục dùng để đo realSize
//         'length'   = dài mũi → đuôi (theo bounding box ngang lớn nhất)
//         'height'   = cao từ đáy tới điểm cao nhất
//         'wingspan' = sải cánh
// boost : hệ số hiển thị. 1.0 = đúng thật.
//         Khủng long lớn được nhỉnh hơn 8–10% cho "hoành tráng", vẫn nằm trong
//         biên độ kích thước giữa các mẫu vật thật (ví dụ T. rex 12,3–13 m).
//         Hóa thạch rất nhỏ được phóng to và PHẢI hiện nhãn "Mô hình phóng to ×N".
// pose  : standing | lying-flat | on-easel | in-case | mounted
// mount : armature (khung thép cho bộ xương) | plinth | cradle (đế mica ôm) |
//         easel (giá nghiêng) | pin (chốt trên đế) | twin-cradle (2 giá chữ U) | none
// maxHeight : (tùy chọn) chặn chiều cao khi mô hình có tỷ lệ sai, ví dụ cổ dựng quá thẳng.

export const BIG_ANIMAL_BOOST = 1.1; // "nhỉnh hơn một chút"; đặt 1.0 để đúng tuyệt đối

export const realScale = {
  // ── 00 Sảnh ───────────────────────────────────────────────
  'brachiosaurus-skeleton': { axis: 'length', realSize: 22, boost: 1.0, pose: 'mounted', mount: 'armature',
    note: '04/12/2026 (Nghia): dài đúng 22 m, giữ tư thế cổ dựng của GLB nên cao ≈ 22 m; bỏ chặn maxHeight 13,3 m. Mẫu Berlin cao ≈ 13 m.' },
  'timeline-map':  { axis: 'length', realSize: 1.2, boost: 1.0, pose: 'in-case', mount: 'easel' },

  // ── 01 Cambri ─────────────────────────────────────────────
  'trilobite':     { axis: 'length', realSize: 0.09,  boost: 1.0, pose: 'lying-flat', mount: 'cradle', note: '05/12: 20 cm -> 9 cm theo Olenoides serratus (Burgess Shale, tới 9 cm), Nghia duyệt' },
  'anomalocaris':  { axis: 'length', realSize: 0.38,  boost: 1.0, pose: 'mounted',    mount: 'pin' },
  'hallucigenia':  { axis: 'length', realSize: 0.035, boost: 6,   pose: 'mounted',    mount: 'pin', label: 'Mô hình phóng to ×6' },
  'opabinia':      { axis: 'length', realSize: 0.07,  boost: 4,   pose: 'mounted',    mount: 'pin', label: 'Mô hình phóng to ×4' },

  // ── 02 Lên cạn ────────────────────────────────────────────
  'tiktaalik':     { axis: 'length', realSize: 2.7,  boost: 1.0, pose: 'standing', mount: 'plinth' },
  'acanthostega':  { axis: 'length', realSize: 0.6,  boost: 1.0, pose: 'standing', mount: 'plinth' },
  'dunkleosteus':  { axis: 'length', realSize: 6,    boost: 1.0, pose: 'mounted',  mount: 'armature', note: 'Cần xác minh: data đang để 1 m (chưa đo).' },

  // ── 03 Than Đá ────────────────────────────────────────────
  'meganeura':     { axis: 'wingspan', realSize: 0.70, boost: 1.0, pose: 'mounted', mount: 'pin', note: 'Đang chỉ 3 cm trong cảnh.' },
  'arthropleura':  { axis: 'length', realSize: 2.6,  boost: 1.0, pose: 'standing', mount: 'plinth' },
  'coal-specimen': { axis: 'length', realSize: 0.3,  boost: 1.0, pose: 'in-case', mount: 'cradle' },
  'lepidodendron-fossil': { axis: 'length', realSize: 0.6, boost: 1.0, pose: 'on-easel', mount: 'easel', note: 'Đang dựng đứng và lơ lửng 26 cm.' },
  'fern-fossil':   { axis: 'length', realSize: 0.3,  boost: 1.0, pose: 'on-easel', mount: 'easel' },

  // ── 04 Permi ──────────────────────────────────────────────
  'dimetrodon':    { axis: 'length', realSize: 3.5,  boost: 1.0, pose: 'standing', mount: 'plinth' },
  'dimetrodon-skeleton': { axis: 'length', realSize: 3.5, boost: 1.0, pose: 'mounted', mount: 'armature' },
  'edaphosaurus':  { axis: 'length', realSize: 3.0,  boost: 1.0, pose: 'standing', mount: 'plinth' },
  'inostrancevia': { axis: 'length', realSize: 3.5,  boost: 1.0, pose: 'standing', mount: 'plinth' },
  'lystrosaurus':  { axis: 'length', realSize: 1.0,  boost: 1.0, pose: 'standing', mount: 'plinth', note: 'Đang chỉ 2 cm và lơ lửng 63 cm.' },
  'glossopteris-fossil': { axis: 'length', realSize: 0.25, boost: 1.0, pose: 'on-easel', mount: 'easel', note: 'Đang dựng thẳng 90°.' },

  // ── 05 Tam Điệp ───────────────────────────────────────────
  'coelophysis':   { axis: 'length', realSize: 3.0, boost: 1.0, pose: 'standing', mount: 'plinth' },
  'plateosaurus':  { axis: 'length', realSize: 7.0, boost: 1.0, pose: 'standing', mount: 'plinth', note: 'Đang đứng sai trục (cao 10 m), không có mặt đỡ.' },
  'plateosaurus-skeleton': { axis: 'length', realSize: 7.0, boost: 1.0, pose: 'mounted', mount: 'armature', note: 'Đang lơ lửng 1,2 m.' },
  'early-dino-track': { axis: 'length', realSize: 0.35, boost: 1.0, pose: 'lying-flat', mount: 'cradle' },

  // ── 06 Jura ───────────────────────────────────────────────
  'brachiosaurus': { axis: 'length', realSize: 21,  maxHeight: 13, boost: BIG_ANIMAL_BOOST, pose: 'standing', mount: 'plinth' },
  'stegosaurus':   { axis: 'length', realSize: 9,   boost: BIG_ANIMAL_BOOST, pose: 'standing', mount: 'plinth' },
  'ceratosaurus':  { axis: 'length', realSize: 6,   boost: BIG_ANIMAL_BOOST, pose: 'standing', mount: 'plinth' },
  'archaeopteryx': { axis: 'length', realSize: 0.5, boost: 1.0, pose: 'mounted', mount: 'pin' },
  'archaeopteryx-fossil': { axis: 'length', realSize: 0.5, boost: 1.0, pose: 'on-easel', mount: 'easel' },
  'rhamphorhynchus': { axis: 'wingspan', realSize: 1.8, boost: 1.0, pose: 'mounted', mount: 'pin' },

  // ── 07 Phấn Trắng ─────────────────────────────────────────
  'trex':          { axis: 'length', realSize: 12.3, boost: BIG_ANIMAL_BOOST, pose: 'standing', mount: 'plinth', note: 'Có một mô hình dài 34 m ở phòng 07 cần xác định.' },
  'trex-skeleton': { axis: 'length', realSize: 12.3, boost: BIG_ANIMAL_BOOST, pose: 'mounted', mount: 'armature', note: 'Tách khỏi T. rex phục dựng, không cho giao nhau.' },
  'triceratops':   { axis: 'length', realSize: 8.5,  boost: BIG_ANIMAL_BOOST, pose: 'standing', mount: 'plinth' },
  'ankylosaurus':  { axis: 'length', realSize: 7,    boost: BIG_ANIMAL_BOOST, pose: 'standing', mount: 'plinth', note: 'Đang chìm 2,1 m dưới sàn và bị nhân đôi.' },
  // 07/12: số đo cho GLB mới (nguồn ghi kèm, chờ người phụ trách nội dung duyệt)
  'pteranodon':    { axis: 'wingspan', realSize: 6, boost: 1.0, pose: 'mounted', mount: 'pin', note: 'AMNH: sải cánh tới ≈ 6 m (P. longiceps). https://www.amnh.org/explore/ology/ology-cards/358-pteranodon-longiceps' },
  'quetzalcoatlus': { axis: 'wingspan', realSize: 10, boost: 1.0, pose: 'mounted', mount: 'pin', note: 'Britannica: Q. northropi sải cánh tới 11 m; ước tính phổ biến 10–11 m. https://www.britannica.com/animal/Quetzalcoatlus' },
  'triceratops-skull': { axis: 'length', realSize: 2.0, boost: 1.0, pose: 'mounted', mount: 'cradle', note: 'Hộp sọ trưởng thành dài ≈ 2 m (mẫu lớn nhất tới ≈ 2,5 m). NHM: một trong những hộp sọ lớn nhất của động vật trên cạn.' },
  'trex-tooth':    { axis: 'length', realSize: 0.30, boost: 1.0, pose: 'in-case', mount: 'pin', note: 'Đang dài 0,91 m, nghiêng 58°.' },

  // ── 08 Đại dương ──────────────────────────────────────────
  'ammonite':      { axis: 'length', realSize: 0.3, boost: 1.0, pose: 'in-case', mount: 'cradle', note: 'Đang 1,77 m, nghiêng 33°. Nếu là loài khổng lồ thì ghi rõ trên nhãn.' },
  'mosasaurus':    { axis: 'length', realSize: 12,  boost: BIG_ANIMAL_BOOST, pose: 'mounted', mount: 'armature' },
  'ichthyosaurus': { axis: 'length', realSize: 2,   boost: 1.0, pose: 'mounted', mount: 'armature' },
  'plesiosaurus':  { axis: 'length', realSize: 3.5, boost: 1.0, pose: 'mounted', mount: 'armature' },
  'megalodon':     { axis: 'length', realSize: 15, boost: 1.0, pose: 'mounted', mount: 'armature', note: 'NHM: ước tính 15–18 m; lấy mức thận trọng 15 m. https://www.nhm.ac.uk/discover/megalodon--the-truth-about-the-largest-shark-that-ever-lived.html' },
  'megalodon-tooth': { axis: 'length', realSize: 0.18, boost: 1.0, pose: 'mounted', mount: 'pin', note: 'NHM: răng dài tới 18 cm.' },

  // ── 10 Thú có vú ──────────────────────────────────────────
  'smilodon':      { axis: 'length', realSize: 1.75, boost: 1.0, pose: 'standing', mount: 'plinth', note: 'S. fatalis dài ≈ 1,75 m (mõm–mông), vai cao ≈ 1 m. San Diego Zoo Wildlife Alliance fact sheet.' },
  'woolly-rhino':  { axis: 'length', realSize: 3.5, boost: 1.0, pose: 'standing', mount: 'plinth', note: 'Dài 3,0–3,8 m, vai cao ≈ 2 m (New World Encyclopedia / IRF); lấy 3,5 m.' },
  'megatherium':   { axis: 'length', realSize: 6, boost: 1.0, pose: 'standing', mount: 'plinth', note: 'M. americanum dài ≈ 6 m. https://en.wikipedia.org/wiki/Megatherium' },
  'mammoth-tusk':  { axis: 'length', realSize: 2.6, boost: 1.0, pose: 'in-case', mount: 'twin-cradle', note: 'Đang 1,33 m, lơ lửng 31 cm, nghiêng 47°.' },

  // ── 11 Con người ──────────────────────────────────────────
  'hominin-skull': { axis: 'length', realSize: 0.2,  boost: 1.0, pose: 'in-case', mount: 'cradle', note: '04/12: GLB gốc là dãy 12 hộp sọ; đã tách thành từng hộp sọ (skull-* trong exhibits.js), mỗi hộp sọ kích thước thật theo GLB dẫn xuất.' },
  'hearth':        { axis: 'length', realSize: 1.0, boost: 1.0, pose: 'mounted', mount: 'cradle', note: 'Mô hình minh họa bếp lửa, đường kính ≈ 1 m (không phải số đo một di chỉ cụ thể).' },
  'stone-tool':    { axis: 'length', realSize: 0.18, boost: 1.0, pose: 'lying-flat', mount: 'cradle', note: 'Đang dựng đứng 78°.' },
};

// Các id còn size = 1 và measure = false trong species.js (dunkleosteus, megalodon,
// meteorite, mammoth, smilodon, woolly-rhino, homo-erectus, homo-sapiens, pteranodon,
// quetzalcoatlus…) cần người phụ trách nội dung điền số đo có nguồn trước khi bật.

// ── Camera theo mắt người ──────────────────────────────────
export const cameraConfig = {
  eyeHeight: 1.6,         // hiện tại 2,1 m
  vFovDesktop: 48,        // hiện tại 68° → ngang ≈ 110°, làm mọi thứ nhỏ đi 2–3 lần
  maxHFov: 85,            // chặn góc ngang trên màn hình siêu rộng
  vFovPortrait: 60,       // điện thoại dọc
  zoomFovRange: [30, 55], // cuộn chuột / chụm 2 ngón
  userFovRange: [35, 65], // thanh trượt trong Thiết lập
  spawnDistance: [9, 12], // khoảng cách tới hiện vật chính khi vào phòng (hiện tại ~23 m)
  spawnPitchDeg: 8,       // hơi ngước lên đầu khủng long
};

// ── Kích thước phòng ──────────────────────────────────────
// Hiện tại mỗi phòng trưng bày rộng ≈ 64 m, sâu ≈ 63 m, tường 16 m, vòm 32 m
// → khủng long thật trông như đồ chơi, 60% khung hình là sàn trống.
// Nguyên tắc: trần ≥ chiều cao hiện vật cao nhất + 3–4 m; lối đi giữa hiện vật 4–6 m;
// hiện vật lớn nhất chiếm ≈ 1/3–1/2 chiều rộng phòng.
// Tranh tường (mural) và vòm co theo cùng tỷ lệ; giữ nguyên vị trí cửa nối với sảnh.
export const roomConfig = {
  default:   { width: 30, depth: 34, wallHeight: 9,  domeTop: 14 },
  // Phòng có hiện vật cao
  6:         { width: 40, depth: 42, wallHeight: 12, domeTop: 19, note: 'Brachiosaurus cao ≈ 13 m' },
  7:         { width: 36, depth: 38, wallHeight: 10, domeTop: 15, note: 'T. rex, Triceratops, Ankylosaurus' },
  8:         { width: 34, depth: 36, wallHeight: 10, domeTop: 15, note: 'Mosasaurus treo trên cao' },
  // Phòng chủ yếu là hóa thạch nhỏ, tủ kính
  1:         { width: 22, depth: 26, wallHeight: 7,  domeTop: 10 },
  2:         { width: 24, depth: 28, wallHeight: 7,  domeTop: 10 },
  3:         { width: 26, depth: 28, wallHeight: 8,  domeTop: 12, note: 'Rừng Than Đá – có thể thêm thân cây cao' },
  4:         { width: 28, depth: 30, wallHeight: 8,  domeTop: 12 },
  5:         { width: 28, depth: 30, wallHeight: 8,  domeTop: 12 },
  9:         { width: 26, depth: 28, wallHeight: 8,  domeTop: 12 },
  10:        { width: 28, depth: 30, wallHeight: 8,  domeTop: 12 },
  11:        { width: 24, depth: 28, wallHeight: 7,  domeTop: 10 },
  // Sảnh tròn: đường kính ≈ 34 m, vòm 28 m vẫn hợp lý khi Brachiosaurus về đúng ≈ 13 m cao.
  hall:      { keep: true },
};

// ── Hiệu ứng "hoành tráng" (cảm giác to lớn) ──────────────
// Thứ tự hiệu quả: camera > vật tham chiếu > ánh sáng/khí quyển > bố cục > chuyển động/âm thanh > phóng to.
export const grandeurConfig = {
  // 1. Chế độ trình diễn: phóng to khủng long lớn. Mặc định TẮT ở chế độ học tập.
  //    Khi bật: biển tên ghi "Kích thước thật: 12,3 m · Trưng bày ×1,25".
  showcaseMode: { enabledByDefault: false, bigAnimalBoost: 1.5 }, // 05/12 Nghia chọn phương án C: ×1,5 (bật mặc định trong normalizeExhibit, ?showcase=0 tắt)

  // 2. Camera
  camera: {
    eyeHeight: 1.55,          // thấp hơn một chút → nhìn ngước lên
    approachPitchDeg: 12,     // khi lại gần khủng long lớn, camera ngước 10–15°
    nearFov: 42,              // FOV hẹp lại khi đứng gần (cảm giác "đầy khung")
    entranceReveal: true,     // vào phòng: cửa hẹp/tối → mở ra, camera đẩy chậm 2,5 s về phía khủng long
    headSwayIdle: 0.15,       // độ lắc đầu nhẹ khi đứng yên (độ), cho cảm giác người thật
  },

  // 3. Vật tham chiếu kích thước (não so sánh với người)
  scaleReferences: {
    visitorSilhouettes: { count: [3, 6], height: [1.1, 1.85], style: 'low-poly mờ, đứng xem, có trẻ em' },
    benches: true,            // ghế dài 0,45 m
    stanchions: 0.95,         // cột chắn dây cao 0,95 m
    doorHeight: 2.4,          // cửa nhỏ so với khủng long
    vitrinesNearby: true,     // tủ kính hóa thạch nhỏ đặt gần chân khủng long lớn
  },

  // 4. Ánh sáng & khí quyển
  lighting: {
    upLightFromPlinth: true,  // đèn hắt từ dưới chân lên → bóng khổng lồ trên tường/vòm
    giantWallShadow: true,    // bóng khủng long đổ lên tranh tường (bake hoặc 1 shadow map cho tier ≥ medium)
    rimLight: true,           // viền sáng tách khối khỏi nền
    darkerSurroundings: 0.6,  // giảm sáng tường/trần, tập trung sáng vào hiện vật
    haze: { density: 0.012, color: '#d9c7a6' },  // sương mỏng → phối cảnh khí quyển, vật xa "khổng lồ"
    godRays: 'fake-cones',    // tia sáng từ giếng trời bằng hình nón trong suốt (rẻ, chạy được trên GPU yếu)
  },

  // 5. Bố cục & tư thế
  composition: {
    plinthHeight: 0.35,               // bệ thấp
    headOverWalkway: true,            // đầu/cổ vươn ra trên lối đi, người xem đi bên dưới
    brachioNeckArch: true,            // lối đi chui dưới cổ/bụng Brachiosaurus
    trexPoseLeaningToVisitor: true,   // T. rex chồm về phía cửa vào
    walkwayWidth: [3, 4],             // lối đi hẹp hơn → khủng long chiếm không gian
  },

  // 6. Chuyển động & âm thanh
  life: {
    idleBreathing: true,      // mô hình phục dựng thở nhẹ (scale ngực 0,5–1%)
    headTracking: true,       // T. rex / Brachiosaurus quay đầu chậm theo người xem trong bán kính 12 m
    footstepRumble: true,     // tiếng bước chân tần số thấp + rung camera rất nhẹ khi lại gần (tắt khi reduced-motion)
    roarOnApproach: 'once',   // gầm 1 lần khi lần đầu tới gần, có nút tắt
    hallReverb: true,         // âm vang không gian lớn
  },

  // 7. Hậu kỳ
  post: {
    toneMapping: 'ACES', exposure: 1.0,
    vignette: 0.25,
    bloom: 'tier>=medium',
    depthOfField: 'cinematic-only',   // chỉ trong cảnh mở màn/đoạn tham quan có hướng dẫn
  },

  // 8. Chi tiết gần: vật to phải "đứng được" khi nhìn sát
  detail: { closeUpTextures: 2048, normalMap: true, lodSwitchDistance: [8, 20] },
};

// ── Bệ và giá đỡ ──────────────────────────────────────────
export const displayConfig = {
  plinthHeightBig: 0.4,   // bệ thấp cho khủng long → người xem phải ngước nhìn
  caseTopHeight: 0.95,    // mặt tủ kính
  groundTolerance: 0.005, // sai số chạm mặt đỡ tối đa 5 mm
  easelAngleDeg: 22,      // giá nghiêng cho phiến hóa thạch
  humanSilhouette: 1.7,   // bóng người tham chiếu (bật/tắt)
};
