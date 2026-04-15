const Joi = require('joi');

const orderItemSchema = Joi.object({
  productName: Joi.string().min(1).max(200).required(),
  quantity: Joi.number().integer().min(1).required(),
  price: Joi.number().min(0).precision(2).required(),
});

const shippingAddressSchema = Joi.object({
  street: Joi.string().required(),
  city: Joi.string().required(),
  state: Joi.string().required(),
  zipCode: Joi.string().required(),
  country: Joi.string().default('US'),
});

const createOrderSchema = Joi.object({
  userId: Joi.string().required(),
  items: Joi.array().items(orderItemSchema).min(1).required(),
  shippingAddress: shippingAddressSchema.required(),
  notes: Joi.string().max(500).allow(''),
});

const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')
    .required(),
});

const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      const errors = error.details.map((detail) => detail.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    req.validatedBody = value;
    next();
  };
};

module.exports = { createOrderSchema, updateOrderStatusSchema, validate };
