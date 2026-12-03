// Bản đồ bảo tàng / minimap (Phase 2 · WP-B, Master Directive mục 6–7).
// Mặt bằng vẽ từ CHÍNH dữ liệu không gian của scene (hallConfig.js cho sảnh, galleryDim + navObstacles cho phòng),
// một tỉ lệ đều cho cả hai trục, không phối cảnh: bệ trung tâm sảnh là hình tròn r = HALL.plinth.rx (7,2 m), lan can r = 8,0 m.
// Quy ước trục: nhìn từ trên xuống, +x sang phải, +z xuống dưới (cổng chính ở dưới). Hướng nhìn: yaw = 0 nhìn về −z (lên trên);
// vector tiến = (sin yaw, −cos yaw) như logic di chuyển V5, nên mũi tên chỉ cần rotate(yaw) theo chiều kim đồng hồ.
import { HALL, BAY } from '../hall/hallConfig.js';

export const MAP_VIEW = 120;
const C = MAP_VIEW / 2;
const f = (n) => +n.toFixed(2);

/** Tỉ lệ sảnh: mép ngoài tường (wallInner + wallThick) = 44 đơn vị; còn chỗ cho huy hiệu cổng. */
export const HALL_K = 44 / (HALL.wallInner + HALL.wallThick);

/** Khung phòng: rộng 2R, sâu R (apse) + D (thân phòng) + 1,2 m hành lang, cùng một tỉ lệ cho x và z. */
export function galleryFrame({ R, D, rect = false }) {
  if (rect) { const k = Math.min(104 / (2 * R), 104 / (2 * D + 1.2)); return { k, ox: C, oy: C - 0.6 * k }; } // My Museum: hình chữ nhật ±R × ±D
  const w = 2 * R, h = R + D + 1.2, k = Math.min(104 / w, 104 / h);
  return { k, ox: C, oy: C - ((D + 1.2 - R) * k) / 2 };
}

/** Toạ độ thế giới -> toạ độ bản đồ. */
export function mapPoint(zone, x, z, dim) {
  if (!zone) return [C + x * HALL_K, C + z * HALL_K];
  const { k, ox, oy } = galleryFrame(dim);
  return [ox + x * k, oy + z * k];
}

/** Mũi tên vị trí + hướng nhìn (giữ id #mapDot của V5 để các phần khác vẫn tìm thấy). */
export const ARROW = '<g id="mapDot" class="hp-map-arrow" data-x="0" data-z="0" data-yaw="0"><circle r="5.2" class="hp-map-arrow-halo"/><path d="M0 -5.6 L3.9 3.9 L0 1.9 L-3.9 3.9 Z"/></g>';

export function placeArrow(el, zone, pose, dim) {
  if (!el) return;
  const [px, py] = mapPoint(zone, pose.x, pose.z, dim);
  const deg = ((pose.yaw * 180) / Math.PI) % 360;
  el.setAttribute('transform', `translate(${f(px)} ${f(py)}) rotate(${f(deg)})`);
  el.dataset.x = f(pose.x); el.dataset.z = f(pose.z); el.dataset.yaw = f(deg);
}

const arcPath = (r, a0, a1) => {
  const p = (a) => [C + r * Math.sin(a), C + r * Math.cos(a)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  // a tăng theo chiều sin/cos -> ngược chiều kim đồng hồ trên màn hình (y xuống) => sweep = 0
  return `M${f(x0)} ${f(y0)} A${f(r)} ${f(r)} 0 ${large} 0 ${f(x1)} ${f(y1)}`;
};

/**
 * Mặt bằng sảnh. `state(i)` -> 'done' | 'visited' | 'new' cho cổng i (1..11).
 * `extra` là các điểm tương tác thêm (vd. lối vào My Museum) theo toạ độ thế giới.
 */
export function hallPlanSvg({ state = () => 'new', extra = [] } = {}) {
  const k = HALL_K, rIn = HALL.wallInner * k, rOut = (HALL.wallInner + HALL.wallThick) * k;
  const open = (i) => (i === 0 ? HALL.openHalf * HALL.gate.scale : HALL.openHalf) / HALL.wallInner; // nửa góc khoảng mở
  let wall = '';
  for (let i = 0; i < 12; i++) {
    const a0 = i * BAY + open(i), a1 = (i + 1) * BAY - open((i + 1) % 12);
    wall += `<path d="${arcPath((rIn + rOut) / 2, a0, a1)}" class="hp-map-wall" stroke-width="${f(rOut - rIn)}"/>`;
  }
  const cols = Array.from({ length: 12 }, (_, i) => {
    const b = (i + 0.5) * BAY, r = HALL.columnRadius * k;
    return `<circle cx="${f(C + r * Math.sin(b))}" cy="${f(C + r * Math.cos(b))}" r="${f(0.65 * k)}" class="hp-map-col"/>`;
  }).join('');
  const doors = Array.from({ length: 12 }, (_, i) => {
    const a = i * BAY, rb = rOut + 6.4, x = C + rb * Math.sin(a), y = C + rb * Math.cos(a), st = i === 0 ? 'gate' : state(i);
    const label = i === 0 ? 'V' : String(i).padStart(2, '0');
    const tag = st === 'done' ? ' — đã đạt hồ sơ' : st === 'visited' ? ' — đã ghé' : '';
    const name = (i === 0 ? 'Cổng chính — ra sảnh đón' : `Cổng phòng ${label}`) + tag;
    // Trạng thái không chỉ bằng màu: đã đạt = dấu ✓ ở góc, đã ghé = chấm đặc ở góc.
    const mark = st === 'done' ? '<g class="hp-map-badge is-done" transform="translate(4.4 -4.4)"><circle r="2.5"/><path d="M-1.2 0 L-.3 .9 L1.3 -.9"/></g>'
      : st === 'visited' ? '<circle class="hp-map-badge is-visited" cx="4.2" cy="-4.2" r="1.5"/>' : '';
    return `<g class="mapdoor hp-map-door is-${st}" data-map="${i}" role="button" tabindex="0" aria-label="${name}" transform="translate(${f(x)} ${f(y)})"><title>${name}</title><circle r="5.6"/><text text-anchor="middle" y="2.2">${label}</text>${mark}</g>`;
  }).join('');
  const extras = extra.map((e) => {
    const [x, y] = mapPoint(0, e.x, e.z);
    return `<g class="hp-map-poi" data-poi="${e.id}" role="button" tabindex="0" aria-label="${e.label}" transform="translate(${f(x)} ${f(y)}) rotate(${f(e.rot || 0)})"><title>${e.label}</title><rect x="${f(-e.w * k / 2)}" y="-1.6" width="${f(e.w * k)}" height="3.2" rx=".6"/></g>`;
  }).join('');
  return `<circle cx="${C}" cy="${C}" r="${f(rIn)}" class="hp-map-floor"/>`
    + `<circle cx="${C}" cy="${C}" r="${f(HALL.walkRadius * k)}" class="hp-map-walk"/>`
    + wall + cols
    + `<circle cx="${C}" cy="${C}" r="${f(HALL.plinth.rx * k)}" class="hp-map-plinth" data-r="${HALL.plinth.rx}"/>`
    + `<circle cx="${C}" cy="${C}" r="${f(HALL.rail.rx * k)}" class="hp-map-rail" data-r="${HALL.rail.rx}"/>`
    + extras + doors;
}

/** Mặt bằng phòng: apse bán nguyệt + thân chữ nhật + cổng ra ở +z; bệ/tủ từ navObstacles (cùng dữ liệu va chạm). */
export function galleryPlanSvg({ R, D }, obstacles = []) {
  const { k, ox, oy } = galleryFrame({ R, D });
  const X = (x) => f(ox + x * k), Y = (z) => f(oy + z * k), aw = 2.4;
  const outline = `M${X(-R)} ${Y(D)} V${Y(0)} A${f(R * k)} ${f(R * k)} 0 0 1 ${X(R)} ${Y(0)} V${Y(D)} H${X(aw)} M${X(-aw)} ${Y(D)} H${X(-R)}`;
  const obs = obstacles.filter((o) => Math.abs(o.x) < R - 0.2).map((o) => `<rect x="${X(o.x - o.rx)}" y="${Y(o.z - o.rz)}" width="${f(2 * o.rx * k)}" height="${f(2 * o.rz * k)}" rx="${f(Math.min(o.rx, o.rz) * k * 0.35)}" class="hp-map-obstacle"/>`).join('');
  const door = `<g class="mapdoor hp-map-door is-gate" data-map="0" role="button" tabindex="0" aria-label="Cổng ra — về sảnh" transform="translate(${X(0)} ${f(+Y(D) + 4)})"><title>Cổng ra — về sảnh</title><rect x="${f(-aw * k)}" y="-3.2" width="${f(2 * aw * k)}" height="6.4" rx="1"/><text text-anchor="middle" y="2.1">RA</text></g>`;
  return `<path d="M${X(-R)} ${Y(D)} V${Y(0)} A${f(R * k)} ${f(R * k)} 0 0 1 ${X(R)} ${Y(0)} V${Y(D)} Z" class="hp-map-floor"/><path d="${outline}" class="hp-map-wall-line" stroke-width="${f(Math.max(1.2, 0.55 * k))}"/>` + obs + door;
}

/** Mặt bằng My Museum (hình chữ nhật ±W × ±D, cổng ra ở +z), cùng tỉ lệ đều; tủ/bệ từ navObstacles. */
export function museumPlanSvg({ R: W, D }, obstacles = [], marks = []) {
  const { k, ox, oy } = galleryFrame({ R: W, D, rect: true });
  const X = (x) => f(ox + x * k), Y = (z) => f(oy + z * k), aw = 1.9;
  const obs = obstacles.map((o) => `<rect x="${X(o.x - o.rx)}" y="${Y(o.z - o.rz)}" width="${f(2 * o.rx * k)}" height="${f(2 * o.rz * k)}" rx=".6" class="hp-map-obstacle${o.tag ? ' is-' + o.tag : ''}"/>`).join('');
  const m = marks.map((p) => `<circle cx="${X(p.x)}" cy="${Y(p.z)}" r="2.2" class="hp-map-memento is-${p.state}"><title>${p.label}</title></circle>`).join('');
  const door = `<g class="mapdoor hp-map-door is-gate" data-map="0" role="button" tabindex="0" aria-label="Cổng ra — về sảnh Rotunda" transform="translate(${X(0)} ${f(+Y(D) + 4)})"><title>Cổng ra — về sảnh Rotunda</title><rect x="${f(-aw * k)}" y="-3.2" width="${f(2 * aw * k)}" height="6.4" rx="1"/><text text-anchor="middle" y="2.1">RA</text></g>`;
  return `<rect x="${X(-W)}" y="${Y(-D)}" width="${f(2 * W * k)}" height="${f(2 * D * k)}" class="hp-map-floor"/><path d="M${X(-aw)} ${Y(D)} H${X(-W)} V${Y(-D)} H${X(W)} V${Y(D)} H${X(aw)}" class="hp-map-wall-line" stroke-width="1.4"/>` + obs + m + door;
}
