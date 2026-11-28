(() => {
  const notice = document.querySelector('#cookie-notice');
  if (!notice) return;
  const key = 'simplyjulian-cookie-notice-v1';
  let returnFocus;
  // Read only until the visitor explicitly asks to remember a dismissal.
  try { notice.hidden = sessionStorage.getItem(key) === 'dismissed'; } catch { /* Storage is optional. */ }
  document.querySelector('[data-dismiss-cookies]')?.addEventListener('click', () => {
    notice.hidden = true;
    try { sessionStorage.setItem(key, 'dismissed'); } catch { /* Keep the site usable. */ }
    const target = returnFocus?.isConnected ? returnFocus : document.querySelector('#main');
    if (target) { if (!returnFocus) target.setAttribute('tabindex','-1'); target.focus({ preventScroll: true }); }
  });
  document.querySelector('[data-show-cookies]')?.addEventListener('click', () => {
    returnFocus = document.activeElement;
    notice.hidden = false;
    try { sessionStorage.removeItem(key); } catch { /* Keep the site usable. */ }
    notice.scrollIntoView({ block: 'start' });
    notice.querySelector('button')?.focus({ preventScroll: true });
  });
})();
