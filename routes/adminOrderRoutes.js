const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const { authMiddleware, adminOnly } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Admin Orders
 *   description: Admin operations on customer orders
 */

const protected = [authMiddleware, adminOnly];

/**
 * @swagger
 * /api/admin/orders:
 *   get:
 *     summary: Get all customer orders
 *     tags: [Admin Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 */
router.get('/', protected, async (req, res) => {
  try {
    const orders = await Order.find().populate('user', 'username email').sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders', error: err.message });
  }
});

/**
 * @swagger
 * /api/admin/orders/{orderId}:
 *   put:
 *     summary: Update order status or payment info
 *     tags: [Admin Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, Processing, Shipped, Delivered, Cancelled]
 *               isPaid:
 *                 type: boolean
 *               paymentConfirmedAt:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Order updated successfully
 *       404:
 *         description: Order not found
 */
router.put('/:orderId', protected, async (req, res) => {
  try {
    const updated = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      req.body,
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order', error: err.message });
  }
});

/**
 * @swagger
 * /api/admin/orders/{orderId}/items:
 *   delete:
 *     summary: Remove an item from an order
 *     tags: [Admin Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Item removed from order
 *       404:
 *         description: Order or item not found
 */
router.delete('/:orderId/items', protected, async (req, res) => {
  const { productId } = req.query;
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const initialLength = order.items.length;
    order.items = order.items.filter(item => item.product.toString() !== productId);

    if (order.items.length === initialLength) {
      return res.status(404).json({ message: 'Item not found in order' });
    }

    order.totalAmount = order.items.reduce(
      (sum, item) => sum + item.priceAtPurchase * item.quantity,
      0
    );

    await order.save();
    res.status(200).json({ message: 'Item removed and order updated', order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove item', error: err.message });
  }
});

/**
 * @swagger
 * /api/admin/orders/{orderId}:
 *   delete:
 *     summary: Delete an entire order
 *     tags: [Admin Orders]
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
 *         description: Order deleted successfully
 *       404:
 *         description: Order not found
 */
router.delete('/:orderId', protected, async (req, res) => {
  try {
    const deleted = await Order.findOneAndDelete({ orderId: req.params.orderId });
    if (!deleted) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json({ message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete order', error: err.message });
  }
});

module.exports = router;
