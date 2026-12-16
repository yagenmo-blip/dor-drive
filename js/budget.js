/**
 * Income & Expense Management + Setup (car) Costs
 *
 * Two lists the user controls:
 *  - budget.setup : one-time setup costs at purchase (car price, pedals, cameras...).
 *                   Their total sets how much is needed from the bank:
 *                   carLoanNeeded = setup total - dad loan - old car sale - VAT refund (VAT of items marked "vat").
 *                   The actual bank loan (state.carLoan) is set by the user; the difference
 *                   (financingGap) goes into / comes out of the business reserve at launch.
 *  - budget.items : running income / expense line items. Each has a frequency
 *                   (once / monthly / quarterly / yearly), a start month and an optional end month.
 *
 * How items enter the plan:
 *  - Recurring items are spread evenly per month (yearly / 12, quarterly / 3) while they are active,
 *    the way a business sets money aside for them.
 *  - One-time items hit the P&L in full in their month (in the payoff schedule).
 *  - Expenses marked "vat" are VAT-deductible (input VAT); income marked "vat" carries 18% output VAT.
 */
const KEY_BUDGET = 'dordrive_2027_budget_v1';
const PLAN_FIRST_YM = '2027-02';      // launch month (first schedule row)
const STEADY_YM = '2027-04';          // first repayment month = the "typical month" in the simulator
const VAT_RATE = 18;

const FREQ_LABELS = { once: 'חד-פעמי', monthly: 'חודשי', quarterly: 'רבעוני', yearly: 'שנתי' };
const FREQ_DIV = { monthly: 1, quarterly: 3, yearly: 12 };
const EXPENSE_CATS = {
  insurance: 'ביטוח',
  car: 'רכב ותחזוקה',
  business: 'עסק ומשרד',
  other: 'אחר'
};

function defaultBudget() {
  return {
    setup: [
      { id: 'set_car', name: 'מחיר הרכב (Toyota RAV4)', amount: 220000, vat: true },
      { id: 'set_gear', name: 'דוושות כפולות, מראות, מצלמות "ברוש" וביטוח ראשוני', amount: 30000, vat: false }
    ],
    items: [
      { id: 'itm_ins', kind: 'expense', cat: 'insurance', name: 'ביטוח חובה + מקיף להוראה', amount: 11400, freq: 'yearly', start: PLAN_FIRST_YM, end: '', vat: false },
      { id: 'itm_maint', kind: 'expense', cat: 'car', name: 'טיפולים, צמיגים ורישוי', amount: 385, freq: 'monthly', start: PLAN_FIRST_YM, end: '', vat: true },
      { id: 'itm_cpa', kind: 'expense', cat: 'business', name: 'רו״ח ועמלות בנק', amount: 165, freq: 'monthly', start: PLAN_FIRST_YM, end: '', vat: false }
    ]
  };
}

let budget = defaultBudget();

function newBudgetId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function isYm(v) {
  return typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

function fmtYm(ym) {
  if (!isYm(ym)) return '';
  const [y, m] = ym.split('-').map(Number);
  return `${HEBREW_MONTHS[m - 1]} ${y}`;
}

// --- Validation (used for localStorage and backup files) ---
function cleanSetupItem(s) {
  if (!s || typeof s !== 'object') return null;
  const amount = Number(s.amount);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return {
    id: typeof s.id === 'string' ? s.id : newBudgetId('set'),
    name: String(s.name ?? '').slice(0, 80) || 'סעיף הקמה',
    amount: Math.round(amount),
    vat: !!s.vat
  };
}

function cleanBudgetItem(it) {
  if (!it || typeof it !== 'object') return null;
  const amount = Number(it.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (!['income', 'expense'].includes(it.kind)) return null;
  if (!FREQ_LABELS[it.freq]) return null;
  if (!isYm(it.start)) return null;
  const end = it.freq !== 'once' && isYm(it.end) && it.end >= it.start ? it.end : '';
  return {
    id: typeof it.id === 'string' ? it.id : newBudgetId('itm'),
    kind: it.kind,
    cat: it.kind === 'income' ? 'income' : (EXPENSE_CATS[it.cat] ? it.cat : 'other'),
    name: String(it.name ?? '').slice(0, 80) || (it.kind === 'income' ? 'הכנסה' : 'הוצאה'),
    amount: Math.round(amount * 100) / 100,
    freq: it.freq,
    start: it.start,
    end,
    vat: !!it.vat
  };
}

function applyBudgetData(data) {
  if (!data || typeof data !== 'object') return false;
  const setup = Array.isArray(data.setup) ? data.setup.map(cleanSetupItem).filter(Boolean) : null;
  const items = Array.isArray(data.items) ? data.items.map(cleanBudgetItem).filter(Boolean) : null;
  if (!setup && !items) return false;
  budget = { setup: setup || [], items: items || [] };
  return true;
}

function saveBudget() {
  try {
    localStorage.setItem(KEY_BUDGET, JSON.stringify(budget));
  } catch (e) {
    console.warn('localStorage unavailable');
  }
}

function loadBudget() {
  try {
    const saved = localStorage.getItem(KEY_BUDGET);
    if (saved && applyBudgetData(JSON.parse(saved))) return true;
  } catch (e) { /* fall back to defaults */ }
  budget = defaultBudget();
  return false;
}

// --- Math used by the calculation engine ---
function itemActiveIn(item, ym) {
  if (item.freq === 'once') return item.start === ym;
  return item.start <= ym && (!item.end || ym <= item.end);
}

// Monthly share of a recurring item (0 for one-time items)
function monthlyShare(item) {
  return item.freq === 'once' ? 0 : item.amount / FREQ_DIV[item.freq];
}

/**
 * Totals of all items for one month.
 * includeOnce=false gives the "typical month" (recurring only), used for the simulator cards.
 */
function budgetForMonth(ym, includeOnce = true) {
  const r = { insurance: 0, otherOpex: 0, vatDeductible: 0, income: 0, incomeVat: 0, events: [] };
  budget.items.forEach(it => {
    if (!itemActiveIn(it, ym)) return;
    let amt;
    if (it.freq === 'once') {
      if (!includeOnce) return;
      amt = it.amount;
      r.events.push(`${it.name}: ${it.kind === 'income' ? 'הכנסה' : 'הוצאה'} של ${fmtCurrency(it.amount)}`);
    } else {
      amt = monthlyShare(it);
    }
    if (it.kind === 'income') {
      r.income += amt;
      if (it.vat) r.incomeVat += amt;
    } else {
      if (it.cat === 'insurance') r.insurance += amt;
      else r.otherOpex += amt;
      if (it.vat) r.vatDeductible += amt;
    }
  });
  return r;
}

function setupTotals() {
  const total = budget.setup.reduce((s, x) => s + x.amount, 0);
  const vatBase = budget.setup.filter(x => x.vat).reduce((s, x) => s + x.amount, 0);
  return { total, vatRefund: Math.round(vatBase * VAT_RATE / (100 + VAT_RATE)) };
}

/**
 * Pushes the user's lists into the simulator state, so every existing screen
 * (overview, loans card, tracker, report) uses the same numbers.
 */
function syncBudgetToState() {
  const s = setupTotals();
  const typical = budgetForMonth(STEADY_YM, false);
  state.setupTotal = s.total;
  state.vatRefund = s.vatRefund;
  state.carLoanNeeded = Math.max(0, Math.round(s.total - state.dadLoan - state.carSale - s.vatRefund));
  // + money left after paying for the setup, − setup cost the financing does not cover
  state.financingGap = Math.round(state.dadLoan + state.carLoan + state.carSale + s.vatRefund - s.total);
  state.annualInsurance = Math.round(typical.insurance * 12);
  state.otherFixedOpex = Math.round(typical.otherOpex);
}

// One-time items of a month as a net amount (+income / −expense) with labels. Used for the setup months (Feb–Mar 2027).
function onceItemsIn(ym) {
  const res = { net: 0, events: [] };
  budget.items.forEach(it => {
    if (it.freq !== 'once' || it.start !== ym) return;
    res.net += it.kind === 'income' ? it.amount : -it.amount;
    res.events.push(`${it.name}: ${it.kind === 'income' ? 'הכנסה' : 'הוצאה'} של ${fmtCurrency(it.amount)}`);
  });
  return res;
}

/**
 * First run after this update (no saved lists yet): carry over insurance / other-expense values
 * that were set with the old simulator sliders, so nothing the user changed is lost.
 */
function migrateBudgetFromSim(sim) {
  if (!sim || typeof sim !== 'object') return;
  const ins = Number(sim.annualInsurance);
  const other = Number(sim.otherFixedOpex);
  const find = id => budget.items.find(x => x.id === id);
  if (Number.isFinite(ins) && ins > 0 && find('itm_ins')) find('itm_ins').amount = Math.round(ins);
  if (Number.isFinite(other) && other > 0 && find('itm_maint') && find('itm_cpa')) {
    find('itm_maint').amount = Math.round(other * 0.7);
    find('itm_cpa').amount = Math.round(other) - Math.round(other * 0.7);
  }
}

function loadBudgetOrMigrate() {
  if (loadBudget()) return;
  try {
    const sim = JSON.parse(localStorage.getItem('dordrive_2027_sim_v1') || 'null');
    migrateBudgetFromSim(sim);
  } catch (e) { /* keep defaults */ }
}
