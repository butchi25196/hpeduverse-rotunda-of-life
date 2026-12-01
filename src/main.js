// Điểm vào ứng dụng (Vite). Logic V5 được giữ nguyên trong legacy/v5-app.js;
// sảnh Rotunda Phase 1A (src/hall) được nạp lười khi Three.js WebGL khởi tạo thành công.
import './ui/theme.css';
import './legacy/v5-app.js';
import { initHud } from './ui/HudShell.js';

// Khung 3D FIRST – UI ON DEMAND: nhóm lại các phần tử V5 (sau khi V5 đã gắn handler theo id).
initHud();
