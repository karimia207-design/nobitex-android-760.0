/* Browser/PWA bootstrap. Requires HTTPS (GitHub Pages is HTTPS). */
(() => {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
      await registration.update().catch(() => {});
      window.NobitexPWA = {
        registration,
        async showNotification(title, body, tag, type = 'info') {
          if (!('Notification' in window) || Notification.permission !== 'granted') return false;
          const reg = await navigator.serviceWorker.ready;
          await reg.showNotification(String(title), {
            body: String(body || ''),
            tag: String(tag || 'nobitex-' + Date.now()),
            icon: './icon.svg', badge: './icon.svg',
            requireInteraction: true,
            renotify: false,
            silent: false,
            vibrate: type === 'buy' ? [250, 120, 250, 120, 350] : [180, 100, 180],
            data: { url: './index.html' }
          });
          return true;
        }
      };
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.dispatchEvent(new CustomEvent('nobitex-pwa-controller-ready'));
      });
    } catch (error) {
      console.warn('ثبت Service Worker ناموفق بود؛ اعلان صفحه در صورت پشتیبانی مرورگر استفاده می‌شود.', error);
    }
  });
})();
