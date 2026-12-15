/**
 * Tracking vs. Plan: logged payments compared with the simulator's amortization schedule
 */
let planVsActualChart = null;

function currentYM() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function ymToHebrew(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${HEBREW_MONTHS[m - 1]} ${y}`;
}

/**
 * Builds month-by-month planned vs. actual cumulative payments.
 * "As of" month = this month, or the latest logged payment if it is later.
 */
function calcPlanVsActual(schedule) {
  const latestPaymentYM = state.payments.reduce((max, p) => {
    const ym = (p.date || '').slice(0, 7);
    return ym > max ? ym : max;
  }, '');
  const asOf = latestPaymentYM > currentYM() ? latestPaymentYM : currentYM();
  const firstYM = schedule[0].ym;

  const paidUpTo = (ym, target) => state.payments
    .filter(p => p.target === target && (p.date || '').slice(0, 7) <= ym)
    .reduce((s, p) => s + Number(p.amount), 0);

  let planCar = 0;
  let planDad = 0;
  const points = schedule.map(row => {
    planCar += row.carPayment;
    planDad += row.dadPayment;
    const reached = row.ym <= asOf;
    return {
      label: row.label,
      ym: row.ym,
      planned: planCar + planDad,
      actual: reached ? paidUpTo(row.ym, 'car') + paidUpTo(row.ym, 'dad') : null,
      planCar,
      planDad
    };
  });

  // Planned totals at the "as of" month (0 before the plan starts, full plan after it ends)
  const reachedPoints = points.filter(p => p.ym <= asOf);
  const atAsOf = reachedPoints.length ? reachedPoints[reachedPoints.length - 1] : { planCar: 0, planDad: 0 };

  const actualCar = paidUpTo(asOf, 'car');
  const actualDad = paidUpTo(asOf, 'dad');

  return {
    asOf,
    beforePlan: asOf < firstYM,
    plannedCar: atAsOf.planCar,
    plannedDad: atAsOf.planDad,
    actualCar,
    actualDad,
    diffCar: actualCar - atAsOf.planCar,
    diffDad: actualDad - atAsOf.planDad,
    diffTotal: (actualCar + actualDad) - (atAsOf.planCar + atAsOf.planDad),
    points
  };
}

function diffBadge(diff) {
  if (Math.abs(diff) < 1) {
    return '<span class="text-slate-300 font-bold">בדיוק לפי התוכנית</span>';
  }
  return diff > 0
    ? `<span class="text-limePulse-400 font-bold">▲ ${fmtCurrency(diff)} לפני התוכנית</span>`
    : `<span class="text-rose-400 font-bold">▼ ${fmtCurrency(-diff)} מאחורי התוכנית</span>`;
}

function renderPlanVsActual() {
  const calc = calculateFinancials();
  const pva = calcPlanVsActual(calc.schedule);

  document.getElementById('pva-asof').textContent = `נכון ל${ymToHebrew(pva.asOf)}`;
  document.getElementById('pva-plan-car').textContent = fmtCurrency(pva.plannedCar);
  document.getElementById('pva-actual-car').textContent = fmtCurrency(pva.actualCar);
  document.getElementById('pva-diff-car').innerHTML = diffBadge(pva.diffCar);
  document.getElementById('pva-plan-dad').textContent = fmtCurrency(pva.plannedDad);
  document.getElementById('pva-actual-dad').textContent = fmtCurrency(pva.actualDad);
  document.getElementById('pva-diff-dad').innerHTML = diffBadge(pva.diffDad);

  const status = document.getElementById('pva-status');
  if (pva.beforePlan && state.payments.length === 0) {
    status.className = 'text-xs font-extrabold px-3 py-1 rounded-full bg-obsidian-800 text-slate-300 border border-slate-700';
    status.textContent = 'התשלומים מתחילים באפריל 2027';
  } else if (pva.diffTotal >= -1) {
    status.className = 'text-xs font-extrabold px-3 py-1 rounded-full bg-limePulse-500/15 text-limePulse-400 border border-limePulse-500/30';
    status.textContent = pva.diffTotal > 1 ? `לפני התוכנית ב-${fmtCurrency(pva.diffTotal)}` : 'עומד בתוכנית';
  } else {
    status.className = 'text-xs font-extrabold px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30';
    status.textContent = `פיגור של ${fmtCurrency(-pva.diffTotal)}`;
  }

  if (planVsActualChart) {
    planVsActualChart.data.labels = pva.points.map(p => p.label);
    planVsActualChart.data.datasets[0].data = pva.points.map(p => p.planned);
    planVsActualChart.data.datasets[1].data = pva.points.map(p => p.actual);
    planVsActualChart.update();
  }

  return pva;
}

function initPlanVsActualChart() {
  try {
    const ctx = document.getElementById('planVsActualChart').getContext('2d');
    planVsActualChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'מתוכנן (מצטבר)',
            data: [],
            borderColor: '#8A929C',
            borderDash: [6, 4],
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
            tension: 0.1
          },
          {
            label: 'שולם בפועל (מצטבר)',
            data: [],
            borderColor: '#0F766E',
            backgroundColor: 'rgba(15, 118, 110, 0.10)',
            borderWidth: 3,
            pointRadius: 2,
            fill: true,
            tension: 0.1,
            spanGaps: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', rtl: true, labels: { color: '#17212B', boxWidth: 12 } },
          tooltip: {
            rtl: true,
            callbacks: { label: c => c.raw == null ? null : `${c.dataset.label}: ${fmtCurrency(c.raw)}` }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: v => v.toLocaleString('he-IL') + ' ₪' },
            grid: { color: '#E6E2D9' }
          },
          x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } }
        }
      }
    });
  } catch (err) {
    console.error('Plan vs actual chart failed:', err);
  }
}
