const express = require('express');
const recipes = require('../controllers/recipes.controller');
const calculator = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const { listQuerySchema } = require('../lib/recipe-schema');
const { calculatorSchema } = require('../lib/calculator-schema');

const router = express.Router();

router.get('/recipes', validate(listQuerySchema, 'query'), recipes.apiList);
router.get('/recipes/:id', recipes.loadRecipe, recipes.apiShow);
router.get('/calculate', validate(calculatorSchema, 'query'), calculator.apiCalculate);

module.exports = router;