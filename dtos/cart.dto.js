const { checkSchema } = require('express-validator');

const AddToCartDto = checkSchema({
  productId: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Product is required',
    },
    isInt: {
      errorMessage: 'Product must be a valid identifier',
    },
    toInt: true,
  },
  quantity: {
    in: ['body'],
    optional: true,
    isInt: {
      options: { min: 1 },
      errorMessage: 'Quantity must be at least 1',
    },
    toInt: true,
  },
});

const UpdateCartItemDto = checkSchema({
  quantity: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Quantity is required',
    },
    isInt: {
      options: { min: 0 },
      errorMessage: 'Quantity must be a non-negative integer',
    },
    toInt: true,
  },
});

module.exports = {
  AddToCartDto,
  UpdateCartItemDto,
};
