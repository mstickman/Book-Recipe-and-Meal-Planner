const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate } = require('../lib/calculator');

const man = { sex: 'male', age: 30, weight: 80, height: 180, activity: 'moderate' };
const woman = { sex: 'female', age: 25, weight: 60, height: 165, activity: 'sedentary' };

test('typical: man, moderate activity', () => {
  const { result } = calculate(man);
  assert.equal(result.bmr, 1780);
  assert.equal(result.dailyNeed, 2759);
  assert.deepEqual(result.targets, { lose: 2345, keep: 2759, gain: 3035 });
});

test('typical: woman, sedentary', () => {
  const { result } = calculate(woman);
  assert.equal(result.bmr, 1345);
  assert.equal(result.dailyNeed, 1614);
});

test('boundary: every activity factor is applied', () => {
  const expected = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, veryActive: 1.9 };
  for (const [activity, k] of Object.entries(expected)) {
    const { result } = calculate({ ...man, activity });
    assert.equal(result.dailyNeed, Math.round(1780 * k), activity);
  }
});

test('targets: lose < keep < gain', () => {
  const { targets } = calculate(man).result;
  assert.ok(targets.lose < targets.keep && targets.keep < targets.gain);
});

test('unknown activity level throws', () => {
  assert.throws(() => calculate({ ...man, activity: 'extreme' }), RangeError);
});