/**
 * Formatting Helpers
 */
function fmtCurrency(num) {
  return Math.round(num).toLocaleString('he-IL') + ' ₪';
}

function fmtNumber(num) {
  return Math.round(num).toLocaleString('he-IL');
}

/**
 * Toast Notification Utility
 */
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  const colors = type === 'error'
    ? 'bg-rose-600 text-paper'
    : type === 'info'
      ? 'bg-ink-900 text-paper'
      : 'bg-limePulse-500 text-paper';

  toast.className = `${colors} px-4 py-3 rounded-2xl shadow-xl text-sm font-extrabold flex items-center gap-2 pointer-events-auto transition-all duration-300 transform translate-y-2 opacity-0`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

/**
 * Tab Navigation
 */
function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
  const targetPanel = document.getElementById(`tab-${tabId}`);
  if (targetPanel) targetPanel.classList.add('active');

  document.querySelectorAll('.nav-tab').forEach(btn => {
    if (btn.dataset.tab === tabId) {
      btn.className = 'nav-tab active flex items-center px-5 min-h-[44px] rounded-full text-sm font-bold whitespace-nowrap transition-colors bg-signal-500 text-ink-900';
    } else {
      btn.className = 'nav-tab flex items-center px-5 min-h-[44px] rounded-full text-sm font-medium whitespace-nowrap transition-colors border border-ink-700 text-paper hover:bg-ink-800';
    }
  });

  if (tabId === 'overview' && overviewChart) overviewChart.resize();
  if (tabId === 'schedule' && timelineChart) timelineChart.resize();
  if (tabId === 'tracker' && planVsActualChart) planVsActualChart.resize();
}
