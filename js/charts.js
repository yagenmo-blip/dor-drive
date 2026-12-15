/**
 * Initialize & Update Chart.js Charts
 */
function initCharts() {
  try {
    Chart.defaults.font.family = "'Heebo', 'Assistant', sans-serif";
    Chart.defaults.color = '#5B6470';

    // 1. Overview 3-Scenario Comparison Bar Chart (Exact PDF Data)
    const ovCtx = document.getElementById('overviewComparisonChart').getContext('2d');
    overviewChart = new Chart(ovCtx, {
      type: 'bar',
      data: {
        labels: ['הקיצון השלילי (4/יום)', 'התרחיש הריאלי (6/יום)', 'תרחיש הלחץ (8/יום)'],
        datasets: [
          {
            label: 'הכנסה ברוטו',
            data: [20332, 31704, 41222],
            backgroundColor: '#17212B',
            borderRadius: 8,
          },
          {
            label: 'הוצאות, מע״מ ומיסים',
            data: [2930 + 2150 + 850, 4024 + 2900 + 3950, 5572 + 3450 + 6230],
            backgroundColor: '#A9B0B8',
            borderRadius: 8,
          },
          {
            label: 'הכנסה נטו (רווח פנוי)',
            data: [14402, 20830, 25970],
            backgroundColor: '#F5B700',
            borderRadius: 8,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', rtl: true, labels: { color: '#17212B' } },
          tooltip: {
            rtl: true,
            callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtCurrency(ctx.raw)}` }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: val => val.toLocaleString('he-IL') + ' ₪' },
            grid: { color: '#E6E2D9' }
          },
          x: { grid: { display: false } }
        }
      }
    });

    // 3. Split Debt Payoff & Reserve Multi-Line Chart
    const tCtx = document.getElementById('payoffTimelineChart').getContext('2d');
    timelineChart = new Chart(tCtx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'יתרת הלוואה מאבא (0% ריבית)',
            data: [],
            borderColor: '#0F766E',
            backgroundColor: 'rgba(15, 118, 110, 0.08)',
            borderWidth: 3,
            fill: true,
            tension: 0.2,
            pointRadius: 2.5,
            pointHoverRadius: 6
          },
          {
            label: 'יתרת הלוואת חברת הרכב',
            data: [],
            borderColor: '#C2410C',
            backgroundColor: 'rgba(194, 65, 12, 0.08)',
            borderWidth: 3,
            fill: true,
            tension: 0.2,
            pointRadius: 2.5,
            pointHoverRadius: 6
          },
          {
            label: 'רזרבה צבורה בעסק (₪)',
            data: [],
            borderColor: '#B58700',
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            borderWidth: 2.5,
            borderDash: [5, 4],
            fill: false,
            tension: 0.25,
            pointRadius: 2,
            pointHoverRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', rtl: true, labels: { color: '#17212B' } },
          tooltip: {
            rtl: true,
            callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtCurrency(ctx.raw)}` }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: val => val.toLocaleString('he-IL') + ' ₪' },
            grid: { color: '#E6E2D9' }
          },
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 12 }
          }
        }
      }
    });
  } catch (err) {
    console.error('Chart initialization failed:', err);
  }
}

function updateCharts(calc) {
  renderMoneyBar(calc);


  if (timelineChart) {
    timelineChart.data.labels = calc.schedule.map(r => r.label);
    timelineChart.data.datasets[0].data = calc.schedule.map(r => r.dadClosing);
    timelineChart.data.datasets[1].data = calc.schedule.map(r => r.carClosing);
    timelineChart.data.datasets[2].data = calc.schedule.map(r => r.cumulativeReserve);
    timelineChart.update();
  }
}

/**
 * "Where every shekel goes" — one stacked bar of the monthly gross, split into
 * home salary, both loan payments, reserve, VAT, tax and running costs. Replaces the old doughnut.
 */
const MONEY_SEGMENTS = [
  { key: 'actualSalary',       label: 'משכורת לבית',     color: '#17212B' },
  { key: 'initialCarMonthly',  label: 'חברת הרכב',       color: '#C2410C' },
  { key: 'initialDadMonthly',  label: 'אבא (0%)',        color: '#0F766E' },
  { key: 'monthlyReserveBase', label: 'רזרבה בעסק',      color: '#F5B700' },
  { key: 'vatNet',             label: 'מע״מ נטו',        color: '#6B7380' },
  { key: 'taxAndBL',           label: 'מס הכנסה וב״ל',   color: '#3F4752' },
  { key: 'monthlyInsurance',   label: 'ביטוח רכב',       color: '#8A929C' },
  { key: 'monthlyFuel',        label: 'דלק',             color: '#A9B0B8' },
  { key: 'monthlyOtherOpex',   label: 'טיפולים ורו״ח',   color: '#CBD0D6' }
];

function renderMoneyBar(calc) {
  const parts = MONEY_SEGMENTS.map(s => ({ ...s, value: Math.max(0, Math.round(calc[s.key] || 0)) }));
  const total = parts.reduce((sum, p) => sum + p.value, 0);

  document.getElementById('money-bar-sub').textContent =
    `${fmtCurrency(calc.gross)} ברוטו בחודש • ${state.monthlyLessons} שיעורים × ${state.lessonPrice} ₪ + ${state.monthlyTests} טסטים`;

  const bar = document.getElementById('money-bar');
  bar.setAttribute('aria-label', 'חלוקת ההכנסה החודשית: ' + parts.filter(p => p.value > 0).map(p => `${p.label} ${fmtCurrency(p.value)}`).join(', '));
  bar.innerHTML = total > 0
    ? parts.filter(p => p.value > 0).map(p =>
        `<div class="h-full transition-all duration-500" style="width:${(p.value / total * 100).toFixed(2)}%;background:${p.color}" title="${p.label}: ${fmtCurrency(p.value)}"></div>`
      ).join('')
    : '';

  document.getElementById('money-legend').innerHTML = parts.map(p => {
    const pct = total > 0 ? Math.round(p.value / total * 100) : 0;
    return `
      <li class="flex items-center justify-between gap-2 ${p.value === 0 ? 'opacity-50' : ''}">
        <span class="flex items-center gap-2 min-w-0">
          <span class="w-3 h-3 rounded-[3px] shrink-0" style="background:${p.color}"></span>
          <span class="text-slate-300">${p.label}</span>
        </span>
        <span class="whitespace-nowrap"><strong class="text-white">${fmtCurrency(p.value)}</strong> <span class="text-xs text-slate-400">${pct}%</span></span>
      </li>`;
  }).join('');
}
