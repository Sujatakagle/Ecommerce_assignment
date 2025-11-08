const { checkSchema } = require('express-validator');

const SignupDto = checkSchema({
  email: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Email is required',
    },
    isEmail: {
      errorMessage: 'Email must be valid',
    },
    normalizeEmail: true,
  },
  password: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Password is required',
    },
    isLength: {
      options: { min: 6 },
      errorMessage: 'Password must be at least 6 characters',
    },
    trim: true,
  },
  role: {
    in: ['body'],
    optional: true,
    isIn: {
      options: [['admin', 'customer']],
      errorMessage: 'Role must be admin or customer',
    },
  },
});

const LoginDto = checkSchema({
  email: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Email is required',
    },
    isEmail: {
      errorMessage: 'Email must be valid',
    },
    normalizeEmail: true,
  },
  password: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Password is required',
    },
    trim: true,
  },
});

module.exports = {
  SignupDto,
  LoginDto,
};
