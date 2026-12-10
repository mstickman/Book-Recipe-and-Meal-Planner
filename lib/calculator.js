const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

const round = (n) => Math.round(n);

function calculate({ sex, age, weight, height, activity }) {
  const factor = ACTIVITY_FACTORS[activity];
  if (factor === undefined) {
    throw new RangeError(`Unknown activity level: ${activity}`);
  }


  const base = 10 * weight + 6.25 * height - 5 * age;
  const bmr = sex === 'male' ? base + 5 : base - 161;
  const dailyNeed = bmr * factor;

  return {
    input: { sex, age, weight, height, activity },
    result: {
      bmr: round(bmr),
      dailyNeed: round(dailyNeed),
      targets: {
        lose: round(dailyNeed * 0.85),
        keep: round(dailyNeed),
        gain: round(dailyNeed * 1.1),
      },
    },
  };
}

module.exports = { calculate, ACTIVITY_FACTORS };