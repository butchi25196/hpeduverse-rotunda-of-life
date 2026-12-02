// Quản lý lớp phủ thống nhất (Master Directive mục 9) cho hộp thoại #dialog dùng chung (V5 + LearningHub + trợ giúp HUD).
// Không thay cơ chế mở/đóng của V5 (openDialog/closeDialog, Esc đã có): chỉ bổ sung những gì còn thiếu —
//  • nhớ nút đã mở hộp thoại và trả focus về đó khi đóng (V5 trả về khung 3D);
//  • giữ Tab/Shift+Tab trong hộp thoại (focus trap);
//  • chặn click xuyên: trong lúc hộp thoại mở, thao tác chuột trên khung 3D/HUD phía sau không tới được cảnh.
// Ngăn kéo (Menu, Hồ sơ phòng, Thiết lập, Chọn phòng) do HudShell quản lý; lớp phục dựng T. rex tự có focus trap riêng.
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function initOverlays() {
  const d = document.getElementById('dialog');
  if (!d || d.dataset.overlay) return;
  d.dataset.overlay = 'managed';
  let lastOutside = null, opener = null, wasOpen = d.classList.contains('open');
  const remember = (t) => { if (t && t !== document.body && !d.contains(t) && t.tagName !== 'CANVAS') lastOutside = t; };
  document.addEventListener('focusin', (e) => remember(e.target), true);
  document.addEventListener('pointerdown', (e) => remember(e.target.closest?.(FOCUSABLE)), true);
  new MutationObserver(() => {
    const on = d.classList.contains('open');
    if (on && !wasOpen) { opener = lastOutside; document.body.dataset.overlay = 'dialog'; }
    if (!on && wasOpen) {
      delete document.body.dataset.overlay;
      const o = opener; opener = null;
      // Sau closeDialog() của V5 (focus về khung 3D): nếu hộp thoại được mở từ một nút còn hiển thị, trả focus về nút đó.
      requestAnimationFrame(() => {
        if (o?.isConnected && o.offsetParent && !d.classList.contains('open') && !document.querySelector('.hp-drawer.open, .hp-assembly')) o.focus({ preventScroll: true });
      });
    }
    wasOpen = on;
  }).observe(d, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !d.classList.contains('open')) return;
    const f = [...d.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent || x === document.activeElement);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
  }, true);
  // Chặn click xuyên: sự kiện con trỏ nhắm vào khung 3D khi hộp thoại đang mở thì dừng ở đây.
  for (const type of ['pointerdown', 'click', 'wheel']) {
    document.addEventListener(type, (e) => {
      if (d.classList.contains('open') && e.target?.tagName === 'CANVAS') { e.stopPropagation(); if (type !== 'wheel') e.preventDefault(); }
    }, { capture: true, passive: type === 'wheel' });
  }
  window.rotundaOverlays = () => ({ dialog: d.classList.contains('open'), opener: opener ? (opener.id || opener.className || opener.tagName) : null });
}
