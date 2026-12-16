/**
 * "Save to home screen" button (phone or computer).
 * - The button opens a dialog where the user picks "phone" or "computer"; the current device is pre-selected.
 * - When the browser offers its own install prompt (Chrome / Edge / Android), the dialog shows
 *   a one-click "save now" button that triggers it.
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

function setInstallTab(tab) {
  document.querySelectorAll('#install-dialog [data-install-tab]').forEach(b => {
    const on = b.dataset.installTab === tab;
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('bg-signal-500', on);
    b.classList.toggle('text-ink-900', on);
    b.classList.toggle('text-slate-300', !on);
  });
  document.querySelectorAll('#install-dialog [data-install-panel]').forEach(p => {
    p.classList.toggle('hidden', p.dataset.installPanel !== tab);
  });
  // The one-click button installs on THIS device, so show it only on this device's tab
  const thisTab = detectPlatform() === 'desktop' ? 'desktop' : 'phone';
  document.getElementById('install-now-box').classList.toggle('hidden', !(deferredInstallPrompt && tab === thisTab));
  // "Send the link to your phone" only makes sense when you are not on a phone
  document.getElementById('install-phone-link').classList.toggle('hidden', thisTab === 'phone');
}

function openInstallDialog() {
  setInstallTab(detectPlatform() === 'desktop' ? 'desktop' : 'phone');
  document.getElementById('install-dialog').showModal();
}

async function runInstallPrompt() {
  if (!deferredInstallPrompt) return;
  const dialog = document.getElementById('install-dialog');
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  dialog.close();
  if (outcome !== 'accepted') showToast('אפשר לשמור בכל זמן דרך הכפתור "שמירה במסך הבית"', 'info');
}

async function copyAppLink() {
  const url = document.getElementById('install-url').textContent.trim();
  try {
    await navigator.clipboard.writeText(url);
    showToast('הקישור הועתק. שלחו אותו לטלפון ופתחו אותו שם');
  } catch (e) {
    // Clipboard blocked: select the text so it can be copied by hand
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('install-url'));
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    showToast('סמנו את הקישור והעתיקו אותו', 'info');
  }
}

function bindInstall() {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker not registered:', err));
  }

  const btn = document.getElementById('btn-install');
  const dialog = document.getElementById('install-dialog');

  // The live address of the app (works for the GitHub Pages site and for local testing)
  document.getElementById('install-url').textContent = location.origin + location.pathname.replace(/index\.html$/, '');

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
    if (dialog.open) dialog.close();
    showToast('האפליקציה נשמרה! אפשר לפתוח אותה מהמסך הראשי');
  });

  btn.addEventListener('click', openInstallDialog);
  document.querySelectorAll('#install-dialog [data-install-tab]').forEach(b => {
    b.addEventListener('click', () => setInstallTab(b.dataset.installTab));
  });
  document.getElementById('install-now').addEventListener('click', runInstallPrompt);
  document.getElementById('install-copy-link').addEventListener('click', copyAppLink);
  document.getElementById('install-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}
