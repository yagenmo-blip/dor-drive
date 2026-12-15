/**
 * Repayment Mode & Term Controls
 */
function setRepaymentMode(mode) {
  state.repaymentMode = mode;
  const btnSpitzer = document.getElementById('mode-spitzer');
  const btnAvalanche = document.getElementById('mode-avalanche');
  const termsRow = document.getElementById('spitzer-terms-row');
  const avalancheHelper = document.getElementById('avalanche-helper-text');

  if (mode === 'spitzer') {
    btnSpitzer.className = 'py-2 px-2.5 rounded-xl text-xs font-extrabold border border-electricCyan-500 bg-electricCyan-500/15 text-electricCyan-300 transition-all';
    btnAvalanche.className = 'py-2 px-2.5 rounded-xl text-xs font-bold border border-slate-700 bg-obsidian-900 text-slate-400 hover:text-white transition-all';
    termsRow.classList.remove('hidden');
    avalancheHelper.classList.add('hidden');
  } else {
    btnAvalanche.className = 'py-2 px-2.5 rounded-xl text-xs font-extrabold border border-limePulse-500 bg-limePulse-500/15 text-limePulse-400 transition-all';
    btnSpitzer.className = 'py-2 px-2.5 rounded-xl text-xs font-bold border border-slate-700 bg-obsidian-900 text-slate-400 hover:text-white transition-all';
    termsRow.classList.add('hidden');
    avalancheHelper.classList.remove('hidden');
  }
  updateUI();
}

function setCarLoanTerm(term) {
  state.carLoanTerm = term;
  [36, 48, 60].forEach(t => {
    const el = document.getElementById(`term-${t}`);
    if (t === term) {
      el.className = 'term-btn py-1.5 rounded-lg text-xs font-extrabold border border-electricCyan-500 bg-electricCyan-500/20 text-white';
    } else {
      el.className = 'term-btn py-1.5 rounded-lg text-xs font-bold border border-slate-700 bg-obsidian-900 text-slate-400 hover:text-white';
    }
  });
  updateUI();
}

/**
 * Preset & Slider Controls
 */
function syncSlidersFromState() {
  document.getElementById('slider-dad-loan').value = state.dadLoan;
  document.getElementById('slider-car-loan').value = state.carLoan;
  document.getElementById('slider-car-rate').value = state.carLoanRate;
  document.getElementById('slider-dad').value = state.dadTarget;
  document.getElementById('slider-lessons').value = state.monthlyLessons;
  document.getElementById('slider-price').value = state.lessonPrice;
  document.getElementById('slider-tests').value = state.monthlyTests;
  document.getElementById('slider-salary').value = state.salaryTarget;
  document.getElementById('slider-insurance').value = state.annualInsurance;
  document.getElementById('slider-fuel-lesson').value = state.fuelPerLesson;
  document.getElementById('slider-other-opex').value = state.otherFixedOpex;
  document.getElementById('slider-car-sale').value = state.carSale;
  document.getElementById('slider-vat-refund').value = state.vatRefund;
  setRepaymentMode(state.repaymentMode);
  setCarLoanTerm(state.carLoanTerm);
}

function applyPreset(presetKey) {
  state.activePreset = presetKey;

  if (presetKey === 'rav4') {
    state.dadLoan = 100000;
    state.carLoan = 86441;
    state.carLoanRate = 7.5;
    state.repaymentMode = 'spitzer';
    state.carLoanTerm = 48;
    state.dadTarget = 5000;
    state.monthlyLessons = 138;
    state.lessonPrice = 220;
    state.monthlyTests = 4;
    state.annualInsurance = 11400;
    state.fuelPerLesson = 10.0;
    state.otherFixedOpex = 550;
    state.salaryTarget = 12500;
    state.carSale = 30000;
    state.vatRefund = 33559;
  } else if (presetKey === 'realistic') {
    state.monthlyLessons = 138;
    state.lessonPrice = 220;
    state.monthlyTests = 4;
    state.annualInsurance = 11400;
    state.fuelPerLesson = 10.0;
    state.otherFixedOpex = 550;
    state.salaryTarget = 12500;
  } else if (presetKey === 'negative') {
    state.monthlyLessons = 95;
    state.lessonPrice = 220;
    state.monthlyTests = 4;
    state.annualInsurance = 11400;
    state.fuelPerLesson = 10.0;
    state.otherFixedOpex = 550;
    state.salaryTarget = 12500;
  } else if (presetKey === 'stress') {
    state.monthlyLessons = 182;
    state.lessonPrice = 220;
    state.monthlyTests = 4;
    state.annualInsurance = 11400;
    state.fuelPerLesson = 10.0;
    state.otherFixedOpex = 550;
    state.salaryTarget = 12500;
  }

  syncSlidersFromState();
  updateUI();
}

function bindSimulatorInputs() {
  const bindings = [
    ['slider-dad-loan', 'dadLoan'],
    ['slider-car-loan', 'carLoan'],
    ['slider-car-rate', 'carLoanRate'],
    ['slider-dad', 'dadTarget'],
    ['slider-lessons', 'monthlyLessons'],
    ['slider-price', 'lessonPrice'],
    ['slider-tests', 'monthlyTests'],
    ['slider-salary', 'salaryTarget'],
    ['slider-insurance', 'annualInsurance'],
    ['slider-fuel-lesson', 'fuelPerLesson'],
    ['slider-other-opex', 'otherFixedOpex'],
    ['slider-car-sale', 'carSale'],
    ['slider-vat-refund', 'vatRefund']
  ];

  bindings.forEach(([id, key]) => {
    const el = document.getElementById(id);
    el.addEventListener('input', (e) => {
      state.activePreset = 'custom';
      state[key] = Number(e.target.value);
      updateUI();
    });
  });

  document.getElementById('btn-reset-sim').addEventListener('click', () => {
    applyPreset('rav4');
    showToast('הסימולטור אופס לתוכנית RAV4 מפוצלת (100K אבא + 86.4K חברת רכב)', 'info');
  });
}
