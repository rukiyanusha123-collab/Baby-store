const Joi = require('joi');

const productSchema = Joi.object({
  name: Joi.string().trim().required(),

  description: Joi.string().trim().required(),

  price: Joi.number().min(0).required(),

  category: Joi.string().trim().required(),

  image: Joi.string().allow('').default(''),

  age: Joi.string().trim().default('All Ages'),

  stock: Joi.number().integer().min(0).default(0),

  isActive: Joi.boolean().default(true)
});

module.exports = { productSchema };