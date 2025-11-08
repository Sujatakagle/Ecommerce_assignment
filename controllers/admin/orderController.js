const { validationResult } = require('express-validator');
const { UpdateOrderStatusDto } = require('../../dtos/order.dto');
const db = require('../../models');

// List every order for admin oversight
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await db.Order.findAll({
      include: [
        {
          model: db.User,
          as: 'User',
          attributes: ['id', 'email'],
        },
        {
          model: db.OrderItem,
          as: 'OrderItems',
          include: [{ model: db.Product, as: 'Product' }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

// Update the processing status of an order
const updateOrderStatus = [
  ...UpdateOrderStatusDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    try {
      const order = await db.Order.findByPk(req.params.id);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      order.status = status;
      await order.save();

      res.status(200).json({
        success: true,
        message: "Order status updated successfully",
        data: order
      });
    } catch (error) {
      next(error);
    }
  }
];

module.exports = {
  getAllOrders,
  updateOrderStatus,
};