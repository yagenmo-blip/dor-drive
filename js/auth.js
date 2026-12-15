/**
 * Login screen (password gate) + sign-out.
 * Note: this is a soft gate for a static site — it keeps casual visitors out, it is not server-side security.
 */
async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function isLocked() {
  return document.documentElement.classList.contains('locked');
}

function unlockApp() {
  document.documentElement.classList.remove('locked');
  // Charts were drawn while hidden (0 size): redraw them now that the app is visible
  switchTab(document.querySelector('.nav-tab.active')?.dataset.tab || 'overview');
  window.dispatchEvent(new Event('resize'));
}

function logout() {
  try {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
  } catch (e) { /* ignore */ }
  document.getElementById('auth-password').value = '';
  document.documentElement.classList.add('locked');
  document.getElementById('auth-password').focus();
}

function bindAuth() {
  const form = document.getElementById('auth-form');
  const input = document.getElementById('auth-password');
  const error = document.getElementById('auth-error');
  const toggle = document.getElementById('auth-toggle');

  toggle.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'הסתר' : 'הצג';
    toggle.setAttribute('aria-pressed', String(show));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.textContent = '';
    if (!window.crypto || !crypto.subtle) {
      error.textContent = 'הדפדפן לא תומך בבדיקת הסיסמה. נסו לפתוח את הקישור בכרום או בספארי.';
      return;
    }
    const hash = await sha256Hex(`${AUTH_SALT}:${input.value}`);
    if (hash !== AUTH_HASH) {
      error.textContent = 'הסיסמה לא נכונה. נסו שוב.';
      input.select();
      return;
    }
    try {
      const store = document.getElementById('auth-remember').checked ? localStorage : sessionStorage;
      store.setItem(AUTH_KEY, AUTH_HASH);
    } catch (err) { /* storage blocked: unlock for this visit only */ }
    input.value = '';
    unlockApp();
    showToast('ברוכים הבאים לדור דרייב!');
  });

  document.getElementById('btn-logout').addEventListener('click', () => {
    logout();
  });

  if (isLocked()) input.focus();
}
