const Joi = require('joi');

const productSchema = Joi.object({
  name: Joi.string().trim().required(),
  description: Joi.string().trim().required(),
  price: Joi.number().positive().required(),
  category: Joi.string().trim().required(),
  image: Joi.string().allow(''),
  stock: Joi.number().integer().min(0).default(0),
  isActive: Joi.boolean()
});

module.exports = { productSchema };