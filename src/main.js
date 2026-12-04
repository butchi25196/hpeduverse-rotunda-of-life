// Điểm vào ứng dụng (Vite). Logic V5 được giữ nguyên trong legacy/v5-app.js;
// sảnh Rotunda Phase 1A (src/hall) được nạp lười khi Three.js WebGL khởi tạo thành công.
import './ui/theme.css';
import './legacy/v5-app.js';
import { initHud } from './ui/HudShell.js';
import { initLobby } from './ui/Lobby.js';
import { initLearningHub } from './ui/LearningHub.js';
import { audio } from './audio/AudioManager.js';
import { initOverlays } from './ui/Overlays.js';

// Khung 3D FIRST – UI ON DEMAND: nhóm lại các phần tử V5 (sau khi V5 đã gắn handler theo id).
// Âm thanh toàn cục (một AudioManager): mở khoá ở thao tác đầu tiên theo chính sách autoplay.
audio.init();
initHud();
initOverlays(); // focus trả về nút mở, giữ Tab trong hộp thoại, chặn click xuyên
// Bốn nhóm Khám phá · Học tập · Bảo tàng của tôi · Thiết lập (sổ tay + Bảo tàng của tôi).
initLearningHub();
// Sảnh chờ khởi động: tải thật -> sách đóng dập nổi tự mở -> sổ tay khảo cổ (#mainMenu).
initLobby();

// Giai đoạn 0 (brief nâng cấp): overlay đo hiệu năng chỉ khi URL có ?debug=1 (nạp lười, không vào luồng thường).
if (/[?&]debug=1(&|$)/.test(location.search)) import('./ui/DebugOverlay.js').then((m) => m.initDebugOverlay());
