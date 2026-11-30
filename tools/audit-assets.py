#!/usr/bin/env python3
"""Kiểm tra đường dẫn và header cơ bản; không xác nhận chất lượng hiển thị."""
from pathlib import Path
import json, struct, collections
ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT/'config/assets-manifest.json').read_text(encoding='utf-8'))
def inspect(p):
    if not p.is_file(): return 'missing', 'Không tìm thấy đúng đường dẫn'
    try:
        size=p.stat().st_size
        with p.open('rb') as f: head=f.read(32)
        suffix=p.suffix.lower()
        if suffix=='.glb':
            if len(head)<12 or head[:4]!=b'glTF': return 'invalid','Không có GLB header'
            version,length=struct.unpack('<II',head[4:12])
            if version!=2 or length!=size: return 'invalid',f'GLB version={version}, declared={length}, actual={size}'
        elif suffix=='.webp' and not (head[:4]==b'RIFF' and head[8:12]==b'WEBP'): return 'invalid','Không phải WebP thật'
        elif suffix=='.hdr' and not head.startswith((b'#?RADIANCE',b'#?RGBE')): return 'invalid','HDR header không nhận diện'
        elif suffix=='.png' and not head.startswith(b'\x89PNG\r\n\x1a\n'): return 'invalid','Không phải PNG thật'
        if size==0: return 'invalid','File rỗng'
        return 'present',f'{size:,} bytes; cần GLTFLoader/TextureLoader kiểm tra tiếp'
    except OSError as e: return 'invalid',str(e)
files=collections.defaultdict(list)
if (ROOT/'assets').exists():
    for p in (ROOT/'assets').rglob('*'):
        if p.is_file(): files[p.name.lower()].append(p.relative_to(ROOT).as_posix())
rows=[]
for a in manifest['assets']:
    p=ROOT/a['path']; status,detail=inspect(p)
    alt=files.get(p.name.lower(),[]) if status=='missing' else []
    rows.append({'id':a['id'],'path':a['path'],'reportedStatus':a['reportedStatus'],'status':status,'detail':detail,'possibleAlternatePaths':alt})
counts=dict(collections.Counter(x['status'] for x in rows))
report={'note':'Chỉ kiểm tra tồn tại/header; không xác nhận render hoặc license. Trạng thái Excel do người dùng cung cấp.','summary':counts,'assets':rows}
(ROOT/'asset-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(f"Manifest: {len(rows)} | Excel marked available: {manifest['reportedAvailable']} | Actual: {counts}")
print('Report: asset-audit.json')
