const { ACTIVITY_FACTORS } = require('./calculator');

const calculatorSchema = {
  sex: { type: 'enum', required: true, values: ['male', 'female'] },
  age: { type: 'integer', required: true, min: 15, max: 100 },
  weight: { type: 'number', required: true, min: 30, max: 300 },
  height: { type: 'number', required: true, min: 50, max: 250 },
  activity: { type: 'enum', required: true, values: Object.keys(ACTIVITY_FACTORS) },
};

module.exports = { calculatorSchema };