const AppError = require('../utils/AppError');

function validate(schema) {
  return function validationMiddleware(req, _res, next) {
    const parsed = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', details));
    }

    if (parsed.data.body !== undefined) {
      req.body = parsed.data.body;
    }
    if (parsed.data.query !== undefined) {
      req.query = parsed.data.query;
    }
    if (parsed.data.params !== undefined) {
      req.params = parsed.data.params;
    }

    return next();
  };
}

module.exports = validate;
