const CUISINES = ['italian', 'kazakh', 'japanese', 'mexican', 'french', 'indian', 'american', 'other'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const SORT_FIELDS = ['title', 'cookTimeMin', 'servings', 'createdAt'];
const ORDERS = ['asc', 'desc'];
const DEFAULT_SORT = 'createdAt';
const DEFAULT_ORDER = 'desc';

const recipeSchema = {
  title: { type: 'string', required: true, min: 3, max: 120 },
  cuisine: { type: 'enum', required: true, values: CUISINES },
  cookTimeMin: { type: 'integer', required: true, min: 1, max: 600 },
  servings: { type: 'integer', required: true, min: 1, max: 50 },
  difficulty: { type: 'enum', required: true, values: DIFFICULTIES },
  steps: { type: 'array', required: true, min: 1, max: 30, item: { type: 'string', min: 1, max: 500 } },
};

const listQuerySchema = {
  q: { type: 'string', max: 100 },
  cuisine: { type: 'enum', values: CUISINES },
  difficulty: { type: 'enum', values: DIFFICULTIES },
  sort: { type: 'enum', values: SORT_FIELDS },
  order: { type: 'enum', values: ORDERS },
};

module.exports = {
  CUISINES,
  DIFFICULTIES,
  SORT_FIELDS,
  ORDERS,
  DEFAULT_SORT,
  DEFAULT_ORDER,
  recipeSchema,
  listQuerySchema,
};