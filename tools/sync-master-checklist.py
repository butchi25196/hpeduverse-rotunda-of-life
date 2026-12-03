#!/usr/bin/env python3
"""Đối chiếu Master Checklist (305 mục) với repository và ghi trạng thái có căn cứ (Phase 2 · WP-A/WP-F).

- Chỉ sửa sheet "Checklist tài nguyên": cột F (TRẠNG THÁI), O (Căn cứ trạng thái), S (Ghi chú, nối thêm).
- Sửa trực tiếp XML (không qua openpyxl) để giữ nguyên dropdown, conditional formatting (kể cả phần mở rộng x14),
  công thức, ID và 9 sheet. Các sheet phụ lấy trạng thái bằng công thức nên không động tới.
- Bật fullCalcOnLoad để Excel/LibreOffice tính lại COUNTIF/VLOOKUP khi mở.
- Ghi kèm docs/asset-audit/master-audit.json (bằng chứng từng dòng) và docs/asset-audit/INVENTORY.md.

Dùng: python3 tools/sync-master-checklist.py [--dry]
"""
import json, os, re, subprocess, sys, zipfile, glob, html, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, 'docs/HPEduVerse_Master_Resource_Checklist.xlsx')
SHEET = 'xl/worksheets/sheet2.xml'
STATUSES = ['Chưa thu thập', 'Đang thu thập', 'Đã thu thập', 'Đã tích hợp', 'Cần kiểm kê', 'Cần sửa', 'Tạm hoãn', 'Không cần']
TODAY = datetime.date.today().strftime('%d/%m/%Y')
COMMIT = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip() or '?'

# Đường dẫn checklist khác đường dẫn thật trong repo (đã xác minh bằng mắt từng trường hợp).
ALIAS = {
    'assets/textures/ornament/dome-frieze/dome-frieze.webp': 'assets/textures/ornament/dome-frieze.webp',
    **{f'assets/audio/sfx/sfx-{n}.mp3': f'assets/audio/ui/sfx-{n}.mp3' for n in
       ['click', 'panel-open', 'panel-close', 'answer-correct', 'answer-incorrect', 'fieldbook-stamp', 'reward-unlock', 'completion', 'trex-assembly', 'achievement']},
}
# File có trong repo nhưng tên sai (đuôi kép) — cần người dùng đổi tên hoặc xuất lại; không tự đổi tên file người dùng.
MISNAMED = {}  # 03/12: 09/10-portal.webp.webp đã đổi tên trong repo (git mv, không ghi đè)
# Quyết định mới (Master Directive 02/12/2026).
DECISIONS = {
    **{k: ('Không cần', 'Loại bỏ 03/12/2026 theo yêu cầu người dùng (không dùng ở runtime; mái vòm/phào procedural, ornament thay bằng huy chương 3D, column-full chỉ để đối chiếu).') for k in ('AR-04', 'AR-05', 'AR-01F', 'TX-08')},
    'SK-02': ('Không cần', 'Master Directive mục 11: HỦY yêu cầu grouped GLB; Legacy of Life dùng 12 ảnh trex-parts + assets/exhibits/07/trex-skeleton.glb. File giữ nguyên, không dùng.'),
    'UI-SFX-NEW': ('Không cần', 'Bộ 36 UI SFX cũ đã bị xoá khỏi repo và không khôi phục (mục 13.3); thay bằng 10 SFX chính thức SFX-01…10.'),
}
# Mục Claude dựng procedural thay file riêng (không cần tài nguyên).
PROCEDURAL = {
    'N09': 'Bệ hiện vật dựng procedural trong v5-app.js (addPlinth, bục nâng, bệ đá phòng 11).',
    'N10': 'Chưa đặt ghế nghỉ; nếu cần sẽ dựng procedural, không cần GLB.',
    'N11': 'Không cần GLB: bảng dòng thời gian dựng procedural khi triển khai sảnh.',
}


def load_js_catalog():
    src = open(os.path.join(ROOT, 'src/data/exhibits.js'), encoding='utf-8').read()
    cat = {}
    for m in re.finditer(r"'?([\w-]+)'?: \{ path: '([^']+)'([^}]*)\}", src):
        cat[m.group(2)] = {'slot': m.group(1), 'defect': 'defect:' in m.group(3)}
    return cat


TEMPLATED = [  # tài nguyên nạp qua id ghép chuỗi (đã đọc mã): (regex đường dẫn, nơi dùng)
    (r'^assets/murals/\d\d-panorama\.webp$', 'src/gallery/GalleryDressing.js (assets.texture(`MU-${id}`))'),
    (r'^assets/murals/\d\d-portal\.webp$', 'src/hall/RotundaHall.js (tranh cổng MU-Pxx)'),
]


def used_in_code(path, mid=None):
    """Đường dẫn đầy đủ hoặc id manifest (trong dấu nháy) xuất hiện trong mã nguồn chạy thật; không so tên file trần."""
    hits = [w for rx, w in TEMPLATED if re.match(rx, path)]
    for f in glob.glob(os.path.join(ROOT, 'src/**/*.js'), recursive=True) + [os.path.join(ROOT, 'index.html')]:
        t = open(f, encoding='utf-8').read()
        if path in t or (mid and re.search(rf"['\"`]{re.escape(mid)}['\"`]", t)):
            hits.append(os.path.relpath(f, ROOT))
    return hits


def main(dry=False):
    insp = json.load(open(os.path.join(ROOT, 'docs/asset-audit/glb-inspection.json'), encoding='utf-8'))['assets']
    man = json.load(open(os.path.join(ROOT, 'config/assets-manifest.json'), encoding='utf-8'))
    man_paths = {a['path']: a['id'] for a in man['assets']}
    derived = json.load(open(os.path.join(ROOT, 'assets-derived/derive-report.json'), encoding='utf-8'))['assets']
    cat = load_js_catalog()
    parts = {f'assets/rewards/trex-parts/part-{i:02d}-{k}.webp' for i, k in enumerate(['skull', 'mandible', 'neck', 'dorsal-spine', 'rib-cage', 'shoulder-girdle', 'left-arm', 'right-arm', 'pelvis', 'left-leg', 'right-leg', 'tail'], 1)}

    z = zipfile.ZipFile(XLSX)
    files = {n: z.read(n) for n in z.namelist()}
    sst = files['xl/sharedStrings.xml'].decode('utf-8')
    si = [html.unescape(re.sub(r'<[^>]+>', '', x)) for x in re.findall(r'<x:si>(.*?)</x:si>', sst, re.S)]
    sheet = files[SHEET].decode('utf-8')

    def cell_text(row, col):
        m = re.search(rf'<x:c r="{col}{row}"([^>]*?)(?:/>|>(.*?)</x:c>)', sheet, re.S)
        if not m or not m.group(2): return ''
        v = re.search(r'<x:v>(.*?)</x:v>', m.group(2))
        if 't="s"' in m.group(1) and v: return si[int(v.group(1))]
        t = re.search(r'<x:t[^>]*>(.*?)</x:t>', m.group(2), re.S)
        return html.unescape(t.group(1)) if t else (v.group(1) if v else '')

    def set_cell(row, col, text, shared=False):
        nonlocal sheet
        pat = re.compile(rf'<x:c r="{col}{row}"([^>]*?)(/>|>.*?</x:c>)', re.S)
        m = pat.search(sheet)
        style = re.search(r's="(\d+)"', m.group(1)).group(1) if m else '2'
        if shared:
            new = f'<x:c r="{col}{row}" s="{style}" t="s"><x:v>{si.index(text)}</x:v></x:c>'
        else:
            new = f'<x:c r="{col}{row}" s="{style}" t="inlineStr"><x:is><x:t xml:space="preserve">{html.escape(text, quote=False)}</x:t></x:is></x:c>'
        sheet = sheet[:m.start()] + new + sheet[m.end():]

    out, changes = [], []
    for row in range(5, 310):
        rid, room, group, prio, status, name, path, fmt, kw, prompt = (cell_text(row, c) for c in 'ACDEFGHILM')
        if not rid: continue
        note_old = cell_text(row, 'S')
        real = ALIAS.get(path, path)
        exists = bool(real) and os.path.exists(os.path.join(ROOT, real))
        is_dir = real.endswith('/')
        ev, new, note = [], status, ''
        if exists and is_dir:
            n = len([f for f in os.listdir(os.path.join(ROOT, real)) if not f.startswith('.') and f != 'desktop.ini'])
            ev.append(f'thư mục có {n} tệp')
        elif exists:
            ev.append('tồn tại' + (f' tại {real} (checklist ghi {path})' if real != path else ''))
            if real.endswith('.glb'):
                i = insp.get(real)
                if i and i.get('status') == 'ok':
                    ev.append(f"GLB đọc được: {i['triangles']:,}".replace(',', '.') + f" tam giác, {len(i['materials'])} vật liệu, {len(i['textures'])} texture")
                    if i.get('primitivesWithoutUV'): ev.append(f"{i['primitivesWithoutUV']} primitive thiếu UV")
                    if 'KHR_materials_pbrSpecularGlossiness' in i.get('extensions', []): ev.append('dùng specular-glossiness (three r160 không hỗ trợ; bản dẫn xuất đã đổi metal/rough)')
                    d = [t for t in ('low', 'high') if f'{t}:{real}' in derived]
                    if d: ev.append('bản dẫn xuất ' + '/'.join(d) + ' ' + '/'.join(f"{derived[f'{t}:{real}']['triangles']:,}".replace(',', '.') for t in d) + ' tam giác')
                elif i: ev.append('KHÔNG giải mã được: ' + i.get('error', i.get('status', '')))
            if real in man_paths: ev.append(f'manifest {man_paths[real]}')
        else:
            ev.append('không có trong repo')

        # --- quyết định trạng thái ---
        if rid in DECISIONS:
            new, note = DECISIONS[rid]
        elif rid in PROCEDURAL:
            new, note = 'Không cần', PROCEDURAL[rid]
        elif path in MISNAMED and os.path.exists(os.path.join(ROOT, MISNAMED[path])):
            new, note = 'Cần sửa', f'File có trong repo nhưng tên sai đuôi kép: {MISNAMED[path]}. Đổi tên thành {path} (không tự đổi tên file người dùng). Hiện không nạp được.'
            ev[-1] = f'có {MISNAMED[path]} (đuôi kép), không có {path}'
        elif exists and real.endswith('.glb') and real in cat:
            if cat[real]['defect']:
                new, note = 'Cần sửa', 'Mô hình không có texture/UV và dùng specular-glossiness: hiển thị thành tấm trắng. Cần xuất lại có texture; tủ kính để trống, ghi "chờ xuất lại".'
            else:
                new = 'Đã tích hợp'; ev.append(f"nạp tự động qua src/data/exhibits.js (vị trí {cat[real]['slot']})")
        elif exists and real in parts:
            new = 'Đã tích hợp'; ev.append('dùng trong Legacy of Life (src/data/rewards.js TREX_PARTS, tab Phục dựng, vách di sản My Museum)')
        elif exists and real.startswith('assets/audio/ui/sfx-'):
            wired = 'OFFICIAL_SFX' in open(os.path.join(ROOT, 'src/audio/AudioManager.js'), encoding='utf-8').read()
            new = 'Đã tích hợp' if wired else 'Đã thu thập'
            if wired: ev.append('phát qua src/audio/AudioManager.js (OFFICIAL_SFX)')
            note = 'File thật nằm ở assets/audio/ui/ (checklist ghi assets/audio/sfx/); dùng đường dẫn thật, không di chuyển file.'
        elif exists and not is_dir and status == 'Không cần':
            note = 'File vẫn có trong repo nhưng theo quyết định trước đó không còn là tài nguyên bắt buộc.'
        elif exists and not is_dir:
            hits = used_in_code(real, man_paths.get(real))
            if status == 'Đã tích hợp' or hits or (real in man_paths and status == 'Đã tích hợp'):
                new = 'Đã tích hợp' if (hits or status == 'Đã tích hợp') else status
                if hits: ev.append('dùng trong ' + ', '.join(sorted(set(hits))[:3]))
            elif status in ('Cần kiểm kê', 'Chưa thu thập', 'Đang thu thập'):
                new = 'Đã thu thập'
            elif status == 'Không cần':
                note = 'File vẫn có trong repo nhưng không còn dùng (quyết định trước đó).'
        elif exists and is_dir:
            if status in ('Cần kiểm kê', 'Chưa thu thập') and ev and not ev[0].startswith('thư mục có 0'):
                new = 'Đã thu thập'
        else:  # không có trong repo
            if status in ('Đã thu thập', 'Đã tích hợp'):
                new = 'Đã thu thập'
                note = 'Người dùng đã chuẩn bị (checklist ghi Đã thu thập) nhưng file chưa có trong repo; đang chờ chuyển file, không yêu cầu tạo lại.'
            elif status == 'Cần kiểm kê':
                new = 'Chưa thu thập'
            # Tạm hoãn / Không cần / Chưa thu thập giữ nguyên

        evidence = f'Kiểm kê {TODAY} @{COMMIT}: ' + '; '.join(ev) + '.'
        if new != status: changes.append((rid, status, new))
        set_cell(row, 'F', new, shared=True)
        set_cell(row, 'O', evidence)
        if note:
            tag = f'[{TODAY}] '
            base = re.sub(r'\s*\[\d\d/\d\d/\d{4}\] .*$', '', note_old or '', flags=re.S)
            set_cell(row, 'S', (base + ' ' if base else '') + tag + note)
        out.append({'row': row, 'id': rid, 'room': room, 'group': group, 'priority': prio, 'format': fmt, 'keywords': kw, 'prompt': prompt,
                    'name': name, 'path': path, 'realPath': real if exists else None,
                    'exists': exists, 'before': status, 'after': new, 'evidence': evidence, 'note': note})

    files[SHEET] = sheet.encode('utf-8')
    wb = files['xl/workbook.xml'].decode('utf-8')
    if 'calcPr' not in wb:
        wb = wb.replace('</x:sheets>', '</x:sheets><x:calcPr fullCalcOnLoad="1" />')
    files['xl/workbook.xml'] = wb.encode('utf-8')
    # Bỏ giá trị lưu đệm của ô công thức ở các sheet tổng hợp (Tổng quan, Theo phòng, Legacy, …) để mọi trình đọc
    # (Excel, LibreOffice) tính lại theo trạng thái mới; công thức giữ nguyên.
    for n in files:
        if n.startswith('xl/worksheets/sheet') and n != SHEET:
            t = files[n].decode('utf-8')
            t2 = re.sub(r'(<x:f[^>]*>.*?</x:f>|<x:f[^>]*/>)\s*<x:v>.*?</x:v>', r'\1', t, flags=re.S)
            if t2 != t: files[n] = t2.encode('utf-8')
    if not dry:
        tmp = XLSX + '.tmp'
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as w:
            for n in z.namelist(): w.writestr(z.getinfo(n), files[n])
        z.close(); os.replace(tmp, XLSX)
        json.dump({'generated': TODAY, 'commit': COMMIT, 'rows': out}, open(os.path.join(ROOT, 'docs/asset-audit/master-audit.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    from collections import Counter
    before, after = Counter(r['before'] for r in out), Counter(r['after'] for r in out)
    if not dry: write_inventory(out, before, after)
    print('Tổng', len(out), '| đổi', len(changes))
    for s in STATUSES: print(f'  {s:15s} {before.get(s, 0):4d} -> {after.get(s, 0):4d}')
    return out, changes


TECH = {  # yêu cầu kỹ thuật + tiêu chí nghiệm thu theo nhóm (bám PHASE-1 và Master Directive mục 3, 13, 15)
    'Hiện vật 3D': ('GLB 2.0, mét, +Y lên, gốc tại đáy; ≤ 300k tam giác (Low dẫn xuất tự động ≤ 150k); texture PBR metal/rough ≤ 2K, có UV; không dùng specular-glossiness.',
                    'Mở được trong tools/qa/glb-contact.html, có texture, kích thước thật khớp tên loài, nhãn hoá thạch/bản sao/phục dựng rõ; derive-assets tạo được Low/High.'),
    'Phim tư liệu': ('MP4 H.264 + AAC, 1080p, 24–30 fps, ≤ 80 MB, faststart; có quyền sử dụng ghi rõ.',
                     'Phát được trong hộp thoại Thước phim (FilmPlayer), tua được, không tự phát, BGM tạm dừng khi phát.'),
    'Thuyết minh': ('MP3 44,1 kHz mono 96–128 kbps + phụ đề WebVTT cùng tên; chỉ thu sau khi kịch bản được duyệt.',
                    'Khớp kịch bản đã duyệt, VTT đồng bộ ±0,3 s, âm lượng chuẩn hoá −16 LUFS.'),
    'Ảnh & PBR': ('WebP/PNG, cạnh ≤ 4096 px (texture 2K cho Low), sRGB cho màu, tuyến tính cho normal/roughness.', 'Nạp qua AssetManager không lỗi, lặp không lộ đường nối.'),
    'Âm thanh môi trường': ('OGG/MP3 44,1 kHz, lặp liền mạch, ≤ 1 MB.', 'Lặp không có tiếng click; nguồn và giấy phép ghi rõ.'),
}
DEFAULT_TECH = ('Đúng định dạng ghi ở cột Định dạng; đặt đúng đường dẫn trong checklist.', 'Nạp được trong ứng dụng, không lỗi console, đúng nội dung khoa học đã xác minh.')
ALTERNATIVE = {
    'Hiện vật 3D': 'Tạm để bệ trống có nhãn "chờ mô hình" (đang làm); hoặc dùng ảnh khoa học 2D trên bảng chú thích.',
    'Phim tư liệu': 'Giữ ô nhúng YouTube của V5 (video có quyền nhúng) cho đến khi có MP4 nội bộ.',
    'Thuyết minh': 'Giữ đọc bằng giọng máy (Web Speech) hiện có.',
}


def write_inventory(out, before, after):
    """docs/asset-audit/INVENTORY.md: thiếu thật / đã chuẩn bị chưa chuyển / cần sửa / đề nghị tài nguyên."""
    P = {'P0': 0, 'P1': 1, 'P2': 2}
    key = lambda r: (P.get(r['priority'], 3), r['room'], r['id'])
    missing = sorted([r for r in out if r['after'] == 'Chưa thu thập'], key=key)
    pending = sorted([r for r in out if 'chờ chuyển file' in (r['note'] or '')], key=key)
    fix = sorted([r for r in out if r['after'] == 'Cần sửa'], key=key)
    esc = lambda t: (t or '').replace('|', '\\|').replace('\n', ' ')
    L = [f'# Kiểm kê tài nguyên — Master Checklist ({TODAY}, commit {COMMIT})', '',
         'Sinh tự động bởi `python3 tools/sync-master-checklist.py` từ `docs/HPEduVerse_Master_Resource_Checklist.xlsx` (305 mục) và repository. '
         'Căn cứ từng dòng nằm ở cột O của sheet và trong `master-audit.json`.', '',
         '## Trạng thái trước → sau', '', '| Trạng thái | Trước | Sau |', '|---|---:|---:|']
    L += [f'| {s} | {before.get(s, 0)} | {after.get(s, 0)} |' for s in STATUSES]
    L += ['', f'## Cần sửa ({len(fix)})', '', '| ID | P | Phòng | Tên | Đường dẫn | Việc cần làm |', '|---|---|---|---|---|---|']
    L += [f"| {r['id']} | {r['priority']} | {r['room']} | {esc(r['name'])} | `{r['path']}` | {esc(r['note'])} |" for r in fix]
    L += ['', f'## Người dùng đã chuẩn bị, chờ chuyển vào repo ({len(pending)})', '',
          'Checklist ghi "Đã thu thập" nhưng file chưa có trong repository. Không yêu cầu tạo lại; chỉ cần chép file vào đúng đường dẫn.', '',
          '| ID | P | Phòng | Tên | Đường dẫn |', '|---|---|---|---|---|']
    L += [f"| {r['id']} | {r['priority']} | {r['room']} | {esc(r['name'])} | `{r['path']}` |" for r in pending]
    L += ['', f'## Còn thiếu thật ({len(missing)})', '', '| ID | P | Phòng | Nhóm | Tên | Đường dẫn |', '|---|---|---|---|---|---|']
    L += [f"| {r['id']} | {r['priority']} | {r['room']} | {r['group']} | {esc(r['name'])} | `{r['path']}` |" for r in missing]
    req = [r for r in missing if r['priority'] in ('P0', 'P1')]
    L += ['', f'## Đề nghị tài nguyên (P0/P1 còn thiếu: {len(req)})', '',
          'Mỗi mục: lý do, prompt/từ khoá (lấy từ cột L/M của checklist, không tự chế dữ liệu khoa học), yêu cầu kỹ thuật, tiêu chí nghiệm thu, phương án thay thế.', '']
    for r in req:
        tech, acc = TECH.get(r['group'], DEFAULT_TECH)
        L += [f"### {r['id']} · {r['priority']} · phòng {r['room']} · {r['name']}", '',
              f"- File: `{os.path.basename(r['path'])}` → `{r['path']}` ({r['format'] or '—'})",
              f"- Lý do: {r['group']} {r['priority']} của phòng {r['room']} chưa có file; vị trí trưng bày hiện để trống có nhãn.",
              f"- Từ khoá tìm: {esc(r['keywords']) or '—'}",
              f"- Prompt: {esc(r['prompt']) or '—'}",
              f'- Yêu cầu kỹ thuật: {tech}', f'- Tiêu chí nghiệm thu: {acc}',
              f"- Phương án thay thế: {ALTERNATIVE.get(r['group'], 'Để trống có nhãn; không dựng nội dung giả.')}", '']
    open(os.path.join(ROOT, 'docs/asset-audit/INVENTORY.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')


if __name__ == '__main__':
    main(dry='--dry' in sys.argv)
