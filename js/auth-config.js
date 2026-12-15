/**
 * Password gate config.
 * Only a SHA-256 hash of "<salt>:<password>" is stored here — never the password itself.
 * To change the password: compute the hash of  dordrive-2027:<new password>  and paste it below
 * (see README, "החלפת סיסמה").
 */
const AUTH_SALT = 'dordrive-2027';
const AUTH_HASH = '5af2bbb228f67dbc55b66faa56f6b6178cf2ea88ea6d0573f096c0fa020e84bb';
const AUTH_KEY = 'dordrive_auth_v1';

// Runs in <head>: unlock right away for a device that was remembered, so the app doesn't flash the login screen
(function () {
  try {
    if (localStorage.getItem(AUTH_KEY) === AUTH_HASH || sessionStorage.getItem(AUTH_KEY) === AUTH_HASH) {
      document.documentElement.classList.remove('locked');
    }
  } catch (e) { /* storage blocked: stay locked */ }
})();
