const db = require('../../models');

// Retrieve order history for the authenticated user
const getOrderHistory = async (req, res, next) => {
  try {
    const orders = await db.Order.findAll({
      where: { userId: req.user.id },
      include: [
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
      message: "Order history fetched successfully",
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

// Fetch a specific order owned by the user
const getOrderById = async (req, res, next) => {
  try {
    const order = await db.Order.findOne({
      where: { id: req.params.id, userId: req.user.id },
      include: [
        {
          model: db.OrderItem,
          as: 'OrderItems',
          include: [{ model: db.Product, as: 'Product' }],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      data: order
    });
  } catch (error) {
    next(error);
  }
};

// Convert the cart into an order transaction
const placeOrder = async (req, res, next) => {
  const userId = req.user.id;
  const transaction = await db.sequelize.transaction();

  try {
    const cartItems = await db.Cart.findAll({
      where: { userId },
      include: [{ model: db.Product, as: 'Product' }],
      transaction,
    });

    if (cartItems.length === 0) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cart is empty'
      });
    }

    for (const item of cartItems) {
      if (item.quantity > item.Product.stock) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.Product.name}`
        });
      }
    }

    const totalAmount = cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );

    const order = await db.Order.create(
      {
        userId,
        totalAmount,
        status: 'pending',
      },
      { transaction }
    );

    const orderItems = [];
    for (const item of cartItems) {
      const orderItem = await db.OrderItem.create(
        {
          orderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        },
        { transaction }
      );

      await item.Product.update(
        { stock: item.Product.stock - item.quantity },
        { transaction }
      );

      orderItems.push(orderItem);
    }

    await db.Cart.destroy({
      where: { userId },
      transaction,
    });

    await transaction.commit();

    const completeOrder = await db.Order.findByPk(order.id, {
      include: [
        {
          model: db.OrderItem,
          as: 'OrderItems',
          include: [{ model: db.Product, as: 'Product' }],
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: completeOrder
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

module.exports = {
  getOrderHistory,
  getOrderById,
  placeOrder,
};