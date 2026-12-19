const test = require('node:test');
const assert = require('node:assert/strict');
const validate = require('../middlewares/validate');
const { recipeSchema, listQuerySchema } = require('../lib/recipe-schema');

function run(schema, input, source = 'body') {
  const req = { [source]: input };
  let error = null;
  validate(schema, source)(req, {}, (err) => {
    error = err || null;
  });
  return { req, error };
}

const good = {
  title: '  Tomato Soup ',
  cuisine: 'french',
  cookTimeMin: '30',
  servings: '2',
  difficulty: 'easy',
  steps: 'Chop tomatoes\r\n\r\n  Simmer for 20 minutes  ',
};

test('valid body: values are trimmed and converted', () => {
  const { req, error } = run(recipeSchema, good);
  assert.equal(error, null);
  assert.deepEqual(req.validated, {
    title: 'Tomato Soup',
    cuisine: 'french',
    cookTimeMin: 30,
    servings: 2,
    difficulty: 'easy',
    steps: ['Chop tomatoes', 'Simmer for 20 minutes'],
  });
});

test('unknown fields such as id are not passed on', () => {
  const { req } = run(recipeSchema, { ...good, id: 'hacked', createdAt: 'x' });
  assert.equal('id' in req.validated, false);
  assert.equal('createdAt' in req.validated, false);
});

test('all errors are collected at once with status 400', () => {
  const { error } = run(recipeSchema, {
    title: 'ab',
    cuisine: 'mars',
    cookTimeMin: '',
    servings: '2.5',
    difficulty: 'impossible',
    steps: '   ',
  });
  assert.equal(error.status, 400);
  assert.deepEqual(Object.keys(error.details).sort(), [
    'cookTimeMin', 'cuisine', 'difficulty', 'servings', 'steps', 'title',
  ]);
});

test('boundaries: min and max are accepted, one step outside is rejected', () => {
  const ok = run(recipeSchema, { ...good, title: 'abc', cookTimeMin: '1', servings: '50' });
  assert.equal(ok.error, null);
  const low = run(recipeSchema, { ...good, cookTimeMin: '0' });
  assert.ok(low.error.details.cookTimeMin);
  const high = run(recipeSchema, { ...good, cookTimeMin: '601' });
  assert.ok(high.error.details.cookTimeMin);
  const longTitle = run(recipeSchema, { ...good, title: 'x'.repeat(121) });
  assert.ok(longTitle.error.details.title);
});

test('an empty number field is an error, not zero', () => {
  const { error } = run(recipeSchema, { ...good, servings: '' });
  assert.equal(error.details.servings, 'servings is required');
});

test('a repeated field (array instead of text) is rejected', () => {
  const { error } = run(recipeSchema, { ...good, title: ['a', 'b'] });
  assert.ok(error.details.title);
});

test('query: empty filter values are ignored, bad sort is rejected', () => {
  const ok = run(listQuerySchema, { q: '', difficulty: '', sort: 'title', order: 'desc' }, 'query');
  assert.equal(ok.error, null);
  assert.deepEqual(ok.req.validated, { sort: 'title', order: 'desc' });
  const bad = run(listQuerySchema, { sort: 'password', order: 'up' }, 'query');
  assert.deepEqual(Object.keys(bad.error.details).sort(), ['order', 'sort']);
});

test('date type: real calendar dates only', () => {
  const schema = { due: { type: 'date', required: true, min: '2026-01-01' } };
  assert.equal(run(schema, { due: '2026-02-28' }).error, null);
  assert.ok(run(schema, { due: '2026-02-30' }).error.details.due);
  assert.ok(run(schema, { due: '28.02.2026' }).error.details.due);
  assert.ok(run(schema, { due: '2025-12-31' }).error.details.due);
});