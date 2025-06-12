const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const { authMiddleware } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: User Orders
 *   description: Endpoints for users to manage their own orders
 */

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all orders for the authenticated user
 *     tags: [User Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.userId }).sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch user orders', error: err.message });
  }
});

/**
 * @swagger
 * /api/orders/{orderId}:
 *   get:
 *     summary: Get a specific order by orderId (must belong to user)
 *     tags: [User Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order retrieved successfully
 *       404:
 *         description: Order not found or access denied
 */
router.get('/:orderId', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
      user: req.user.userId,
    });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    res.status(200).json(order);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch order', error: err.message });
  }
});

/**
 * @swagger
 * /api/orders/{orderId}/cancel:
 *   patch:
 *     summary: Cancel an order (only if status is Pending)
 *     tags: [User Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order cancelled successfully
 *       400:
 *         description: Cannot cancel this order
 *       404:
 *         description: Order not found
 */
router.patch('/:orderId/cancel', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
      user: req.user.userId,
    });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (order.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending orders can be cancelled' });
    }

    order.status = 'Cancelled';
    await order.save();

    res.status(200).json({ message: 'Order cancelled', order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to cancel order', error: err.message });
  }
});


/**
 * @swagger
 * /api/orders/confirm:
 *   post:
 *     summary: Confirm an order from the current cart
 *     tags: [User Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - shippingAddress
 *               - paymentMethod
 *             properties:
 *               shippingAddress:
 *                 type: object
 *                 properties:
 *                   street: { type: string }
 *                   city: { type: string }
 *                   region: { type: string }
 *                   country: { type: string }
 *                   postalCode: { type: string }
 *               paymentMethod:
 *                 type: string
 *                 enum: [card, momo, cash]
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Empty cart or invalid data
 */
router.post('/confirm', authMiddleware, async (req, res) => {
  try {
    const { shippingAddress, paymentMethod } = req.body;
    const cart = await Cart.findOne({ userId: req.user.userId });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const totalAmount = cart.items.reduce((sum, item) => sum + item.total, 0);
    const loyaltyPoints = Math.floor(totalAmount / 100) * 100;

    const newOrder = new Order({
      user: req.user.userId,
      items: cart.items.map(item => ({
        product: item.productId,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        priceAtPurchase: item.price,
        productSnapshot: {
          name: item.name,
          image: item.image,
          brand: '' // Optional
        }
      })),
      totalAmount,
      shippingAddress,
      paymentMethod,
      loyaltyPointsEarned: loyaltyPoints
    });

    await newOrder.save();

    cart.items = [];
    await cart.save();

    res.status(201).json({ message: 'Order placed successfully', order: newOrder });
  } catch (err) {
    res.status(500).json({ message: 'Failed to confirm order', error: err.message });
  }
});


/**
 * @swagger
 * /api/orders/{orderId}/confirm-payment:
 *   patch:
 *     summary: Confirm payment for an order
 *     tags: [User Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payment confirmed
 *       404:
 *         description: Order not found
 */
router.patch('/:orderId/confirm-payment', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
      user: req.user.userId
    });
 
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.isPaid = true;
    order.paymentConfirmedAt = new Date();

    await order.save();

    res.status(200).json({ message: 'Payment confirmed', order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to confirm payment', error: err.message });
  }
});


module.exports = router;
