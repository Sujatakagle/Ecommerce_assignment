const express = require('express');
const {
  getOrderHistory,
  getOrderById,
  placeOrder,
} = require('../../controllers/customer/orderController');
const { authenticateToken } = require('../../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get user's order history
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of orders
 *       401:
 *         description: Unauthorized
 *   post:
 *     summary: Place an order from cart
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Order placed successfully
 *       400:
 *         description: Validation error or empty cart
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticateToken, getOrderHistory);
router.post('/', authenticateToken, placeOrder);

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get order by ID
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Order details
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (can only view own orders)
 *       404:
 *         description: Order not found
 */
router.get('/:id', authenticateToken, getOrderById);

module.exports = router;