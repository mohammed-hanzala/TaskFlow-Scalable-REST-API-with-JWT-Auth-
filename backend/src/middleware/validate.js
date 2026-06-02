const { sendError } = require('../utils/response');

/**
 * Joi validation middleware factory
 * Usage: validate(schema) — validates req.body against the Joi schema
 */
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,      // Return all errors, not just first
      stripUnknown: true,     // Remove unknown fields (sanitization)
      convert: true,          // Allow type coercion (e.g., string -> number)
    });

    if (error) {
      const errors = error.details.map((d) => d.message.replace(/['"]/g, ''));
      return sendError(res, 'Validation failed', 422, errors);
    }

    req.body = value; // Replace body with sanitized/coerced value
    next();
  };
};

module.exports = { validate };
