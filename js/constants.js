/**
 * Constants & Baseline Values from Dor's 2027 Business Plan
 */
const TEST_PRICE = 300;
const WORKING_DAYS_PER_MONTH = 23;

const STAGE_A_ITEMS = [
  {
    id: 'step-1',
    timing: 'תחילת ינואר 2027',
    title: 'פתיחת חשבון בנק עסקי נפרד',
    desc: 'פתיחת חשבון בנק ייעודי לפעילות העסקית להפרדה מלאה בין תזרים הבית לתזרים העסק.'
  },
  {
    id: 'step-2',
    timing: 'אמצע ינואר 2027',
    title: 'פתיחת תיק "עוסק מורשה" ברשויות',
    desc: 'רישום במע״מ ומס הכנסה לפני רכישת הרכב, להבטחת זכאות מלאה להחזר מע״מ תשומות.'
  },
  {
    id: 'step-3',
    timing: 'סוף ינואר 2027',
    title: 'סגירת הלוואת הבנק והתקנת מערכות הוראה',
    desc: 'רכישת הרכב, סגירת תנאי המימון מול הבנק, והתקנת דוושות כפולות ומערכת מצלמות "ברוש".'
  },
  {
    id: 'step-4',
    timing: 'תחילת פברואר 2027',
    title: 'קבלת רישיון הוראה ועלייה לכביש',
    desc: 'קבלת רישיון הוראת הנהיגה הרשמי, סגירת ביטוח ייעודי והתחלת שיעורים.'
  }
];

const HEBREW_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'
];

// Reactive Application State (Split Financing + Separated Insurance & Fuel)
const state = {
  activePreset: 'rav4',
  dadLoan: 100000,            // Father loan at 0% interest
  carLoan: 90000,             // Bank loan at market interest rate (amount set by the user)
  carLoanRate: 7.5,           // Annual market interest rate (%)
  repaymentMode: 'spitzer',   // 'spitzer' (fixed 36/48/60 term) or 'avalanche' (accelerated payoff)
  carLoanTerm: 48,            // 36, 48, or 60 months for Spitzer mode
  dadTarget: 5000,            // Total monthly debt repayment budget (Car Co. + Dad)
  monthlyLessons: 138,        // 95 (4/day), 138 (6/day realistic), 182 (8/day stress)
  lessonPrice: 220,           // Gross NIS including 18% VAT
  monthlyTests: 4,            // 4 tests * 300 NIS = 1,200 NIS
  annualInsurance: 11400,     // 11,400 NIS/year = 950 NIS/month (Fixed, no VAT)
  fuelPerLesson: 10.0,        // 10 NIS/lesson * 138 = 1,380 NIS/month (Dynamic!)
  otherFixedOpex: 550,        // 550 NIS/month routine maintenance, tires & CPA
  salaryTarget: 12500,        // Protected home salary
  carSale: 30000,             // Bridge: old car sale
  vatRefund: 33559,           // Bridge: VAT refund on 220K RAV4
  checklist: {},
  payments: []
};

// Chart.js Instances
let overviewChart = null;
let timelineChart = null;

// Storage Keys
const KEY_CHECKLIST = 'dordrive_2027_checklist_v3';
const KEY_PAYMENTS = 'dordrive_2027_payments_v3';
