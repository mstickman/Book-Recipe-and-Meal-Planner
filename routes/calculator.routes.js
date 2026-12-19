const express = require('express');
const controller = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const { calculatorSchema } = require('../lib/calculator-schema');

const router = express.Router();

function whenSubmitted(middleware) {
  return (req, res, next) => {
    if (Object.keys(req.query).length === 0) {
      return next();
    }
    middleware(req, res, next);
  };
}

router.get('/', whenSubmitted(validate(calculatorSchema, 'query')), controller.page, controller.formError);

module.exports = router;