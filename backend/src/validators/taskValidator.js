const Joi = require('joi');

const createTaskSchema = Joi.object({
  title: Joi.string().min(2).max(200).trim().required().messages({
    'string.min': 'Title must be at least 2 characters',
    'string.max': 'Title must not exceed 200 characters',
    'any.required': 'Title is required',
  }),
  description: Joi.string().max(2000).trim().allow('', null).optional().messages({
    'string.max': 'Description must not exceed 2000 characters',
  }),
  status: Joi.string()
    .valid('todo', 'in-progress', 'done')
    .default('todo')
    .optional()
    .messages({
      'any.only': 'Status must be one of: todo, in-progress, done',
    }),
  priority: Joi.string()
    .valid('low', 'medium', 'high')
    .default('medium')
    .optional()
    .messages({
      'any.only': 'Priority must be one of: low, medium, high',
    }),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().min(2).max(200).trim().optional(),
  description: Joi.string().max(2000).trim().allow('', null).optional(),
  status: Joi.string().valid('todo', 'in-progress', 'done').optional().messages({
    'any.only': 'Status must be one of: todo, in-progress, done',
  }),
  priority: Joi.string().valid('low', 'medium', 'high').optional().messages({
    'any.only': 'Priority must be one of: low, medium, high',
  }),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

module.exports = { createTaskSchema, updateTaskSchema };
