// Điểm vào ứng dụng (Vite). Logic V5 được giữ nguyên trong legacy/v5-app.js;
// sảnh Rotunda Phase 1A (src/hall) được nạp lười khi Three.js WebGL khởi tạo thành công.
import './ui/fonts/fonts.css';
import './ui/theme.css';
import notoSerifVi from './ui/fonts/noto-serif-vietnamese-normal-400.woff2?url';
import notoSerifLatin from './ui/fonts/noto-serif-latin-normal-400.woff2?url';
import './legacy/v5-app.js';
import { initHud } from './ui/HudShell.js';
import { initLobby } from './ui/Lobby.js';
import { initLearningHub } from './ui/LearningHub.js';
import { audio } from './audio/AudioManager.js';
import { initOverlays } from './ui/Overlays.js';

// Giai đoạn 1 (brief nâng cấp): font tiếng Việt tự host. Preload font tiêu đề, rồi yêu cầu tải sớm các mặt chữ
// mà canvas 3D (bảng tên, biển phòng) dùng, để chữ vẽ lên texture không rơi về font hệ thống làm vỡ dấu.
for (const href of [notoSerifVi, notoSerifLatin]) {
  const l = document.createElement('link');
  l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = 'anonymous'; l.href = href;
  document.head.appendChild(l);
}
try {
  for (const f of ['400 16px "Noto Serif"', '700 16px "Noto Serif"', 'italic 400 16px "Noto Serif"', '400 16px "Be Vietnam Pro"', '600 16px "Be Vietnam Pro"']) document.fonts.load(f, 'Sự sống Tiền sử').catch(() => {});
} catch { /* trình duyệt cũ: CSS @font-face vẫn hoạt động */ }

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

// Giai đoạn 1 (brief nâng cấp): mọi nút chỉ có biểu tượng phải có tên đọc được (aria-label) và tooltip (title).
// Nút tạo động (hộp thoại, ngăn kéo) cũng được xử lý nhờ MutationObserver; chỉ bổ sung, không ghi đè nhãn có sẵn.
{
  const fix = (root) => {
    for (const b of root.querySelectorAll ? root.querySelectorAll('button,[role=button]') : []) {
      if (b.textContent.trim()) continue;
      const label = b.getAttribute('aria-label') || b.getAttribute('title') || b.dataset.tip;
      if (!label) continue;
      if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', label);
      if (!b.getAttribute('title') && !b.dataset.tip) b.setAttribute('title', label);
    }
  };
  fix(document);
  const one = (b) => fix({ querySelectorAll: () => [b] });
  new MutationObserver((ms) => {
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches('button,[role=button]')) one(n); else if (n.querySelector('button,[role=button]')) fix(n);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
