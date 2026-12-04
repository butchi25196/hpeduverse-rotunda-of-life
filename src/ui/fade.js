// Chuyển cảnh mờ (sách -> sảnh, cổng chính -> sách). Hành động chạy ngay (giữ thứ tự gọi của V5),
// lớp phủ bắt đầu đậm rồi mờ dần, nên không thay đổi luồng logic/tiến độ.
let el = null;
export function fadeTransition(action, ms = 650) {
  if (!el) {
    el = document.createElement('div');
    el.id = 'sceneFade';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:80;pointer-events:none;background:#0d0b08;opacity:0;transition:opacity ease-out';
    document.body.append(el);
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.style.transitionDuration = '0ms';
  el.style.opacity = reduce ? '0' : '1';
  const out = action();
  if (!reduce) requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transitionDuration = ms + 'ms'; el.style.opacity = '0'; }));
  return out;
}
