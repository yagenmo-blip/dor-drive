/**
 * Stage A Checklist (localStorage)
 */
function loadChecklist() {
  try {
    const saved = localStorage.getItem(KEY_CHECKLIST);
    state.checklist = saved ? JSON.parse(saved) : {};
  } catch (e) {
    state.checklist = {};
  }
  renderChecklist();
}

function saveChecklist() {
  try {
    localStorage.setItem(KEY_CHECKLIST, JSON.stringify(state.checklist));
  } catch (e) {
    console.warn('localStorage unavailable');
  }
}

function toggleChecklistItem(id) {
  state.checklist[id] = !state.checklist[id];
  saveChecklist();
  renderChecklist();
}

function renderChecklist() {
  const container = document.getElementById('stage-a-checklist');
  let completedCount = 0;

  container.innerHTML = STAGE_A_ITEMS.map(item => {
    const isChecked = !!state.checklist[item.id];
    if (isChecked) completedCount++;

    return `
      <label class="flex items-start gap-3.5 p-4 rounded-2xl border transition-all cursor-pointer ${
        isChecked
          ? 'bg-limePulse-500/10 border-limePulse-500/30'
          : 'bg-obsidian-950/70 border-slate-800 hover:border-slate-700'
      }">
        <input
          type="checkbox"
          ${isChecked ? 'checked' : ''}
          onchange="toggleChecklistItem('${item.id}')"
          class="mt-1 w-5 h-5 rounded-md accent-limePulse-500 cursor-pointer shrink-0"
        />
        <div class="flex-1">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="text-sm font-extrabold ${isChecked ? 'line-through text-slate-500' : 'text-white'}">${item.title}</span>
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${isChecked ? 'bg-limePulse-500/20 text-limePulse-400' : 'bg-obsidian-800 text-electricCyan-400 border border-slate-700'}">${item.timing}</span>
          </div>
          <p class="text-xs mt-1 leading-relaxed ${isChecked ? 'text-slate-500' : 'text-slate-400'}">${item.desc}</p>
        </div>
      </label>
    `;
  }).join('');

  const pct = Math.round((completedCount / STAGE_A_ITEMS.length) * 100);
  document.getElementById('checklist-pct-badge').textContent = `${pct}% הושלם`;
  document.getElementById('checklist-progress-bar').style.width = `${pct}%`;
}

/**
 * Split Actual Debt Repayment Tracker (Car Finance Co. vs Dad 0%)
 */
function loadPayments() {
  try {
    const saved = localStorage.getItem(KEY_PAYMENTS);
    state.payments = saved ? JSON.parse(saved) : [];
  } catch (e) {
    state.payments = [];
  }
  renderPayments();
}

function savePayments() {
  try {
    localStorage.setItem(KEY_PAYMENTS, JSON.stringify(state.payments));
  } catch (e) {
    console.warn('localStorage unavailable');
  }
}

function quickFillPayment(targetVal, dateVal, amountVal, noteVal) {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('pay-target').value = targetVal;
  document.getElementById('pay-date').value = dateVal || today;
  document.getElementById('pay-amount').value = amountVal;
  document.getElementById('pay-note').value = noteVal;
  document.getElementById('pay-amount').focus();
}

function deletePayment(id) {
  state.payments = state.payments.filter(p => p.id !== id);
  savePayments();
  renderPayments();
  showToast('התשלום הוסר מהמעקב', 'info');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderPayments() {
  renderPlanVsActual();
  renderQuickFill();
  const car = calcActualCarBalance();
  const dadPaid = state.payments
    .filter(p => p.target === 'dad')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const carRem = car.remaining;
  const dadRem = Math.max(0, state.dadLoan - dadPaid);
  const totalInitial = Math.max(1, state.carLoan + state.dadLoan);
  const principalPaid = car.principalPaid + (state.dadLoan - dadRem);
  const totalRem = carRem + dadRem;
  const pct = Math.min(100, (principalPaid / totalInitial) * 100);

  document.getElementById('tracker-car-paid').textContent = fmtCurrency(car.paid);
  document.getElementById('tracker-car-interest').textContent = fmtCurrency(car.interestPaid);
  document.getElementById('tracker-car-rem').textContent = fmtCurrency(carRem);
  document.getElementById('tracker-dad-paid').textContent = fmtCurrency(dadPaid);
  document.getElementById('tracker-dad-rem').textContent = fmtCurrency(dadRem);
  document.getElementById('tracker-rem-total').textContent = fmtCurrency(totalRem);
  document.getElementById('tracker-pct-label').textContent = `${pct.toFixed(1)}%`;
  document.getElementById('tracker-progress-bar').style.width = `${pct.toFixed(1)}%`;

  const tbody = document.getElementById('payments-table-body');
  if (state.payments.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="py-8 text-center text-slate-500 text-xs">
          טרם נרשמו תשלומים בפועל. בחרו יעד (חברת הרכב או אבא) והזינו תשלום למעקב שוטף.
        </td>
      </tr>
    `;
    return;
  }

  const sorted = [...state.payments].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  tbody.innerHTML = sorted.map(p => {
    const isCar = p.target === 'car';
    const badge = isCar
      ? '<span class="px-2 py-0.5 text-[11px] font-bold rounded-full bg-electricCyan-500/15 text-electricCyan-400 border border-electricCyan-500/30">חברת הרכב</span>'
      : '<span class="px-2 py-0.5 text-[11px] font-bold rounded-full bg-limePulse-500/15 text-limePulse-400 border border-limePulse-500/30">אבא (0%)</span>';

    return `
      <tr class="hover:bg-obsidian-800/60">
        <td class="py-2.5 px-3.5 whitespace-nowrap">${badge}</td>
        <td class="py-2.5 px-3.5 text-xs font-semibold text-slate-400 whitespace-nowrap">${p.date}</td>
        <td class="py-2.5 px-3.5 text-sm font-medium text-white">${escapeHtml(p.note)}</td>
        <td class="py-2.5 px-3.5 font-extrabold ${isCar ? 'text-electricCyan-400' : 'text-limePulse-500'} whitespace-nowrap">${fmtCurrency(p.amount)}</td>
        <td class="py-2.5 px-3.5 text-center">
          <button onclick="deletePayment('${p.id}')" class="text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 px-2.5 py-1 rounded-lg transition-colors">
            מחק
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function bindTrackerForm() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('pay-date').value = today;

  document.getElementById('payment-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const target = document.getElementById('pay-target').value;
    const date = document.getElementById('pay-date').value;
    const amount = Number(document.getElementById('pay-amount').value);
    const note = document.getElementById('pay-note').value.trim();

    if (!date || !amount || amount <= 0 || !note) {
      showToast('נא למלא יעד, תאריך, סכום חיובי והערה', 'error');
      return;
    }

    state.payments.push({
      id: 'pay_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      target,
      date,
      amount,
      note
    });

    savePayments();
    renderPayments();
    document.getElementById('pay-amount').value = '';
    document.getElementById('pay-note').value = '';
    const targetLabel = target === 'car' ? 'לחברת הרכב' : 'לאבא';
    showToast(`נרשם תשלום של ${fmtCurrency(amount)} ${targetLabel}!`);
  });

  document.getElementById('btn-reset-tracker').addEventListener('click', () => {
    state.payments = [];
    state.checklist = {};
    savePayments();
    saveChecklist();
    renderPayments();
    renderChecklist();
    showToast('נתוני המעקב והצ׳ק-ליסט אופסו בהצלחה', 'info');
  });
}

/**
 * Actual car-loan balance from logged payments.
 * Interest accrues monthly on the remaining principal from April 2027 (first payment month,
 * same as the amortization schedule). Each payment covers accrued interest first, then principal.
 */
const CAR_INTEREST_START_YM = '2027-04';

function nextYM(ym) {
  let [y, m] = ym.split('-').map(Number);
  m++;
  if (m > 12) { m = 1; y++; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

function calcActualCarBalance() {
  const carPayments = state.payments.filter(p => p.target === 'car');
  const paid = carPayments.reduce((s, p) => s + Number(p.amount), 0);
  if (carPayments.length === 0 || state.carLoan <= 0) {
    return { paid, interestPaid: 0, principalPaid: 0, remaining: Math.max(0, state.carLoan) };
  }

  const byMonth = {};
  carPayments.forEach(p => {
    const ym = p.date.slice(0, 7);
    byMonth[ym] = (byMonth[ym] || 0) + Number(p.amount);
  });
  const months = Object.keys(byMonth).sort();
  const lastYM = months[months.length - 1];
  const r = (state.carLoanRate / 100) / 12;

  let remaining = state.carLoan;
  let owedInterest = 0;
  let interestPaid = 0;
  // Walk every month from the first relevant one to the last payment, so months with no payment still accrue interest
  let ym = months[0] < CAR_INTEREST_START_YM ? months[0] : CAR_INTEREST_START_YM;
  for (let guard = 0; ym <= lastYM && guard < 600; guard++, ym = nextYM(ym)) {
    if (ym >= CAR_INTEREST_START_YM && remaining > 0) owedInterest += remaining * r;
    const pay = byMonth[ym] || 0;
    const toInterest = Math.min(pay, owedInterest);
    owedInterest -= toInterest;
    interestPaid += toInterest;
    remaining = Math.max(0, remaining - (pay - toInterest));
  }

  return {
    paid,
    interestPaid,
    principalPaid: state.carLoan - remaining,
    remaining: remaining + owedInterest // unpaid accrued interest is still owed
  };
}

/**
 * Quick-fill buttons: amounts come from the amortization schedule row of this month
 * (or the first payment month, April 2027, if the plan hasn't started yet).
 */
function renderQuickFill() {
  const calc = calculateFinancials();
  const payRows = calc.schedule.filter(r => r.carPayment > 0 || r.dadPayment > 0);
  const nowYM = currentYM();
  const row = payRows.find(r => r.ym === nowYM)
    || (payRows.length && nowYM < payRows[0].ym ? payRows[0] : null);

  const setBtn = (id, target, amount, label, note) => {
    const btn = document.getElementById(id);
    const amt = Math.round(amount);
    btn.classList.toggle('hidden', amt <= 0);
    btn.textContent = `+ ${label} (${fmtCurrency(amt)})`;
    btn.onclick = () => quickFillPayment(target, '', amt, note);
  };

  const dadRemaining = state.dadLoan;
  document.getElementById('qf-month').textContent = row ? `(לפי התוכנית ל${row.label})` : '';
  document.getElementById('qf-done').classList.toggle('hidden', !!row || payRows.length === 0);

  setBtn('qf-car', 'car', row ? row.carPayment : 0, 'תשלום לחברת הרכב', `תשלום ${row ? row.label : ''} לחברת הרכב`);
  setBtn('qf-dad', 'dad', row ? row.dadPayment : 0, 'החזר חודשי לאבא', `החזר ${row ? row.label : ''} לאבא`);
  setBtn('qf-dad-full', 'dad', row && dadRemaining > 0 ? state.dadTarget : 0, 'תקציב מלא לאבא', `החזר מלא לאבא ${row ? row.label : ''}`);
}
