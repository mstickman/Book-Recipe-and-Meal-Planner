const { ValidationError } = require('../lib/http-error');

function isBlank(raw) {
  return raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '');
}

function rangeMessage(name, min, max, unit) {
  if (min !== undefined && max !== undefined) {
    return `${name} must be between ${min} and ${max}${unit}`;
  }
  if (min !== undefined) {
    return `${name} must be at least ${min}${unit}`;
  }
  return `${name} must be at most ${max}${unit}`;
}

function outOfRange(size, rule) {
  return (rule.min !== undefined && size < rule.min) || (rule.max !== undefined && size > rule.max);
}

function convertString(name, raw, rule) {
  if (typeof raw !== 'string') {
    return { error: `${name} must be text` };
  }
  const value = raw.trim();
  if (outOfRange(value.length, rule)) {
    return { error: rangeMessage(name, rule.min, rule.max, ' characters') };
  }
  return { value };
}

function convertNumber(name, raw, rule, wholeOnly) {
  const value = Number(String(raw).trim());
  if (!Number.isFinite(value)) {
    return { error: `${name} must be a number` };
  }
  if (wholeOnly && !Number.isInteger(value)) {
    return { error: `${name} must be a whole number` };
  }
  if (outOfRange(value, rule)) {
    return { error: rangeMessage(name, rule.min, rule.max, '') };
  }
  return { value };
}

function convertDate(name, raw, rule) {
  const value = String(raw).trim();
  const parsed = new Date(`${value}T00:00:00.000Z`);
  const real = /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(parsed.getTime())
    && parsed.toISOString().slice(0, 10) === value;
  if (!real) {
    return { error: `${name} must be a date in YYYY-MM-DD format` };
  }
  if ((rule.min !== undefined && value < rule.min) || (rule.max !== undefined && value > rule.max)) {
    return { error: rangeMessage(name, rule.min, rule.max, '') };
  }
  return { value };
}

function convertEnum(name, raw, rule) {
  const value = typeof raw === 'string' ? raw.trim() : raw;
  if (!rule.values.includes(value)) {
    return { error: `${name} must be one of: ${rule.values.join(', ')}` };
  }
  return { value };
}

function convertArray(name, raw, rule) {
  const source = Array.isArray(raw) ? raw : String(raw ?? '').split(/\r?\n/);
  const list = source
    .map((item) => (typeof item === 'string' ? item.trim() : item))
    .filter((item) => item !== '' && item !== undefined && item !== null);
  if (list.length === 0) {
    return { missing: true };
  }
  if (outOfRange(list.length, rule)) {
    return { error: rangeMessage(name, rule.min, rule.max, ' items') };
  }
  const values = [];
  for (const item of list) {
    const result = convertValue(`Each item of ${name}`, item, rule.item);
    if (result.error) {
      return result;
    }
    values.push(result.value);
  }
  return { value: values };
}

function convertValue(name, raw, rule) {
  if (rule.type === 'array') {
    return convertArray(name, raw, rule);
  }
  if (isBlank(raw)) {
    return { missing: true };
  }
  switch (rule.type) {
    case 'string': return convertString(name, raw, rule);
    case 'number': return convertNumber(name, raw, rule, false);
    case 'integer': return convertNumber(name, raw, rule, true);
    case 'date': return convertDate(name, raw, rule);
    case 'enum': return convertEnum(name, raw, rule);
    default: throw new Error(`Unknown schema type: ${rule.type}`);
  }
}

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const input = req[source] || {};
    const values = {};
    const errors = {};

    for (const [name, rule] of Object.entries(schema)) {
      const result = convertValue(name, input[name], rule);
      if (result.missing) {
        if (rule.required) {
          errors[name] = `${name} is required`;
        }
      } else if (result.error) {
        errors[name] = result.error;
      } else {
        values[name] = result.value;
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(new ValidationError('Validation failed', errors));
    }

    req.validated = values;
    next();
  };
}

module.exports = validate;