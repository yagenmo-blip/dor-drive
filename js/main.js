/**
 * Application Bootstrap
 */
window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Restore saved simulator settings first, before anything renders (and re-saves) state
  const hadSavedSim = loadSimState();
  loadBudgetOrMigrate(); // income/expense items + setup costs (budget.js)

  initCharts();
  initPlanVsActualChart();
  bindSimulatorInputs();
  bindTrackerForm();
  bindBackupControls();
  bindBudget();
  bindAuth();
  bindInstall();
  document.getElementById('btn-print-report').addEventListener('click', printReport);
  loadChecklist();
  loadPayments();

  if (hadSavedSim) {
    syncSlidersFromState(); // moves sliders/buttons to the saved values and renders
  } else {
    updateUI();
  }
});
