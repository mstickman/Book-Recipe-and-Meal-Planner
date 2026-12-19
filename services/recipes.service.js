const repository = require('../models/recipes.repository');
const { NotFoundError, ConflictError } = require('../lib/http-error');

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

function getAll() {
  return repository.findAll();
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

module.exports = { getAll, getById, create, update, remove };