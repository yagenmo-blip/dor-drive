/**
 * Standard Spitzer Monthly Payment Formula
 */
function calcSpitzerPayment(principal, annualRatePct, months) {
  if (principal <= 0) return 0;
  if (annualRatePct <= 0) return principal / months;
  const r = (annualRatePct / 100) / 12;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

/**
 * One month of business P&L and net routing.
 * b = budgetForMonth(...) totals of the user's income/expense items for that month.
 */
function calcMonthPnL(b) {
  const { monthlyLessons, lessonPrice, monthlyTests, fuelPerLesson, salaryTarget, dadTarget } = state;

  // 1. Gross Revenue (Lessons + Tests + extra income items)
  const lessonsRev = monthlyLessons * lessonPrice;
  const testsRev = monthlyTests * TEST_PRICE;
  const extraIncome = Math.round(b.income);
  const gross = lessonsRev + testsRev + extraIncome;

  // 2. Expenses: fuel scales with lessons, the rest comes from the items list
  const monthlyInsurance = Math.round(b.insurance);
  const monthlyFuel = Math.round(monthlyLessons * fuelPerLesson);
  const monthlyOtherOpex = Math.round(b.otherOpex);
  const fixedOpexSum = monthlyInsurance + monthlyOtherOpex;
  const totalOpex = fixedOpexSum + monthlyFuel;

  // 3. Net VAT (18% output VAT on lessons, tests and VAT-able income, minus input VAT on fuel + VAT-deductible items)
  const outputVat = (lessonsRev + testsRev + b.incomeVat) * VAT_RATE / (100 + VAT_RATE);
  const inputVat = (monthlyFuel + b.vatDeductible) * VAT_RATE / (100 + VAT_RATE);
  const vatNet = Math.max(0, Math.round(outputVat - inputVat));

  // 4. Progressive Israeli Income Tax + Bituach Leumi
  const taxableProfit = Math.max(0, gross - vatNet - totalOpex);
  let taxAndBL = 0;
  if (taxableProfit <= 15252) {
    taxAndBL = Math.max(450, Math.round(taxableProfit * 0.056));
  } else if (taxableProfit <= 24780) {
    taxAndBL = Math.round(850 + (taxableProfit - 15252) * 0.325);
  } else {
    taxAndBL = Math.round(3950 + (taxableProfit - 24780) * 0.31);
  }

  // 5. Net Business Profit (a loss month, e.g. a big one-time expense, is covered by the reserve)
  const netRaw = gross - vatNet - totalOpex - taxAndBL;
  const netIncome = Math.max(0, netRaw);

  // 6. Net Routing (Protected Salary -> Combined Debt Budget -> Business Reserve)
  const actualSalary = Math.min(netIncome, salaryTarget);
  const afterSalary = Math.max(0, netIncome - actualSalary);
  const availableDebtBudget = Math.min(afterSalary, dadTarget);
  const monthlyReserveBase = afterSalary - availableDebtBudget + Math.min(0, netRaw);

  return {
    gross, extraIncome, monthlyInsurance, monthlyFuel, monthlyOtherOpex, fixedOpexSum, totalOpex,
    vatNet, taxAndBL, netIncome, actualSalary, availableDebtBudget, monthlyReserveBase
  };
}

/**
 * Core Financial Calculation Engine
 * Models Split Financing (Dad 0% + Car Finance Co. at Market Rate) + the user's income/expense items
 */
function calculateFinancials() {
  // Car loan, VAT refund, insurance and other expenses come from the user's lists (budget.js)
  syncBudgetToState();

  const {
    dadLoan,
    carLoan,
    carLoanRate,
    repaymentMode,
    carLoanTerm,
    monthlyLessons,
    carSale,
    vatRefund
  } = state;

  const dailyAvg = monthlyLessons / WORKING_DAYS_PER_MONTH;

  // Typical month (recurring items only) — drives the simulator cards and the headline numbers
  const steady = calcMonthPnL(budgetForMonth(STEADY_YM, false));
  const { availableDebtBudget } = steady;

  // 7. Split Monthly Debt Allocation (Month 1 Steady-State Breakdown)
  const spitzerMonthly = calcSpitzerPayment(carLoan, carLoanRate, carLoanTerm);
  let initialCarMonthly = 0;
  let initialDadMonthly = 0;

  if (repaymentMode === 'spitzer') {
    initialCarMonthly = Math.min(availableDebtBudget, spitzerMonthly);
    initialDadMonthly = dadLoan > 0 ? Math.max(0, availableDebtBudget - initialCarMonthly) : 0;
  } else {
    // Avalanche: 100% of available debt budget attacks Car Finance Co. first
    initialCarMonthly = carLoan > 0 ? availableDebtBudget : 0;
    initialDadMonthly = carLoan > 0 ? 0 : (dadLoan > 0 ? availableDebtBudget : 0);
  }

  // 8. Month-by-Month Combined Amortization Schedule (Starting April 2027 after March bridge settlement)
  const schedule = [];
  const monthlyRate = (carLoanRate / 100) / 12;
  let remCar = carLoan;
  let remDad = dadLoan;
  let totalCarInterestPaid = 0;
  let cumulativeReserve = 0;
  let carEndDateLabel = carLoan === 0 ? 'ללא הלוואה מהבנק' : 'לא סולק';
  let dadEndDateLabel = dadLoan === 0 ? 'ללא הלוואה מאבא' : 'לא סולק';
  let carClosed = carLoan === 0;
  let dadClosed = dadLoan === 0;

  // Introductory setup/bridge rows (Feb & Mar 2027): no lessons yet, only one-time items of those months
  [['2027-02', 'פברואר 2027 (השקה)'], ['2027-03', 'מרץ 2027 (קיזוז גישור)']].forEach(([ym, label], i) => {
    const once = onceItemsIn(ym);
    if (i === 0 && state.financingGap) {
      // Bank loan larger/smaller than the setup needs: the difference starts the reserve
      once.net += state.financingGap;
      once.events.unshift(state.financingGap > 0
        ? `יתרת מימון מעבר לעלות ההקמה: ${fmtCurrency(state.financingGap)} לרזרבה`
        : `חסר מימון לעלות ההקמה: ${fmtCurrency(-state.financingGap)}`);
    }
    cumulativeReserve += once.net;
    schedule.push({
      index: i + 1,
      label,
      ym,
      carPayment: 0,
      carInterest: 0,
      carClosing: remCar,
      dadPayment: 0,
      dadClosing: remDad,
      reserveAdded: once.net,
      cumulativeReserve,
      events: once.events
    });
  });

  let monthOffset = 3; // April 2027 = index 3 of 2027
  const startYear = 2027;
  let activeMonths = 0;
  const MAX_MONTHS = 120;

  while ((remCar > 0.5 || remDad > 0.5) && activeMonths < MAX_MONTHS) {
    activeMonths++;
    const mIdx = monthOffset % 12;
    const yVal = startYear + Math.floor(monthOffset / 12);
    const dateStr = `${HEBREW_MONTHS[mIdx]} ${yVal}`;
    const ym = `${yVal}-${String(mIdx + 1).padStart(2, '0')}`;

    // This month's own P&L: items that started/ended and one-time items change what is left for the debts
    const monthItems = budgetForMonth(ym, true);
    const month = calcMonthPnL(monthItems);

    let debtLeft = month.availableDebtBudget;
    let carInterestThisMonth = 0;
    let carPayThisMonth = 0;
    let dadPayThisMonth = 0;

    // Step A: Service Car Finance Company Loan
    if (remCar > 0.5) {
      carInterestThisMonth = remCar * monthlyRate;
      const totalCarPayoffNeeded = remCar + carInterestThisMonth;

      if (repaymentMode === 'spitzer') {
        const targetCarPay = Math.min(totalCarPayoffNeeded, spitzerMonthly);
        carPayThisMonth = Math.min(debtLeft, targetCarPay);
      } else {
        // Avalanche mode: throw entire debt budget at high-interest car loan
        carPayThisMonth = Math.min(debtLeft, totalCarPayoffNeeded);
      }

      const principalPaid = Math.max(0, carPayThisMonth - carInterestThisMonth);
      remCar = Math.max(0, remCar - principalPaid);
      totalCarInterestPaid += Math.min(carPayThisMonth, carInterestThisMonth);
      // Interest not covered this month is added to the balance
      if (carPayThisMonth < carInterestThisMonth) remCar += carInterestThisMonth - carPayThisMonth;
      debtLeft = Math.max(0, debtLeft - carPayThisMonth);

      if (!carClosed && remCar <= 0.5) {
        remCar = 0;
        carClosed = true;
        carEndDateLabel = dateStr;
      }
    }

    // Step B: Service Father's 0% Loan with remaining monthly debt budget
    if (remDad > 0.5 && debtLeft > 0) {
      dadPayThisMonth = Math.min(remDad, debtLeft);
      remDad = Math.max(0, remDad - dadPayThisMonth);
      debtLeft = Math.max(0, debtLeft - dadPayThisMonth);

      if (!dadClosed && remDad <= 0.5) {
        remDad = 0;
        dadClosed = true;
        dadEndDateLabel = dateStr;
      }
    }

    // Any unused debt budget after loans finish flows straight into business reserve
    const reserveThisMonth = month.monthlyReserveBase + debtLeft;
    cumulativeReserve += reserveThisMonth;

    schedule.push({
      index: activeMonths + 2,
      label: dateStr,
      ym,
      carPayment: carPayThisMonth,
      carInterest: carInterestThisMonth,
      carClosing: remCar,
      dadPayment: dadPayThisMonth,
      dadClosing: remDad,
      reserveAdded: reserveThisMonth,
      cumulativeReserve,
      events: monthItems.events
    });

    monthOffset++;
    if (availableDebtBudget <= 0) break;
  }

  const lastRow = schedule[schedule.length - 1];
  const allCleared = remCar <= 0.5 && remDad <= 0.5;
  const combinedEndDateLabel = allCleared ? lastRow.label : 'לא ניתן לסלק (אין עודף תזרימי)';

  // Scenario Display Name
  let scenarioName = `מותאם (${monthlyLessons}/חודש)`;
  if (state.activePreset === 'rav4') scenarioName = 'תוכנית RAV4 מפוצלת';
  else if (monthlyLessons === 95) scenarioName = 'קיצון שלילי (95/חודש)';
  else if (monthlyLessons === 138) scenarioName = 'תרחיש ריאלי (138/חודש)';
  else if (monthlyLessons === 182) scenarioName = 'תרחיש לחץ (182/חודש)';

  const totalPrincipal = dadLoan + carLoan;
  const bridgeTotal = carSale + vatRefund;

  return {
    scenarioName,
    dailyAvg,
    ...steady,
    marginPct: steady.gross > 0 ? (steady.netIncome / steady.gross) * 100 : 0,
    initialCarMonthly,
    initialDadMonthly,
    setupTotal: state.setupTotal,
    totalPrincipal,
    bridgeTotal,
    totalCarInterestPaid,
    carEndDateLabel,
    dadEndDateLabel,
    combinedEndDateLabel,
    activeMonths,
    schedule,
    finalReserve: lastRow.cumulativeReserve
  };
}
