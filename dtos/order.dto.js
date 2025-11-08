const { checkSchema } = require('express-validator');

const UpdateOrderStatusDto = checkSchema({
  status: {
    in: ['body'],
    notEmpty: {
      errorMessage: 'Status is required',
    },
    isIn: {
      options: [['pending', 'processing', 'shipped', 'delivered', 'cancelled']],
      errorMessage: 'Status is invalid',
    },
  },
});

module.exports = {
  UpdateOrderStatusDto,
};
