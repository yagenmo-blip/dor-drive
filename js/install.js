/**
 * "Save to home screen" button.
 * - Chrome / Edge / Android: uses the browser's own install prompt (beforeinstallprompt).
 * - iPhone / iPad (Safari) and browsers without a prompt: opens a short how-to dialog instead.
 * - Hidden when the app is already running as an installed app.
 */
let deferredInstallPrompt = null;

function isStandaloneApp() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function detectPlatform() {
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function showInstallButton(show) {
  const btn = document.getElementById('btn-install');
  btn.classList.toggle('hidden', !show);
  btn.classList.toggle('flex', show);
}

function openInstallDialog() {
  const platform = detectPlatform();
  document.querySelectorAll('#install-dialog [data-platform]').forEach(el => {
    el.classList.toggle('hidden', el.dataset.platform !== platform);
  });
  document.getElementById('install-dialog').showModal();
}

function bindInstall() {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker not registered:', err));
  }

  const btn = document.getElementById('btn-install');
  const dialog = document.getElementById('install-dialog');

  // Show the button everywhere except inside the installed app itself
  showInstallButton(!isStandaloneApp());

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    showInstallButton(true);
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    showInstallButton(false);
    showToast('האפליקציה נשמרה! אפשר לפתוח אותה מהמסך הראשי');
  });

  btn.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (outcome !== 'accepted') showToast('אפשר לשמור בכל זמן דרך הכפתור הזה', 'info');
      return;
    }
    openInstallDialog();
  });

  document.getElementById('install-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}
