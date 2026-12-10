// lib/validate.js
const { ACTIVITY_FACTORS } = require('./calculator');

const LIMITS = {
  age: { min: 15, max: 100 },
  weight: { min: 30, max: 300 },
  height: { min: 50, max: 250 },
};
const SEXES = ['male', 'female'];

function toNumber(raw) {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function validate(raw) {
  const errors = {};
  const values = {};

  if (!SEXES.includes(raw.sex)) {
    errors.sex = 'Sex must be "male" or "female"';
  } else {
    values.sex = raw.sex;
  }

  if (!Object.hasOwn(ACTIVITY_FACTORS, raw.activity)) {
    errors.activity = `Activity must be one of: ${Object.keys(ACTIVITY_FACTORS).join(', ')}`;
  } else {
    values.activity = raw.activity;
  }

  for (const [field, { min, max }] of Object.entries(LIMITS)) {
    const n = toNumber(raw[field]);
    const label = field[0].toUpperCase() + field.slice(1);
    if (n === null) {
      errors[field] = `${label} is required and must be a number`;
    } else if (field === 'age' && !Number.isInteger(n)) {
      errors[field] = 'Age must be a whole number';
    } else if (n < min || n > max) {
      errors[field] = `${label} must be between ${min} and ${max}`;
    } else {
      values[field] = n;
    }
  }

  return { ok: Object.keys(errors).length === 0, values, errors };
}

module.exports = { validate, LIMITS };