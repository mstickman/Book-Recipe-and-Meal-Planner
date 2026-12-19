const { calculate, ACTIVITY_FACTORS } = require('../lib/calculator');
const { calculatorSchema } = require('../lib/calculator-schema');

const ACTIVITY_LABELS = {
  sedentary: 'Sedentary (little or no exercise)',
  light: 'Light (1-3 days a week)',
  moderate: 'Moderate (3-5 days a week)',
  active: 'Active (6-7 days a week)',
  veryActive: 'Very active (hard training or physical job)',
};

const GOALS = [
  { key: 'lose', label: 'Lose weight', note: '-15%' },
  { key: 'keep', label: 'Keep weight', note: 'maintenance' },
  { key: 'gain', label: 'Gain weight', note: '+10%' },
];

function toValues(source = {}) {
  const values = {};
  for (const name of Object.keys(calculatorSchema)) {
    const raw = source[name];
    values[name] = typeof raw === 'string' ? raw : '';
  }
  return values;
}

function renderPage(res, status, values, errors, outcome) {
  res.status(status).render('calculator', {
    title: 'Calorie calculator',
    values,
    errors,
    outcome,
    rules: calculatorSchema,
    activities: Object.keys(ACTIVITY_FACTORS),
    activityLabels: ACTIVITY_LABELS,
    goals: GOALS,
  });
}

function page(req, res) {
  if (!req.validated) {
    return renderPage(res, 200, toValues(), {}, null);
  }
  renderPage(res, 200, toValues(req.query), {}, calculate(req.validated));
}

function formError(err, req, res, next) {
  if (err.status !== 400) {
    return next(err);
  }
  renderPage(res, 400, toValues(req.query), err.details, null);
}

function apiCalculate(req, res) {
  const { input, result } = calculate(req.validated);
  res.json({ input, result, calculatedAt: new Date().toISOString() });
}

module.exports = { page, formError, apiCalculate };