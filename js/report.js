/**
 * Print / PDF Report — a light, print-friendly summary built from the current simulator state.
 * Shown only when printing (see @media print in styles.css). Ctrl+P works too, via beforeprint.
 */
function buildPrintReport() {
  if (document.documentElement.classList.contains('locked')) {
    document.getElementById('print-report').innerHTML = '';
    return;
  }
  const calc = calculateFinancials();
  const pva = calcPlanVsActual(calc.schedule);
  const today = new Date().toLocaleDateString('he-IL');
  const modeText = state.repaymentMode === 'spitzer'
    ? `שפיצר ${state.carLoanTerm} חודשים`
    : 'סילוק מואץ (מפולת)';
  const doneSteps = STAGE_A_ITEMS.filter(i => state.checklist[i.id]).length;

  const row = (label, value) => `<tr><td>${label}</td><td class="num">${value}</td></tr>`;

  const scheduleRows = calc.schedule.map(r => `
    <tr>
      <td>${r.index}</td>
      <td>${r.label}</td>
      <td class="num">${r.carPayment > 0 ? fmtCurrency(r.carPayment) : '—'}</td>
      <td class="num">${r.carInterest > 0 ? fmtCurrency(r.carInterest) : '—'}</td>
      <td class="num">${fmtCurrency(r.carClosing)}</td>
      <td class="num">${r.dadPayment > 0 ? fmtCurrency(r.dadPayment) : '—'}</td>
      <td class="num">${fmtCurrency(r.dadClosing)}</td>
      <td class="num">${fmtCurrency(r.cumulativeReserve)}</td>
    </tr>`).join('');

  document.getElementById('print-report').innerHTML = `
    <header class="pr-head">
      <div>
        <h1>דור דרייב (Dor Drive) — תוכנית עסקית ומתווה החזר חוב 2027</h1>
        <div class="pr-sub">תרחיש: ${calc.scenarioName} • הופק ב-${today}</div>
      </div>
    </header>

    <section class="pr-kpis">
      <div><span>סה״כ קרן חוב</span><strong>${fmtCurrency(calc.totalPrincipal)}</strong></div>
      <div><span>סיום כל החובות</span><strong>${calc.combinedEndDateLabel}</strong></div>
      <div><span>הכנסה נטו חודשית</span><strong>${fmtCurrency(calc.netIncome)}</strong></div>
      <div><span>רזרבה בסיום</span><strong>${fmtCurrency(calc.finalReserve)}</strong></div>
    </section>

    <section class="pr-grid">
      <div>
        <h2>מימון</h2>
        <table class="pr-table">
          ${row('הלוואה מאבא (0%)', fmtCurrency(state.dadLoan))}
          ${row('הלוואת הבנק', fmtCurrency(state.carLoan))}
          ${row('נדרש לפי עלות ההקמה', fmtCurrency(state.carLoanNeeded))}
          ${state.financingGap ? row(state.financingGap > 0 ? 'יתרה לרזרבה בפתיחה' : 'חסר מימון בפתיחה', fmtCurrency(Math.abs(state.financingGap))) : ''}
          ${row('ריבית שנתית', `${state.carLoanRate.toFixed(2)}%`)}
          ${row('מסלול סילוק', modeText)}
          ${row('תקציב החזר חודשי', fmtCurrency(state.dadTarget))}
          ${row('גישור (מע״מ + רכב ישן)', fmtCurrency(calc.bridgeTotal))}
          ${row('סיום הלוואת הבנק', calc.carEndDateLabel)}
          ${row('סיום הלוואה מאבא', calc.dadEndDateLabel)}
          ${row('סה״כ ריבית לבנק', fmtCurrency(calc.totalCarInterestPaid))}
        </table>
      </div>
      <div>
        <h2>רווח והפסד חודשי</h2>
        <table class="pr-table">
          ${row(`הכנסה ברוטו (${state.monthlyLessons} שיעורים × ${state.lessonPrice} ₪ + ${state.monthlyTests} טסטים)`, fmtCurrency(calc.gross))}
          ${row('מע״מ נטו', `-${fmtCurrency(calc.vatNet)}`)}
          ${calc.extraIncome ? row('מתוכה הכנסות נוספות', fmtCurrency(calc.extraIncome)) : ''}
          ${row('ביטוח', `-${fmtCurrency(calc.monthlyInsurance)}`)}
          ${row('דלק', `-${fmtCurrency(calc.monthlyFuel)}`)}
          ${row('הוצאות קבועות נוספות', `-${fmtCurrency(calc.monthlyOtherOpex)}`)}
          ${row('מס הכנסה וב״ל', `-${fmtCurrency(calc.taxAndBL)}`)}
          ${row('<strong>הכנסה נטו</strong>', `<strong>${fmtCurrency(calc.netIncome)}</strong> (${calc.marginPct.toFixed(1)}%)`)}
        </table>
        <h2>ניתוב הנטו</h2>
        <table class="pr-table">
          ${row('משכורת לבית', fmtCurrency(calc.actualSalary))}
          ${row('החזר לבנק', fmtCurrency(calc.initialCarMonthly))}
          ${row('החזר לאבא', fmtCurrency(calc.initialDadMonthly))}
          ${row('רזרבה בעסק', fmtCurrency(calc.monthlyReserveBase))}
        </table>
      </div>
    </section>

    <section class="pr-grid">
      <div>
        <h2>עלות הקמה</h2>
        <table class="pr-table">
          ${budget.setup.map(s => row(escapeHtml(s.name) + (s.vat ? ' (מע״מ מוחזר)' : ''), fmtCurrency(s.amount))).join('')}
          ${row('<strong>סה״כ</strong>', `<strong>${fmtCurrency(state.setupTotal)}</strong>`)}
        </table>
      </div>
      <div>
        <h2>סעיפי הכנסה והוצאה</h2>
        <table class="pr-table">
          ${budget.items.map(it => row(
            `${escapeHtml(it.name)} <span class="pr-sub">(${FREQ_LABELS[it.freq]}, ${itemDatesText(it)})</span>`,
            `${it.kind === 'income' ? '+' : '-'}${fmtCurrency(it.amount)}`
          )).join('') || row('אין סעיפים', '')}
        </table>
      </div>
    </section>

    <section>
      <h2>מעקב בפועל מול התוכנית (נכון ל${ymToHebrew(pva.asOf)})</h2>
      <table class="pr-table">
        <tr><th></th><th class="num">מתוכנן</th><th class="num">שולם בפועל</th><th class="num">פער</th></tr>
        <tr><td>הבנק</td><td class="num">${fmtCurrency(pva.plannedCar)}</td><td class="num">${fmtCurrency(pva.actualCar)}</td><td class="num">${fmtCurrency(pva.diffCar)}</td></tr>
        <tr><td>אבא (0%)</td><td class="num">${fmtCurrency(pva.plannedDad)}</td><td class="num">${fmtCurrency(pva.actualDad)}</td><td class="num">${fmtCurrency(pva.diffDad)}</td></tr>
      </table>
      <div class="pr-sub">לו״ז הקמה: ${doneSteps} מתוך ${STAGE_A_ITEMS.length} משימות הושלמו</div>
    </section>

    <section class="pr-break">
      <h2>לוח סילוקין חודשי</h2>
      <table class="pr-table pr-schedule">
        <thead>
          <tr>
            <th>#</th><th>חודש</th><th class="num">תשלום לבנק</th><th class="num">ריבית</th>
            <th class="num">יתרת הבנק</th><th class="num">תשלום לאבא</th><th class="num">יתרת אבא</th><th class="num">רזרבה</th>
          </tr>
        </thead>
        <tbody>${scheduleRows}</tbody>
      </table>
    </section>
  `;
}

function printReport() {
  buildPrintReport();
  window.print();
}

window.addEventListener('beforeprint', buildPrintReport);
