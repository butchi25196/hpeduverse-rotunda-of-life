// Giai đoạn 1 (brief nâng cấp): công cụ dành cho lập trình viên (nạp GLB/MP3 thủ công, ghi chú hiệu chuẩn,
// trạng thái tài nguyên, nhãn bản nháp…) chỉ hiện khi chạy `vite` dev hoặc khi URL có `?dev=1`.
// Học sinh dùng bản build production nên không thấy các phần này.
export const DEV_MODE = (() => {
  try { if (import.meta.env && import.meta.env.DEV) return true; } catch { /* không có import.meta.env */ }
  try { return new URLSearchParams(globalThis.location?.search || '').get('dev') === '1'; } catch { return false; }
})();

// Lớp `hp-dev` trên <html> để CSS ẩn/hiện các phần tử `.dev-only`.
try { if (DEV_MODE) document.documentElement.classList.add('hp-dev'); } catch { /* môi trường không có DOM */ }

/** Trả về chuỗi HTML chỉ khi ở chế độ dev (dùng trong template string). */
export const devHtml = (html) => (DEV_MODE ? html : '');
