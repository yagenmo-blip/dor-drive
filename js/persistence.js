/**
 * Simulator Settings Persistence + Full Data Backup / Restore (JSON)
 */
const KEY_SIM = 'dordrive_2027_sim_v1';
const BACKUP_VERSION = 1;

// Simulator fields that are saved and restored (everything except checklist/payments)
const SIM_KEYS = [
  'activePreset', 'dadLoan', 'carLoanRate', 'repaymentMode', 'carLoanTerm',
  'dadTarget', 'monthlyLessons', 'lessonPrice', 'monthlyTests',
  'fuelPerLesson', 'salaryTarget', 'carSale', 'carLoan'
  // vatRefund, insurance and other expenses are calculated from the lists in budget.js
];

function getSimSnapshot() {
  const snap = {};
  SIM_KEYS.forEach(k => { snap[k] = state[k]; });
  return snap;
}

// Copies only known keys with the right type, so a broken or foreign file can't corrupt state
function applySimSnapshot(snap) {
  if (!snap || typeof snap !== 'object') return false;
  let applied = 0;
  SIM_KEYS.forEach(k => {
    if (!(k in snap)) return;
    if (typeof snap[k] !== typeof state[k]) return;
    if (typeof snap[k] === 'number' && !Number.isFinite(snap[k])) return;
    state[k] = snap[k];
    applied++;
  });
  if (!['spitzer', 'avalanche'].includes(state.repaymentMode)) state.repaymentMode = 'spitzer';
  if (![36, 48, 60].includes(state.carLoanTerm)) state.carLoanTerm = 48;
  return applied > 0;
}

function saveSimState() {
  try {
    localStorage.setItem(KEY_SIM, JSON.stringify(getSimSnapshot()));
  } catch (e) {
    console.warn('localStorage unavailable');
  }
}

function loadSimState() {
  try {
    const saved = localStorage.getItem(KEY_SIM);
    return saved ? applySimSnapshot(JSON.parse(saved)) : false;
  } catch (e) {
    return false;
  }
}

/**
 * Backup: download all data (settings + checklist + payments) as one JSON file
 */
function exportBackupJSON() {
  try {
    const data = {
      app: 'dor-drive-2027',
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      simulator: getSimSnapshot(),
      budget,
      checklist: state.checklist,
      payments: state.payments
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().split('T')[0];
    link.href = url;
    link.setAttribute('download', `dor_drive_backup_${stamp}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('קובץ הגיבוי ירד בהצלחה');
  } catch (err) {
    console.error('Backup export failed:', err);
    showToast('אירעה שגיאה ביצירת הגיבוי', 'error');
  }
}

function isValidPayment(p) {
  return p && typeof p === 'object'
    && (p.target === 'car' || p.target === 'dad')
    && typeof p.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.date)
    && Number.isFinite(Number(p.amount)) && Number(p.amount) > 0;
}

/**
 * Restore: read a backup JSON file and replace current data with it
 */
function importBackupFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || data.app !== 'dor-drive-2027') {
        showToast('הקובץ אינו גיבוי של דור דרייב', 'error');
        return;
      }

      if (data.simulator) applySimSnapshot(data.simulator);
      if (data.budget) applyBudgetData(data.budget);
      else migrateBudgetFromSim(data.simulator);

      const checklist = {};
      if (data.checklist && typeof data.checklist === 'object') {
        STAGE_A_ITEMS.forEach(item => { checklist[item.id] = !!data.checklist[item.id]; });
      }
      state.checklist = checklist;

      const payments = Array.isArray(data.payments) ? data.payments.filter(isValidPayment) : [];
      state.payments = payments.map(p => ({
        id: typeof p.id === 'string' ? p.id : 'pay_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        target: p.target,
        date: p.date,
        amount: Number(p.amount),
        note: String(p.note ?? '')
      }));

      saveChecklist();
      savePayments();
      saveBudget();
      resetBudgetForm();
      renderBudgetList();
      renderSetupList();
      renderChecklist();
      syncSlidersFromState(); // re-renders everything and saves sim state
      showToast(`הגיבוי שוחזר: ${state.payments.length} תשלומים`);
    } catch (err) {
      console.error('Backup import failed:', err);
      showToast('לא ניתן לקרוא את קובץ הגיבוי', 'error');
    }
  };
  reader.readAsText(file);
}

function bindBackupControls() {
  const input = document.getElementById('backup-file-input');
  document.getElementById('btn-backup-export').addEventListener('click', exportBackupJSON);
  document.getElementById('btn-backup-import').addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    importBackupFile(input.files[0]);
    input.value = '';
  });
}
