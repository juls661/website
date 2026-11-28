(() => {
  let loading;
  let widget;
  let container;
  let cancel;
  const unavailable = () => Object.assign(new Error('Security check unavailable.'), { code: 'challenge_unavailable' });
  function load() {
    if (window.turnstile?.render) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(() => { script.remove(); loading = undefined; reject(unavailable()); }, 12000);
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => {
        clearTimeout(timer);
        if (window.turnstile?.render) resolve();
        else { loading = undefined; reject(unavailable()); }
      };
      script.onerror = () => { clearTimeout(timer); script.remove(); loading = undefined; reject(unavailable()); };
      document.head.append(script);
    });
    return loading;
  }
  function reset() {
    if (cancel) { cancel(); cancel = undefined; }
    if (widget !== undefined) {
      try { window.turnstile?.remove(widget); } catch { /* Already removed by the provider. */ }
      widget = undefined;
    }
    if (container) container.hidden = true;
  }
  async function getToken(sitekey, target) {
    if (!/^0x[A-Za-z0-9_-]{22}$/.test(sitekey || '') || !target) throw unavailable();
    reset();
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => finish(undefined), 120000);
      function finish(token) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cancel = undefined;
        if (typeof token === 'string' && token.length > 0 && token.length <= 2048) resolve(token);
        else reject(unavailable());
      }
      cancel = () => finish(undefined);
      load().then(() => {
        if (settled) return;
        container = target;
        container.hidden = false;
        widget = window.turnstile.render(container, {
          sitekey, action: 'contact', size: 'compact', theme: 'light', appearance: 'interaction-only', retry: 'never',
          callback: token => finish(token), 'error-callback': () => finish(undefined),
          'expired-callback': () => finish(undefined), 'timeout-callback': () => finish(undefined)
        });
      }).catch(() => finish(undefined));
    });
  }
  window.ContactChallenge = { getToken, reset };
})();
