/**
 * "Income & Expenses" tab: add / edit / delete line items and setup (car) costs.
 * Lists are re-rendered only after add/edit/delete, so typing in a field never loses focus.
 */
let budgetEditingId = null;

const KIND_STYLES = {
  expense: 'border-electricCyan-500 bg-electricCyan-500/10 text-electricCyan-400',
  income: 'border-limePulse-500 bg-limePulse-500/10 text-limePulse-500',
  off: 'border-slate-800 bg-obsidian-950 text-slate-400'
};

function budgetFormKind() {
  return document.querySelector('input[name="bud-kind"]:checked').value;
}

function todayYm() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function defaultStartYm() {
  const now = todayYm();
  return now > STEADY_YM ? now : STEADY_YM;
}

// --- Form state ---
function refreshBudgetFormUI() {
  const kind = budgetFormKind();
  const freq = document.getElementById('bud-freq').value;

  document.querySelectorAll('.bud-kind-opt').forEach(label => {
    const input = label.querySelector('input');
    label.className = `bud-kind-opt flex items-center justify-center gap-2 min-h-[44px] rounded-xl border-2 cursor-pointer text-sm font-bold transition-colors ${input.checked ? KIND_STYLES[input.value] : KIND_STYLES.off}`;
  });

  document.getElementById('bud-cat-wrap').classList.toggle('invisible', kind === 'income');
  document.getElementById('bud-end-wrap').classList.toggle('invisible', freq === 'once');
  document.getElementById('bud-start-label').textContent = freq === 'once' ? 'באיזה חודש' : 'החל מחודש';
  document.getElementById('bud-vat-label').textContent = kind === 'income'
    ? 'חייבת במע״מ 18% (כמו שיעורים)'
    : 'כולל מע״מ שמותר לקזז (חשבונית מס)';

  // Live preview of what the item does to a month
  const amount = Number(document.getElementById('bud-amount').value);
  const preview = document.getElementById('bud-preview');
  if (!Number.isFinite(amount) || amount <= 0) {
    preview.textContent = 'הקלידו סכום כדי לראות כמה זה בחודש.';
  } else if (freq === 'once') {
    const start = document.getElementById('bud-start').value;
    preview.textContent = `${fmtCurrency(amount)} פעם אחת${isYm(start) ? `, ב${fmtYm(start)}` : ''}.`;
  } else {
    const per = { monthly: 'כל חודש', quarterly: 'כל רבעון', yearly: 'כל שנה' }[freq];
    preview.textContent = freq === 'monthly'
      ? `${fmtCurrency(amount)} ${per}.`
      : `${fmtCurrency(amount)} ${per} = ${fmtCurrency(amount / FREQ_DIV[freq])} בחודש בממוצע.`;
  }
}

function resetBudgetForm() {
  budgetEditingId = null;
  document.getElementById('budget-form').reset();
  document.querySelector('input[name="bud-kind"][value="expense"]').checked = true;
  document.getElementById('bud-freq').value = 'monthly';
  document.getElementById('bud-start').value = defaultStartYm();
  document.getElementById('budget-form-title').textContent = 'הוספת סעיף';
  document.getElementById('bud-submit').textContent = 'הוספת הסעיף';
  document.getElementById('bud-cancel').classList.add('hidden');
  document.getElementById('bud-error').classList.add('hidden');
  refreshBudgetFormUI();
}

function startEditBudgetItem(id) {
  const it = budget.items.find(x => x.id === id);
  if (!it) return;
  budgetEditingId = id;
  document.querySelector(`input[name="bud-kind"][value="${it.kind}"]`).checked = true;
  document.getElementById('bud-name').value = it.name;
  if (it.kind === 'expense') document.getElementById('bud-cat').value = it.cat;
  document.getElementById('bud-amount').value = it.amount;
  document.getElementById('bud-freq').value = it.freq;
  document.getElementById('bud-start').value = it.start;
  document.getElementById('bud-end').value = it.end || '';
  document.getElementById('bud-vat').checked = it.vat;
  document.getElementById('budget-form-title').textContent = 'עריכת סעיף';
  document.getElementById('bud-submit').textContent = 'שמירת השינויים';
  document.getElementById('bud-cancel').classList.remove('hidden');
  document.getElementById('bud-error').classList.add('hidden');
  refreshBudgetFormUI();
  const form = document.getElementById('budget-form');
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.getElementById('bud-name').focus({ preventScroll: true });
}

function showBudgetError(msg, fieldId) {
  const el = document.getElementById('bud-error');
  el.textContent = msg;
  el.classList.remove('hidden');
  if (fieldId) document.getElementById(fieldId).focus();
}

function submitBudgetForm(e) {
  e.preventDefault();
  const kind = budgetFormKind();
  const freq = document.getElementById('bud-freq').value;
  const name = document.getElementById('bud-name').value.trim();
  const amount = Number(document.getElementById('bud-amount').value);
  const start = document.getElementById('bud-start').value;
  const end = freq === 'once' ? '' : document.getElementById('bud-end').value;

  if (!name) return showBudgetError('כתבו שם לסעיף.', 'bud-name');
  if (!Number.isFinite(amount) || amount <= 0) return showBudgetError('הסכום צריך להיות גדול מאפס.', 'bud-amount');
  if (!isYm(start)) return showBudgetError('בחרו חודש (שנה וחודש).', 'bud-start');
  if (start < PLAN_FIRST_YM) return showBudgetError('התוכנית מתחילה בפברואר 2027. הוצאה לפני כן שייכת לעלות ההקמה למטה.', 'bud-start');
  if (end && (!isYm(end) || end < start)) return showBudgetError('חודש הסיום צריך להיות אחרי חודש ההתחלה.', 'bud-end');

  const item = cleanBudgetItem({
    id: budgetEditingId || newBudgetId('itm'),
    kind,
    cat: document.getElementById('bud-cat').value,
    name,
    amount,
    freq,
    start,
    end,
    vat: document.getElementById('bud-vat').checked
  });
  if (!item) return showBudgetError('משהו בפרטים לא תקין. בדקו ונסו שוב.');

  const wasEditing = !!budgetEditingId;
  if (wasEditing) {
    budget.items = budget.items.map(x => (x.id === item.id ? item : x));
  } else {
    budget.items.push(item);
  }
  saveBudget();
  resetBudgetForm();
  renderBudgetList();
  updateUI();
  showToast(wasEditing ? `"${item.name}" עודכן` : `"${item.name}" נוסף לתוכנית`);
}

function deleteBudgetItem(id) {
  const it = budget.items.find(x => x.id === id);
  if (!it) return;
  if (!confirm(`למחוק את "${it.name}"?`)) return;
  budget.items = budget.items.filter(x => x.id !== id);
  if (budgetEditingId === id) resetBudgetForm();
  saveBudget();
  renderBudgetList();
  updateUI();
  showToast('הסעיף נמחק', 'info');
}

// --- Lists ---
function itemDatesText(it) {
  if (it.freq === 'once') return `ב${fmtYm(it.start)}`;
  const from = it.start <= PLAN_FIRST_YM ? 'מתחילת התוכנית' : `מ${fmtYm(it.start)}`;
  return it.end ? `${from} עד ${fmtYm(it.end)}` : `${from}, ללא סיום`;
}

function itemRowHtml(it) {
  const isIncome = it.kind === 'income';
  const sign = isIncome ? '+' : '−';
  const amountClass = isIncome ? 'text-limePulse-500' : 'text-white';
  const per = { once: '', monthly: '/חודש', quarterly: '/רבעון', yearly: '/שנה' }[it.freq];
  const share = it.freq === 'once' || it.freq === 'monthly'
    ? ''
    : `<div class="text-[11px] text-slate-400">≈ ${fmtCurrency(monthlyShare(it))}/חודש</div>`;
  const vatTag = it.vat
    ? `<span class="px-1.5 py-0.5 rounded-md bg-obsidian-950 border border-slate-800 text-[10px] font-bold text-slate-400">${isIncome ? 'חייב מע״מ' : 'מע״מ מקוזז'}</span>`
    : '';
  const name = escapeHtml(it.name);

  return `
    <li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
      <div class="flex-1 min-w-[10rem]">
        <div class="text-sm font-bold text-white">${name}</div>
        <div class="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-400">
          <span class="px-1.5 py-0.5 rounded-md bg-signal-500/15 text-ink-900 font-bold">${FREQ_LABELS[it.freq]}</span>
          <span>${itemDatesText(it)}</span>
          ${vatTag}
        </div>
      </div>
      <div class="text-left">
        <div class="text-sm font-extrabold ${amountClass} whitespace-nowrap"><bdi>${sign}${fmtNumber(it.amount)}</bdi> ₪<span class="text-[11px] font-normal text-slate-400">${per}</span></div>
        ${share}
      </div>
      <div class="flex items-center gap-1">
        <button type="button" data-bud-edit="${it.id}" class="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-obsidian-800" aria-label="עריכת ${name}">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>
        </button>
        <button type="button" data-bud-delete="${it.id}" class="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-500/10" aria-label="מחיקת ${name}">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>
        </button>
      </div>
    </li>`;
}

function renderBudgetList() {
  const groups = [
    { key: 'income', title: 'הכנסות נוספות', filter: it => it.kind === 'income' },
    ...Object.entries(EXPENSE_CATS).map(([key, title]) => ({
      key, title, filter: it => it.kind === 'expense' && it.cat === key
    }))
  ];
  const html = groups.map(g => {
    const items = budget.items.filter(g.filter).sort((a, b) => a.start.localeCompare(b.start));
    if (!items.length) return '';
    const monthly = items.reduce((s, it) => s + monthlyShare(it), 0);
    return `
      <div>
        <div class="flex items-center justify-between text-xs font-extrabold text-slate-400 border-b border-slate-800 pb-1.5">
          <span>${g.title}</span>
          ${monthly > 0 ? `<span>${fmtCurrency(monthly)}/חודש</span>` : ''}
        </div>
        <ul class="divide-y divide-slate-800">${items.map(itemRowHtml).join('')}</ul>
      </div>`;
  }).join('');

  document.getElementById('budget-list').innerHTML = html ||
    '<p class="text-sm text-slate-400 py-6 text-center">אין עדיין סעיפים. הוסיפו את הראשון בטופס.</p>';
  document.getElementById('bud-count').textContent = `${budget.items.length} סעיפים`;
}

function renderSetupList() {
  document.getElementById('setup-list').innerHTML = budget.setup.map(s => `
    <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-2xl bg-obsidian-950/80 border border-slate-800 p-2.5" data-setup-row="${s.id}">
      <input type="text" maxlength="80" value="${escapeHtml(s.name)}" data-setup-field="name" aria-label="שם סעיף ההקמה"
        class="flex-1 min-w-[10rem] min-h-[44px] rounded-xl border border-slate-700 bg-obsidian-900 px-3 text-sm text-white" />
      <div class="relative w-36">
        <input type="number" inputmode="decimal" min="0" step="100" value="${s.amount}" data-setup-field="amount" aria-label="סכום ב-₪"
          class="w-full min-h-[44px] rounded-xl border border-slate-700 bg-obsidian-900 ps-3 pe-7 text-sm font-bold text-white" />
        <span class="absolute inset-y-0 end-2.5 flex items-center text-xs text-slate-400 pointer-events-none">₪</span>
      </div>
      <label class="flex items-center gap-1.5 text-xs font-bold text-slate-300 min-h-[44px] px-1 cursor-pointer whitespace-nowrap">
        <input type="checkbox" data-setup-field="vat" ${s.vat ? 'checked' : ''} class="w-4 h-4 accent-[#0F766E]" /> מע״מ מוחזר
      </label>
      <button type="button" data-setup-delete="${s.id}" class="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-500/10" aria-label="מחיקת ${escapeHtml(s.name)}">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>
      </button>
    </div>`).join('') || '<p class="text-sm text-slate-400 py-3">אין סעיפי הקמה.</p>';
}

// Called from updateUI() on every recalculation: numbers only, no list re-render
function updateBudgetSummary(calc) {
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

  setTxt('bud-kpi-expense', fmtCurrency(calc.fixedOpexSum));
  setTxt('bud-kpi-income', fmtCurrency(calc.extraIncome));
  const once = budget.items.filter(it => it.freq === 'once');
  const onceExp = once.filter(it => it.kind === 'expense').reduce((s, it) => s + it.amount, 0);
  const onceInc = once.filter(it => it.kind === 'income').reduce((s, it) => s + it.amount, 0);
  setTxt('bud-kpi-once', fmtCurrency(onceExp - onceInc));
  setTxt('bud-kpi-once-sub', once.length
    ? `${once.length} סעיפים${onceInc ? ` (כולל ${fmtCurrency(onceInc)} הכנסות)` : ''}`
    : 'אין סעיפים חד-פעמיים');
  setTxt('bud-kpi-setup', fmtCurrency(state.setupTotal));
  setTxt('bud-kpi-carloan', fmtCurrency(state.carLoan));

  setTxt('setup-total-badge', fmtCurrency(state.setupTotal));
  setTxt('setup-sum-total', fmtCurrency(state.setupTotal));
  setTxt('setup-sum-dad', `-${fmtCurrency(state.dadLoan)}`);
  setTxt('setup-sum-sale', `-${fmtCurrency(state.carSale)}`);
  setTxt('setup-sum-vat', `-${fmtCurrency(state.vatRefund)}`);
  setTxt('setup-sum-loan', fmtCurrency(state.carLoanNeeded));
  setTxt('setup-sum-actual', fmtCurrency(state.carLoan));
  const gap = state.financingGap;
  const gapEl = document.getElementById('setup-sum-gap');
  if (gapEl) {
    gapEl.textContent = gap > 0
      ? `ההלוואה גדולה ב-${fmtCurrency(gap)} ממה שנדרש. העודף נכנס לרזרבה של העסק בחודש ההשקה.`
      : gap < 0
        ? `חסרים ${fmtCurrency(-gap)} כדי לכסות את עלות ההקמה. הסכום יורד מהרזרבה בחודש ההשקה.`
        : 'ההלוואה מכסה בדיוק את עלות ההקמה.';
    gapEl.className = `text-xs font-bold leading-relaxed ${gap < 0 ? 'text-red-400' : gap > 0 ? 'text-limePulse-400' : 'text-slate-300'}`;
  }
  setTxt('setup-sum-note', 'את סכום ההלוואה מהבנק, ההלוואה מאבא ומכירת הרכב הישן משנים בסימולטור.');

  // Simulator + overview readouts
  setTxt('sim-setup-total', fmtCurrency(state.setupTotal));
  setTxt('val-extra-income', fmtNumber(calc.extraIncome));
  setTxt('ov-setup-total', fmtCurrency(state.setupTotal));
  setTxt('ov-setup-list', budget.setup.map(s => `${s.name} ${fmtCurrency(s.amount)}`).join(' + ') || 'אין סעיפי הקמה');
  updateOverviewBudgetTexts();
}

function bindBudget() {
  const form = document.getElementById('budget-form');
  form.addEventListener('submit', submitBudgetForm);
  form.addEventListener('input', refreshBudgetFormUI);
  form.addEventListener('change', refreshBudgetFormUI);
  document.getElementById('bud-cancel').addEventListener('click', resetBudgetForm);

  document.getElementById('budget-list').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-bud-edit]');
    const del = e.target.closest('[data-bud-delete]');
    if (edit) startEditBudgetItem(edit.dataset.budEdit);
    if (del) deleteBudgetItem(del.dataset.budDelete);
  });

  document.getElementById('bud-reset-defaults').addEventListener('click', () => {
    if (!confirm('להחזיר את כל סעיפי ההכנסה וההוצאה ואת עלות ההקמה לברירת המחדל? הסעיפים שהוספתם יימחקו.')) return;
    budget = defaultBudget();
    saveBudget();
    resetBudgetForm();
    renderBudgetList();
    renderSetupList();
    updateUI();
    showToast('הסעיפים הוחזרו לברירת המחדל', 'info');
  });

  // Setup rows: update numbers while typing, without re-rendering the list
  const setupList = document.getElementById('setup-list');
  setupList.addEventListener('input', (e) => {
    const row = e.target.closest('[data-setup-row]');
    const field = e.target.dataset.setupField;
    if (!row || !field) return;
    const item = budget.setup.find(s => s.id === row.dataset.setupRow);
    if (!item) return;
    if (field === 'name') item.name = e.target.value.slice(0, 80);
    if (field === 'amount') {
      const v = Number(e.target.value);
      item.amount = Number.isFinite(v) && v >= 0 ? Math.round(v) : 0;
    }
    if (field === 'vat') item.vat = e.target.checked;
    saveBudget();
    updateUI();
  });
  setupList.addEventListener('click', (e) => {
    const del = e.target.closest('[data-setup-delete]');
    if (!del) return;
    const item = budget.setup.find(s => s.id === del.dataset.setupDelete);
    if (!item || !confirm(`למחוק את "${item.name}" מעלות ההקמה?`)) return;
    budget.setup = budget.setup.filter(s => s.id !== item.id);
    saveBudget();
    renderSetupList();
    updateUI();
  });
  document.getElementById('setup-add').addEventListener('click', () => {
    budget.setup.push({ id: newBudgetId('set'), name: 'סעיף הקמה חדש', amount: 0, vat: true });
    saveBudget();
    renderSetupList();
    updateUI();
    const rows = setupList.querySelectorAll('[data-setup-field="name"]');
    const last = rows[rows.length - 1];
    if (last) { last.focus(); last.select(); }
  });

  // "Go to tab" buttons in the simulator
  document.querySelectorAll('[data-goto-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.gotoTab);
      const anchor = btn.dataset.gotoAnchor && document.getElementById(btn.dataset.gotoAnchor);
      if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  resetBudgetForm();
  renderBudgetList();
  renderSetupList();
}

// Overview texts that mention plan numbers (kept in step with the lists)
function updateOverviewBudgetTexts() {
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const k = n => (n >= 1000 ? `${(Math.round(n / 100) / 10).toLocaleString('he-IL')}K` : fmtNumber(n));
  setTxt('ov-loans-split', `${k(state.dadLoan)} אבא (0%) + ${k(state.carLoan)} בנק`);
  setTxt('ov-bridge-vat', fmtCurrency(state.vatRefund));
  setTxt('ov-bridge-sale', fmtCurrency(state.carSale));
  setTxt('ov-capital-total', fmtCurrency(state.dadLoan + state.carLoan + state.carSale + state.vatRefund));
  const insYear = state.annualInsurance;
  document.querySelectorAll('.preset-ins-text').forEach(el => {
    el.textContent = `${fmtNumber(insYear)} ₪/שנה (${fmtNumber(insYear / 12)} ₪/חודש)`;
  });
}
