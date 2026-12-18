const fs = require('node:fs/promises');
const path = require('node:path');
const { LIMITS } = require('./validate');
const { ACTIVITY_FACTORS } = require('./calculator');

const STUDENT = {
  name: 'Diusembekov Damir',
  id: '250549',
  variant: 2,
  domain: 'Recipe Book and Meal Planner',
};

const SHELL_PATH = path.join(__dirname, '..', 'public', 'index.html');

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

let shell = null;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function layout(title, content) {
  if (shell === null) {
    shell = await fs.readFile(SHELL_PATH, 'utf8');
  }
  const data = {
    title: escapeHtml(title),
    content,
    studentName: escapeHtml(STUDENT.name),
    studentId: escapeHtml(STUDENT.id),
  };
  return shell.replace(/\{\{(\w+)\}\}/g, (match, key) => data[key] ?? match);
}

function errorHtml(errors, name) {
  return errors[name] ? `<p class="error">${escapeHtml(errors[name])}</p>` : '';
}

function numberField(name, label, unit, step, values, errors) {
  const { min, max } = LIMITS[name];
  const value = values[name] === undefined ? '' : values[name];
  return `<div class="field${errors[name] ? ' has-error' : ''}">
    <label for="${name}">${label} (${unit})</label>
    <input type="number" id="${name}" name="${name}" min="${min}" max="${max}" step="${step}" value="${escapeHtml(value)}" required>
    ${errorHtml(errors, name)}
  </div>`;
}

function sexField(values, errors) {
  const options = [['male', 'Male'], ['female', 'Female']]
    .map(([v, l]) => `<option value="${v}"${values.sex === v ? ' selected' : ''}>${l}</option>`)
    .join('');
  return `<div class="field${errors.sex ? ' has-error' : ''}">
    <label for="sex">Sex</label>
    <select id="sex" name="sex" required>
      <option value="">Choose...</option>
      ${options}
    </select>
    ${errorHtml(errors, 'sex')}
  </div>`;
}

function activityField(values, errors) {
  const options = Object.keys(ACTIVITY_FACTORS)
    .map((key) => `<option value="${key}"${values.activity === key ? ' selected' : ''}>${ACTIVITY_LABELS[key]}</option>`)
    .join('');
  return `<div class="field${errors.activity ? ' has-error' : ''}">
    <label for="activity">Activity level</label>
    <select id="activity" name="activity" required>
      <option value="">Choose...</option>
      ${options}
    </select>
    ${errorHtml(errors, 'activity')}
  </div>`;
}

function formPage(values = {}, errors = {}) {
  const count = Object.keys(errors).length;
  const alert = count > 0
    ? `<div class="alert" role="alert">Please fix ${count} ${count === 1 ? 'error' : 'errors'} and submit again.</div>`
    : '';
  const content = `<section class="card">
    <h1>Daily calorie calculator</h1>
    ${alert}
    <form method="post" action="/calculate">
      ${sexField(values, errors)}
      ${numberField('age', 'Age', 'years', '1', values, errors)}
      ${numberField('weight', 'Weight', 'kg', '0.1', values, errors)}
      ${numberField('height', 'Height', 'cm', '0.1', values, errors)}
      ${activityField(values, errors)}
      <button type="submit">Calculate</button>
    </form>
  </section>`;
  return layout(count > 0 ? 'Fix the errors' : 'Calculator', content);
}

function resultPage(input, result, history) {
  const goals = GOALS.map((g) => `<div class="goal goal-${g.key}">
      <div class="goal-label">${g.label} (${g.note})</div>
      <div class="goal-value">${result.targets[g.key]} kcal</div>
    </div>`).join('');

  const items = history.map((entry) => {
    const when = entry.createdAt.slice(0, 16).replace('T', ' ');
    const text = `${when}: ${entry.input.sex}, ${entry.input.age} y, ${entry.input.weight} kg, ${entry.input.height} cm, ${entry.result.dailyNeed} kcal/day`;
    return `<li>${escapeHtml(text)}</li>`;
  }).join('');

  const content = `<section class="card">
    <h1>Your result</h1>
    <table>
      <tr><th>Sex</th><td>${escapeHtml(input.sex)}</td></tr>
      <tr><th>Age</th><td>${escapeHtml(input.age)} years</td></tr>
      <tr><th>Weight</th><td>${escapeHtml(input.weight)} kg</td></tr>
      <tr><th>Height</th><td>${escapeHtml(input.height)} cm</td></tr>
      <tr><th>Activity</th><td>${escapeHtml(ACTIVITY_LABELS[input.activity])}</td></tr>
      <tr><th>BMR</th><td>${result.bmr} kcal</td></tr>
      <tr><th>Daily need</th><td><strong>${result.dailyNeed} kcal</strong></td></tr>
    </table>
  </section>
  <h2>Daily targets</h2>
  <div class="goals">${goals}</div>
  <p><a href="/">Calculate again</a></p>
  <section class="card">
    <h2>Last calculations</h2>
    <ul>${items}</ul>
  </section>`;
  return layout('Result', content);
}

function aboutPage() {
  const content = `<section class="card">
    <h1>About</h1>
    <table>
      <tr><th>Name</th><td>${escapeHtml(STUDENT.name)}</td></tr>
      <tr><th>Student ID</th><td>${escapeHtml(STUDENT.id)}</td></tr>
      <tr><th>Variant</th><td>${STUDENT.variant}</td></tr>
      <tr><th>Domain</th><td>${escapeHtml(STUDENT.domain)}</td></tr>
    </table>
  </section>`;
  return layout('About', content);
}

module.exports = { formPage, resultPage, aboutPage };