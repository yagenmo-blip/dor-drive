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
 * Core Financial Calculation Engine
 * Models Split Financing (Dad 0% + Car Finance Co. at Market Rate) + Separated Insurance & Fuel
 */
function calculateFinancials() {
  const {
    dadLoan,
    carLoan,
    carLoanRate,
    repaymentMode,
    carLoanTerm,
    dadTarget,
    monthlyLessons,
    lessonPrice,
    monthlyTests,
    annualInsurance,
    fuelPerLesson,
    otherFixedOpex,
    salaryTarget,
    carSale,
    vatRefund
  } = state;

  const dailyAvg = monthlyLessons / WORKING_DAYS_PER_MONTH;

  // 1. Gross Revenue (Lessons + Tests)
  const lessonsRev = monthlyLessons * lessonPrice;
  const testsRev = monthlyTests * TEST_PRICE;
  const gross = lessonsRev + testsRev;

  // 2. Separated Vehicle & Operating Expenses
  const monthlyInsurance = Math.round(annualInsurance / 12);
  const monthlyFuel = Math.round(monthlyLessons * fuelPerLesson);
  const monthlyOtherOpex = Math.round(otherFixedOpex);
  const fixedOpexSum = monthlyInsurance + monthlyOtherOpex;
  const totalOpex = monthlyInsurance + monthlyFuel + monthlyOtherOpex;

  // 3. Net VAT to State (18% output VAT minus input VAT on fuel & deductible maintenance; 0 VAT on insurance)
  const outputVat = gross * 18 / 118;
  const inputVat = (monthlyFuel + monthlyOtherOpex * 0.7) * 18 / 118;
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

  // 5. Net Business Profit
  const netIncome = Math.max(0, gross - vatNet - totalOpex - taxAndBL);

  // 6. Stage D Net Routing (Protected Salary -> Combined Debt Budget -> Business Reserve)
  const actualSalary = Math.min(netIncome, salaryTarget);
  const afterSalary = Math.max(0, netIncome - actualSalary);
  const availableDebtBudget = Math.min(afterSalary, dadTarget);
  const monthlyReserveBase = Math.max(0, afterSalary - availableDebtBudget);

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
  let carEndDateLabel = carLoan === 0 ? 'ללא הלוואת רכב' : 'לא סולק';
  let dadEndDateLabel = dadLoan === 0 ? 'ללא הלוואה מאבא' : 'לא סולק';
  let carClosed = carLoan === 0;
  let dadClosed = dadLoan === 0;

  // Introductory setup/bridge rows (Feb & Mar 2027)
  schedule.push({
    index: 1,
    label: 'פברואר 2027 (השקה)',
    ym: '2027-02',
    carPayment: 0,
    carInterest: 0,
    carClosing: remCar,
    dadPayment: 0,
    dadClosing: remDad,
    reserveAdded: 0,
    cumulativeReserve: 0
  });

  schedule.push({
    index: 2,
    label: 'מרץ 2027 (קיזוז גישור)',
    ym: '2027-03',
    carPayment: 0,
    carInterest: 0,
    carClosing: remCar,
    dadPayment: 0,
    dadClosing: remDad,
    reserveAdded: 0,
    cumulativeReserve: 0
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

    let budget = availableDebtBudget;
    let carInterestThisMonth = 0;
    let carPayThisMonth = 0;
    let dadPayThisMonth = 0;

    // Step A: Service Car Finance Company Loan
    if (remCar > 0.5) {
      carInterestThisMonth = remCar * monthlyRate;
      const totalCarPayoffNeeded = remCar + carInterestThisMonth;

      if (repaymentMode === 'spitzer') {
        const targetCarPay = Math.min(totalCarPayoffNeeded, spitzerMonthly);
        carPayThisMonth = Math.min(budget, targetCarPay);
      } else {
        // Avalanche mode: throw entire debt budget at high-interest car loan
        carPayThisMonth = Math.min(budget, totalCarPayoffNeeded);
      }

      const principalPaid = Math.max(0, carPayThisMonth - carInterestThisMonth);
      remCar = Math.max(0, remCar - principalPaid);
      totalCarInterestPaid += Math.min(carPayThisMonth, carInterestThisMonth);
      budget = Math.max(0, budget - carPayThisMonth);

      if (!carClosed && remCar <= 0.5) {
        remCar = 0;
        carClosed = true;
        carEndDateLabel = dateStr;
      }
    }

    // Step B: Service Father's 0% Loan with remaining monthly debt budget
    if (remDad > 0.5 && budget > 0) {
      dadPayThisMonth = Math.min(remDad, budget);
      remDad = Math.max(0, remDad - dadPayThisMonth);
      budget = Math.max(0, budget - dadPayThisMonth);

      if (!dadClosed && remDad <= 0.5) {
        remDad = 0;
        dadClosed = true;
        dadEndDateLabel = dateStr;
      }
    }

    // Any unused debt budget after loans finish flows straight into business reserve
    const reserveThisMonth = monthlyReserveBase + budget;
    cumulativeReserve += reserveThisMonth;

    schedule.push({
      index: activeMonths + 2,
      label: dateStr,
      ym: `${yVal}-${String(mIdx + 1).padStart(2, '0')}`,
      carPayment: carPayThisMonth,
      carInterest: carInterestThisMonth,
      carClosing: remCar,
      dadPayment: dadPayThisMonth,
      dadClosing: remDad,
      reserveAdded: reserveThisMonth,
      cumulativeReserve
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
    gross,
    monthlyInsurance,
    monthlyFuel,
    monthlyOtherOpex,
    fixedOpexSum,
    totalOpex,
    vatNet,
    taxAndBL,
    netIncome,
    marginPct: gross > 0 ? (netIncome / gross) * 100 : 0,
    actualSalary,
    availableDebtBudget,
    initialCarMonthly,
    initialDadMonthly,
    monthlyReserveBase,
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
