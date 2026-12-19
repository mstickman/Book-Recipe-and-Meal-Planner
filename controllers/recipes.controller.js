const service = require('../services/recipes.service');
const loadItem = require('../middlewares/load-item');
const {
  CUISINES,
  DIFFICULTIES,
  SORT_FIELDS,
  ORDERS,
  DEFAULT_SORT,
  DEFAULT_ORDER,
  recipeSchema,
} = require('../lib/recipe-schema');

const MESSAGES = {
  created: 'Recipe created',
  updated: 'Recipe updated',
  deleted: 'Recipe deleted',
};

const SORT_LABELS = {
  title: 'Title',
  cookTimeMin: 'Cooking time',
  servings: 'Servings',
  createdAt: 'Date added',
};

const loadRecipe = loadItem(service.getById);

function messageFrom(req) {
  const key = req.query.msg;
  return typeof key === 'string' && Object.hasOwn(MESSAGES, key) ? MESSAGES[key] : null;
}

function toFormValues(source = {}) {
  const values = {};
  for (const name of Object.keys(recipeSchema)) {
    const raw = source[name];
    values[name] = Array.isArray(raw) ? raw.join('\n') : (raw ?? '');
  }
  return values;
}

function renderForm(res, mode, values, errors = {}, status = 200) {
  const editing = mode === 'edit';
  res.status(status).render('recipes/form', {
    title: editing ? 'Edit recipe' : 'New recipe',
    action: editing ? `/recipes/${res.locals.item.id}` : '/recipes',
    values,
    errors,
    cuisines: CUISINES,
    difficulties: DIFFICULTIES,
    rules: recipeSchema,
  });
}

async function list(req, res) {
  const filters = req.validated;
  const recipes = await service.list(filters);
  res.render('recipes/list', {
    title: 'Recipes',
    recipes,
    message: messageFrom(req),
    selected: {
      q: filters.q || '',
      cuisine: filters.cuisine || '',
      difficulty: filters.difficulty || '',
      sort: filters.sort || DEFAULT_SORT,
      order: filters.order || DEFAULT_ORDER,
    },
    cuisines: CUISINES,
    difficulties: DIFFICULTIES,
    sortFields: SORT_FIELDS.map((value) => ({ value, label: SORT_LABELS[value] })),
    orders: ORDERS,
  });
}

async function apiList(req, res) {
  res.json(await service.list(req.validated));
}

function apiShow(req, res) {
  res.json(req.item);
}

function show(req, res) {
  res.render('recipes/show', { title: req.item.title, recipe: req.item, message: messageFrom(req) });
}

function newForm(req, res) {
  renderForm(res, 'new', toFormValues());
}

function editForm(req, res) {
  renderForm(res, 'edit', toFormValues({ ...req.item, steps: req.item.steps.join('\n') }));
}

async function create(req, res) {
  const recipe = await service.create(req.validated);
  res.redirect(303, `/recipes/${recipe.id}?msg=created`);
}

async function update(req, res) {
  await service.update(req.item.id, req.validated);
  res.redirect(303, `/recipes/${req.item.id}?msg=updated`);
}

async function remove(req, res) {
  await service.remove(req.item.id);
  res.redirect(303, '/recipes?msg=deleted');
}

function formError(mode) {
  return (err, req, res, next) => {
    if (err.status !== 400 && err.status !== 409) {
      return next(err);
    }
    const errors = err.status === 400 ? err.details : { title: err.message };
    renderForm(res, mode, toFormValues(req.body), errors, err.status);
  };
}

module.exports = { loadRecipe, list, apiList, apiShow, show, newForm, editForm, create, update, remove, formError };