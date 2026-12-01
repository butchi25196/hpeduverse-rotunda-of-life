# hpeduverse-rotunda-of-life
HPEduVerse – Interactive 3D Natural History Museum

## Chạy nhanh
- Windows: đúp chuột `start-windows.bat` (cần Node.js LTS). Chi tiết: [docs/HUONG-DAN-WINDOWS.md](docs/HUONG-DAN-WINDOWS.md).
- Lệnh: `npm install` → `npm run dev` → mở http://127.0.0.1:5173. Build: `npm run build` → `npm run preview`.

## Tài liệu
- [docs/PHASE-1.md](docs/PHASE-1.md) — lệnh triển khai giai đoạn 1.
- [docs/ROADMAP.md](docs/ROADMAP.md) — lộ trình 3 phase.
- [docs/IMPLEMENTATION-REPORT.md](docs/IMPLEMENTATION-REPORT.md) — báo cáo Phase 1 (sảnh Rotunda, kiến trúc, đồ hoạ, UI).
- [docs/BASELINE-V5.md](docs/BASELINE-V5.md) — chức năng Prototype V5 (bản gốc: `backup/v5/index.html`).

## Cấu trúc
- `src/legacy/` logic V5 · `src/data/` dữ liệu học tập · `src/core/AssetManager.js` · `src/hall/` sảnh Rotunda · `src/architecture/ColumnFactory.js` cột modular · `src/lighting/` · `src/materials/` · `src/ui/`
- `assets/` tài nguyên gốc (không sửa) · `assets-derived/` bản GLB tối ưu Low/High · `config/assets-manifest.json` · `tools/` audit/đo/dẫn xuất GLB
