const { checkSchema } = require('express-validator');

const CreateCategoryDto = checkSchema({
  name: {
    in: ['body'],
    trim: true,
    notEmpty: {
      errorMessage: 'Name is required',
    },
  },
  description: {
    in: ['body'],
    optional: true,
    trim: true,
  },
});

const UpdateCategoryDto = checkSchema({
  name: {
    in: ['body'],
    optional: true,
    trim: true,
    notEmpty: {
      errorMessage: 'Name cannot be empty',
    },
  },
  description: {
    in: ['body'],
    optional: true,
    trim: true,
  },
});

module.exports = {
  CreateCategoryDto,
  UpdateCategoryDto,
};
