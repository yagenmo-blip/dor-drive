/**
 * Render Dynamic UI Elements
 */
function updateUI() {
  const calc = calculateFinancials();

  // Header Pills
  document.getElementById('header-active-scenario').textContent = calc.scenarioName;
  document.getElementById('header-opex-quick').textContent = fmtCurrency(calc.totalPrincipal);
  document.getElementById('header-payoff-date').textContent = calc.combinedEndDateLabel;

  // Overview Tab Elements
  document.getElementById('ov-dad-loan-hero').textContent = fmtCurrency(state.dadLoan);
  document.getElementById('ov-car-loan-hero').textContent = fmtCurrency(state.carLoan);
  document.getElementById('ov-car-rate-hero').textContent = state.repaymentMode === 'spitzer'
    ? `ריבית שוק ${state.carLoanRate}% • פריסת ${state.carLoanTerm} חודשים`
    : `ריבית שוק ${state.carLoanRate}% • סילוק מואץ (מפולת)`;

  const cleared = !calc.combinedEndDateLabel.startsWith('לא');
  document.getElementById('ov-hero-end').textContent = cleared ? `ב${calc.combinedEndDateLabel}` : 'רק כשיהיה עודף תזרימי';
  document.getElementById('ov-hero-total').textContent = fmtCurrency(calc.totalPrincipal);
  document.getElementById('ov-hero-budget').textContent = fmtCurrency(calc.availableDebtBudget);
  document.getElementById('ov-tl-months').textContent = `${calc.activeMonths} חודשי החזר`;
  document.getElementById('ov-tl-end').textContent = calc.combinedEndDateLabel;
  document.getElementById('ov-tl-dad-end').textContent = calc.dadEndDateLabel;
  document.getElementById('ov-tl-car-end').textContent = calc.carEndDateLabel;

  document.getElementById('ov-total-loans-card').textContent = fmtCurrency(calc.totalPrincipal);
  document.getElementById('ov-card-dad-loan').textContent = fmtCurrency(state.dadLoan);
  document.getElementById('ov-card-car-loan').textContent = fmtCurrency(state.carLoan);
  document.getElementById('ov-card-car-meta').textContent = state.repaymentMode === 'spitzer'
    ? `ריבית ${state.carLoanRate}% • פריסה ל-${state.carLoanTerm} חודשים`
    : `ריבית ${state.carLoanRate}% • סילוק מואץ (מפולת)`;
  document.getElementById('ov-card-bridge').textContent = fmtCurrency(calc.bridgeTotal);
  document.getElementById('ov-card-bridge-meta').textContent = `${fmtCurrency(state.vatRefund)} מע״מ + ${fmtCurrency(state.carSale)} רכב ישן`;
  document.getElementById('ov-card-total-debt').textContent = fmtCurrency(calc.totalPrincipal);
  document.getElementById('ov-card-payoff-summary').textContent = `סיום מוחלט: ${calc.combinedEndDateLabel}`;

  const grandCap = Math.max(1, calc.totalPrincipal + calc.bridgeTotal);
  document.getElementById('ov-bar-dad').textContent = fmtCurrency(state.dadLoan);
  document.getElementById('ov-bar-car').textContent = fmtCurrency(state.carLoan);
  document.getElementById('ov-bar-bridge').textContent = fmtCurrency(calc.bridgeTotal);
  document.getElementById('ov-bar-dad-fill').style.width = `${((state.dadLoan / grandCap) * 100).toFixed(2)}%`;
  document.getElementById('ov-bar-car-fill').style.width = `${((state.carLoan / grandCap) * 100).toFixed(2)}%`;
  document.getElementById('ov-bar-bridge-fill').style.width = `${((calc.bridgeTotal / grandCap) * 100).toFixed(2)}%`;

  // Simulator Slider Readouts
  document.getElementById('sim-daily-avg-badge').textContent = `ממוצע ~${calc.dailyAvg.toFixed(1)} שיעורים/יום`;
  document.getElementById('slider-total-debt-tag').textContent = fmtCurrency(calc.totalPrincipal);
  document.getElementById('val-dad-loan').textContent = fmtNumber(state.dadLoan);
  const loanInput = document.getElementById('input-car-loan');
  if (document.activeElement !== loanInput) loanInput.value = state.carLoan;
  document.getElementById('val-car-loan-needed').textContent = fmtCurrency(state.carLoanNeeded);
  document.getElementById('val-car-rate').textContent = state.carLoanRate.toFixed(2);

  document.getElementById('car-loan-mode-badge').textContent = state.repaymentMode === 'spitzer'
    ? `שפיצר ${state.carLoanTerm} חודשים`
    : 'סילוק מואץ (מפולת)';

  document.getElementById('val-dad').textContent = fmtNumber(state.dadTarget);
  document.getElementById('val-lessons').textContent = state.monthlyLessons;
  document.getElementById('val-price').textContent = state.lessonPrice;
  document.getElementById('val-tests').textContent = state.monthlyTests;
  document.getElementById('val-tests-rev').textContent = fmtNumber(state.monthlyTests * TEST_PRICE);
  document.getElementById('val-salary').textContent = fmtNumber(state.salaryTarget);

  // Separated Insurance & Fuel Slider Readouts
  document.getElementById('val-annual-ins').textContent = fmtNumber(state.annualInsurance);
  document.getElementById('val-monthly-ins').textContent = fmtNumber(calc.monthlyInsurance);
  document.getElementById('val-fuel-lesson').textContent = state.fuelPerLesson.toFixed(1);
  document.getElementById('formula-lessons').textContent = state.monthlyLessons;
  document.getElementById('formula-fuel-rate').textContent = state.fuelPerLesson.toFixed(1);
  document.getElementById('val-monthly-fuel').textContent = fmtNumber(calc.monthlyFuel);
  document.getElementById('val-other-opex').textContent = fmtNumber(state.otherFixedOpex);
  document.getElementById('val-car-sale').textContent = fmtNumber(state.carSale);
  document.getElementById('val-vat-refund').textContent = fmtNumber(state.vatRefund);
  updateBudgetSummary(calc);

  // Preset Highlighting
  ['rav4', 'realistic', 'negative', 'stress'].forEach(key => {
    const btn = document.getElementById(`preset-${key}`);
    if (state.activePreset === key) {
      btn.className = 'preset-btn text-right p-4 rounded-2xl border-2 border-limePulse-500 bg-limePulse-500/10 transition-all shadow-md';
    } else {
      btn.className = 'preset-btn text-right p-4 rounded-2xl border-2 border-slate-800 hover:border-slate-700 transition-all bg-obsidian-950/70';
    }
  });

  // Dedicated Split Loans Breakdown Card
  document.getElementById('sim-payoff-pill').textContent = `סיום כל החובות: ${calc.combinedEndDateLabel}`;
  document.getElementById('card-car-rate-tag').textContent = `${state.carLoanRate.toFixed(2)}%`;
  document.getElementById('card-car-monthly').innerHTML = `${fmtNumber(calc.initialCarMonthly)} ₪<span class="text-xs font-normal text-slate-400">/חודש</span>`;
  document.getElementById('card-car-principal').textContent = fmtCurrency(state.carLoan);
  document.getElementById('card-car-interest').textContent = fmtCurrency(calc.totalCarInterestPaid);
  document.getElementById('card-car-end-date').textContent = calc.carEndDateLabel;

  document.getElementById('card-dad-monthly').innerHTML = `${fmtNumber(calc.initialDadMonthly)} ₪<span class="text-xs font-normal text-slate-400">/חודש</span>`;
  document.getElementById('card-dad-principal').textContent = fmtCurrency(state.dadLoan);
  document.getElementById('card-dad-end-date').textContent = calc.dadEndDateLabel;

  document.getElementById('card-combined-monthly').innerHTML = `${fmtNumber(calc.availableDebtBudget)} ₪<span class="text-xs font-normal text-slate-400">/חודש</span>`;
  document.getElementById('card-combined-principal').textContent = fmtCurrency(calc.totalPrincipal);
  document.getElementById('card-combined-end-date').textContent = calc.combinedEndDateLabel;

  // Dedicated Vehicle & Business OpEx Breakdown Card
  document.getElementById('opex-total-badge').textContent = fmtCurrency(calc.totalOpex);
  document.getElementById('card-ins-monthly').innerHTML = `${fmtNumber(calc.monthlyInsurance)} ₪<span class="text-xs font-normal text-slate-400">/חודש</span>`;
  document.getElementById('card-ins-annual').textContent = fmtCurrency(state.annualInsurance);

  document.getElementById('card-fuel-lessons-tag').textContent = `${state.monthlyLessons} שיעורים`;
  document.getElementById('card-fuel-monthly').innerHTML = `${fmtNumber(calc.monthlyFuel)} ₪<span class="text-xs font-normal text-slate-400">/חודש</span>`;
  document.getElementById('card-fuel-annual').textContent = fmtCurrency(calc.monthlyFuel * 12);

  document.getElementById('card-other-monthly').innerHTML = `${fmtNumber(calc.monthlyOtherOpex)} ₪<span class="text-xs font-normal text-slate-400">/חודש</span>`;
  document.getElementById('card-other-annual').textContent = fmtCurrency(calc.monthlyOtherOpex * 12);

  // Cross-Scenario Fuel & OpEx Scaling Strip
  const f95 = Math.round(95 * state.fuelPerLesson);
  const f138 = Math.round(138 * state.fuelPerLesson);
  const f182 = Math.round(182 * state.fuelPerLesson);
  document.getElementById('scale-fuel-95').textContent = fmtCurrency(f95);
  document.getElementById('scale-tot-95').textContent = fmtCurrency(calc.fixedOpexSum + f95);
  document.getElementById('scale-fuel-138').textContent = fmtCurrency(f138);
  document.getElementById('scale-tot-138').textContent = fmtCurrency(calc.fixedOpexSum + f138);
  document.getElementById('scale-fuel-182').textContent = fmtCurrency(f182);
  document.getElementById('scale-tot-182').textContent = fmtCurrency(calc.fixedOpexSum + f182);

  // P&L Summary Strip
  document.getElementById('out-gross').textContent = fmtCurrency(calc.gross);
  document.getElementById('out-vat').textContent = `-${fmtCurrency(calc.vatNet)}`;
  document.getElementById('out-fixed-opex').textContent = `-${fmtCurrency(calc.fixedOpexSum)}`;
  document.getElementById('out-fuel-opex').textContent = `-${fmtCurrency(calc.monthlyFuel)}`;
  document.getElementById('out-tax').textContent = `-${fmtCurrency(calc.taxAndBL)}`;
  document.getElementById('out-net').textContent = fmtCurrency(calc.netIncome);
  document.getElementById('out-margin').textContent = `${calc.marginPct.toFixed(1)}%`;

  // Stage D Routing Cards
  document.getElementById('out-salary-actual').textContent = fmtCurrency(calc.actualSalary);
  document.getElementById('out-car-debt-actual').textContent = fmtCurrency(calc.initialCarMonthly);
  document.getElementById('out-dad-actual').textContent = fmtCurrency(calc.initialDadMonthly);
  document.getElementById('out-reserve-actual').textContent = fmtCurrency(calc.monthlyReserveBase);

  document.getElementById('out-salary-status').textContent = calc.actualSalary >= state.salaryTarget
    ? 'מוגנת במלואה (100%)'
    : 'חלקית — ההכנסה נמוכה מהיעד';

  document.getElementById('out-car-debt-status').textContent = state.repaymentMode === 'spitzer'
    ? `שפיצר ${state.carLoanTerm} חודשים (${state.carLoanRate}%)`
    : `סילוק מואץ ראשון (${state.carLoanRate}%)`;

  document.getElementById('out-dad-status').textContent = state.repaymentMode === 'avalanche' && state.carLoan > 0
    ? 'מתחיל מיד עם סגירת הלוואת הבנק'
    : calc.availableDebtBudget >= state.dadTarget
      ? 'יתרת תקציב החוב החודשי (0%)'
      : 'מופחת להגנת משכורת הבית';

  // Tab 3 Amortization KPIs & Table
  document.getElementById('sched-end-date').textContent = calc.combinedEndDateLabel;
  document.getElementById('sched-total-months').textContent = `${calc.activeMonths} חודשי פירעון מאפריל 2027`;
  document.getElementById('sched-car-end').textContent = calc.carEndDateLabel;
  document.getElementById('sched-car-interest').textContent = `סה״כ ריבית מצטברת: ${fmtCurrency(calc.totalCarInterestPaid)}`;
  document.getElementById('sched-dad-end').textContent = calc.dadEndDateLabel;
  document.getElementById('sched-final-reserve').textContent = fmtCurrency(calc.finalReserve);
  document.getElementById('sched-rows-count').textContent = `${calc.schedule.length} חודשים בציר`;

  renderScheduleTable(calc.schedule);
  renderPayments();
  updateCharts(calc);
  saveSimState();
}

/**
 * Render Month-by-Month Combined Amortization Table
 */
function renderScheduleTable(schedule) {
  const tbody = document.getElementById('schedule-table-body');
  tbody.innerHTML = schedule.map((row, idx) => {
    const isLast = row.carClosing === 0 && row.dadClosing === 0 && idx > 1;
    const rowClass = isLast
      ? 'bg-limePulse-500/10 font-bold'
      : 'hover:bg-obsidian-800/60';

    return `
      <tr class="${rowClass}">
        <td class="py-2.5 px-3 text-slate-500 text-xs">${row.index}</td>
        <td class="py-2.5 px-3 font-semibold text-white whitespace-nowrap">${row.label}${row.events && row.events.length ? `<div class="text-[11px] font-normal text-amber-300 whitespace-normal max-w-[14rem]">${row.events.map(escapeHtml).join('<br>')}</div>` : ''}</td>
        <td class="py-2.5 px-3 font-bold text-electricCyan-400">${row.carPayment > 0 ? fmtCurrency(row.carPayment) : '—'}</td>
        <td class="py-2.5 px-3 text-amber-300/90">${row.carInterest > 0 ? fmtCurrency(row.carInterest) : '—'}</td>
        <td class="py-2.5 px-3 font-semibold ${row.carClosing === 0 && idx > 1 ? 'text-electricCyan-300' : 'text-slate-300'}">${fmtCurrency(row.carClosing)}</td>
        <td class="py-2.5 px-3 font-extrabold text-limePulse-500">${row.dadPayment > 0 ? fmtCurrency(row.dadPayment) : '—'}</td>
        <td class="py-2.5 px-3 font-extrabold ${row.dadClosing === 0 && idx > 1 ? 'text-limePulse-400' : 'text-white'}">${fmtCurrency(row.dadClosing)}</td>
        <td class="py-2.5 px-3 font-bold text-electricCyan-300">${fmtCurrency(row.cumulativeReserve)}</td>
      </tr>
    `;
  }).join('');
}

/**
 * Export Combined Amortization Schedule to Excel-friendly UTF-8 BOM CSV
 */
function exportScheduleCSV() {
  try {
    const calc = calculateFinancials();
    const headers = [
      '#',
      'חודש ושנה',
      'תשלום לבנק (₪)',
      'מתוכו ריבית (₪)',
      'יתרת הבנק (₪)',
      'תשלום לאבא 0% (₪)',
      'יתרת חוב לאבא (₪)',
      'הפרשה לרזרבה (₪)',
      'רזרבה צבורה (₪)'
    ];
    const rows = calc.schedule.map(r => [
      r.index,
      `"${r.label}"`,
      Math.round(r.carPayment),
      Math.round(r.carInterest),
      Math.round(r.carClosing),
      Math.round(r.dadPayment),
      Math.round(r.dadClosing),
      Math.round(r.reserveAdded),
      Math.round(r.cumulativeReserve)
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dor_drive_split_schedule_${state.monthlyLessons}_lessons.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('לוח הסילוקין המשולב ירד לאקסל (CSV) בהצלחה!');
  } catch (err) {
    console.error('CSV export failed:', err);
    showToast('אירעה שגיאה בייצוא הקובץ', 'error');
  }
}
