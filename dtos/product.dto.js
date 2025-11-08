const { checkSchema } = require('express-validator');

const CreateProductDto = checkSchema({
  name: {
    in: ['body'],
    trim: true,
    notEmpty: {
      errorMessage: 'Name is required',
    },
  },
  price: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Price is required',
    },
    isFloat: {
      options: { min: 0 },
      errorMessage: 'Price must be a positive number',
    },
    toFloat: true,
  },
  stock: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Stock is required',
    },
    isInt: {
      options: { min: 0 },
      errorMessage: 'Stock must be a non-negative integer',
    },
    toInt: true,
  },
  categoryId: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Category is required',
    },
    isInt: {
      errorMessage: 'Category must be a valid identifier',
    },
    toInt: true,
  },
  description: {
    in: ['body'],
    optional: true,
    trim: true,
  },
});

const UpdateProductDto = checkSchema({
  name: {
    in: ['body'],
    optional: true,
    trim: true,
    notEmpty: {
      errorMessage: 'Name cannot be empty',
    },
  },
  price: {
    in: ['body'],
    optional: true,
    isFloat: {
      options: { min: 0 },
      errorMessage: 'Price must be a positive number',
    },
    toFloat: true,
  },
  stock: {
    in: ['body'],
    optional: true,
    isInt: {
      options: { min: 0 },
      errorMessage: 'Stock must be a non-negative integer',
    },
    toInt: true,
  },
  categoryId: {
    in: ['body'],
    optional: true,
    isInt: {
      errorMessage: 'Category must be a valid identifier',
    },
    toInt: true,
  },
  description: {
    in: ['body'],
    optional: true,
    trim: true,
  },
});

module.exports = {
  CreateProductDto,
  UpdateProductDto,
};
