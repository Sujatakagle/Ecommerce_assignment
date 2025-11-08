const { validationResult } = require('express-validator');
const { AddToCartDto, UpdateCartItemDto } = require('../../dtos/cart.dto');
const db = require('../../models');

// Retrieve the authenticated user's cart
const getCart = async (req, res, next) => {
  try {
    const cartItems = await db.Cart.findAll({
      where: { userId: req.user.id },
      include: [{ model: db.Product, as: 'Product' }],
    });
    res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      data: cartItems
    });
  } catch (error) {
    next(error);
  }
};

// Add an item to the user's cart
const addToCart = [
  ...AddToCartDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { productId, quantity = 1 } = req.body;
    const userId = req.user.id;

    try {
      const product = await db.Product.findByPk(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }
      if (product.stock < quantity) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient stock'
        });
      }

      let cartItem = await db.Cart.findOne({
        where: { userId, productId },
      });

      if (cartItem) {
        cartItem.quantity += quantity;
        if (cartItem.quantity > product.stock) {
          return res.status(400).json({
            success: false,
            message: 'Insufficient stock'
          });
        }
        await cartItem.save();
      } else {
        cartItem = await db.Cart.create({
          userId,
          productId,
          quantity,
          price: product.price,
        });
      }

      res.status(200).json({
        success: true,
        message: "Item added to cart successfully",
        data: cartItem
      });
    } catch (error) {
      next(error);
    }
  }
];

// Update quantity for an existing cart line
const updateCartItem = [
  ...UpdateCartItemDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { quantity } = req.body;
    const userId = req.user.id;
    const cartId = req.params.id;

    try {
      const cartItem = await db.Cart.findOne({
        where: { id: cartId, userId },
        include: [{ model: db.Product, as: 'Product' }],
      });

      if (!cartItem) {
        return res.status(404).json({
          success: false,
          message: 'Cart item not found'
        });
      }

      if (quantity === 0) {
        await cartItem.destroy();
        return res.status(200).json({
          success: true,
          message: 'Item removed from cart'
        });
      }

      if (quantity > cartItem.Product.stock) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient stock'
        });
      }

      cartItem.quantity = quantity;
      await cartItem.save();

      res.status(200).json({
        success: true,
        message: "Cart item updated successfully",
        data: cartItem
      });
    } catch (error) {
      next(error);
    }
  }
];

// Remove a single cart item by id
const removeFromCart = async (req, res, next) => {
  const userId = req.user.id;
  const cartId = req.params.id;

  try {
    const cartItem = await db.Cart.findOne({
      where: { id: cartId, userId },
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    await cartItem.destroy();
    res.status(200).json({
      success: true,
      message: 'Item removed from cart'
    });
  } catch (error) {
    next(error);
  }
};

// Empty the user's entire cart
const clearCart = async (req, res, next) => {
  const userId = req.user.id;

  try {
    await db.Cart.destroy({
      where: { userId },
    });
    res.status(200).json({
      success: true,
      message: 'Cart cleared successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
};