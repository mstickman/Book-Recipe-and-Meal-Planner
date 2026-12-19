const repository = require('../models/recipes.repository');
const { NotFoundError, ConflictError } = require('../lib/http-error');
const { DEFAULT_SORT, DEFAULT_ORDER } = require('../lib/recipe-schema');

function titleKey(title) {
  return title.trim().toLowerCase();
}

async function assertTitleIsFree(title, exceptId) {
  const all = await repository.findAll();
  const key = titleKey(title);
  const taken = all.some((recipe) => recipe.id !== exceptId && titleKey(recipe.title) === key);
  if (taken) {
    throw new ConflictError(`A recipe titled "${title.trim()}" already exists`);
  }
}

function matchesText(recipe, needle) {
  return recipe.title.toLowerCase().includes(needle)
    || recipe.steps.some((step) => step.toLowerCase().includes(needle));
}

function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return String(a).localeCompare(String(b), 'en', { sensitivity: 'base' });
}

async function list({ q, cuisine, difficulty, sort = DEFAULT_SORT, order = DEFAULT_ORDER } = {}) {
  const all = await repository.findAll();
  const needle = q ? q.toLowerCase() : null;

  const filtered = all.filter((recipe) => (
    (needle === null || matchesText(recipe, needle))
    && (!cuisine || recipe.cuisine === cuisine)
    && (!difficulty || recipe.difficulty === difficulty)
  ));

  const direction = order === 'desc' ? -1 : 1;
  return filtered.sort((a, b) => direction * compareValues(a[sort], b[sort]));
}

async function getById(id) {
  const recipe = await repository.findById(id);
  if (!recipe) {
    throw new NotFoundError(`Recipe ${id} not found`);
  }
  return recipe;
}

async function create(data) {
  await assertTitleIsFree(data.title);
  return repository.insert(data);
}

async function update(id, data) {
  await getById(id);
  await assertTitleIsFree(data.title, id);
  return repository.update(id, data);
}

async function remove(id) {
  await getById(id);
  await repository.remove(id);
}

module.exports = { list, getById, create, update, remove };