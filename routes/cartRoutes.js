const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authMiddleware } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Cart
 *   description: Shopping cart management
 */

/**
 * @swagger
 * /api/cart:
 *   get:
 *     summary: Get the authenticated user's cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart retrieved successfully
 *       500:
 *         description: Failed to retrieve cart
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.userId }) || { items: [] };
    res.status(200).json(cart);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve cart', error: err.message });
  }
});

/**
 * @swagger
 * /api/cart/add:
 *   post:
 *     summary: Add an item to the cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *               - quantity
 *               - size
 *               - color
 *             properties:
 *               productId:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               size:
 *                 type: string
 *               color:
 *                 type: string
 *     responses:
 *       200:
 *         description: Item added to cart
 *       500:
 *         description: Failed to add item
 */
router.post('/add', authMiddleware, async (req, res) => {
  try {
    const { productId, quantity, size, color } = req.body;
    const product = await Product.findOne({ productId });

    if (!product) return res.status(404).json({ message: 'Product not found' });

    const discount = product.discount || 0;
    const priceAfterDiscount = product.price - (product.price * discount) / 100;
    const itemTotal = quantity * priceAfterDiscount;

    let cart = await Cart.findOne({ userId: req.user.userId });
    if (!cart) {
      cart = new Cart({ userId: req.user.userId, items: [] });
    }

    const existingItem = cart.items.find(
      item => item.productId === productId && item.size === size && item.color === color
    );

    if (existingItem) {
      existingItem.quantity += quantity;
      existingItem.total = existingItem.quantity * priceAfterDiscount;
    } else {
      cart.items.push({
        productId,
        name: product.name,
        image: product.images[0],
        quantity,
        size,
        color,
        price: priceAfterDiscount,
        total: itemTotal,
      });
    }

    await cart.save();
    res.status(200).json(cart);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add to cart', error: err.message });
  }
});

/**
 * @swagger
 * /api/cart/update:
 *   put:
 *     summary: Update quantity, size, or color of a cart item
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *               - quantity
 *               - size
 *               - color
 *             properties:
 *               productId:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               size:
 *                 type: string
 *               color:
 *                 type: string
 *     responses:
 *       200:
 *         description: Cart item updated
 *       404:
 *         description: Item or cart not found
 *       500:
 *         description: Failed to update item
 */
router.put('/update', authMiddleware, async (req, res) => {
  try {
    const { productId, quantity, size, color } = req.body;

    const cart = await Cart.findOne({ userId: req.user.userId });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    const item = cart.items.find(
      item => item.productId === productId && item.size === size && item.color === color
    );

    if (!item) return res.status(404).json({ message: 'Item not found in cart' });

    item.quantity = quantity;
    item.total = quantity * item.price;

    await cart.save();
    res.status(200).json(cart);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update cart item', error: err.message });
  }
});


/**
 * @swagger
 * /api/cart/remove/{productId}:
 *   delete:
 *     summary: Remove an item from the cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: size
 *         schema:
 *           type: string
 *       - in: query
 *         name: color
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Item removed
 *       500:
 *         description: Failed to remove item
 */
router.delete('/remove/:productId', authMiddleware, async (req, res) => {
  try {
    const { productId } = req.params;
    const { size, color } = req.query;

    const cart = await Cart.findOne({ userId: req.user.userId });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    cart.items = cart.items.filter(
      item => !(item.productId === productId && item.size === size && item.color === color)
    );

    await cart.save();
    res.status(200).json({ message: 'Item removed', cart });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove item', error: err.message });
  }
});

/**
 * @swagger
 * /api/cart/clear:
 *   delete:
 *     summary: Clear all items from the cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared
 *       500:
 *         description: Failed to clear cart
 */
router.delete('/clear', authMiddleware, async (req, res) => {
  try {
    await Cart.findOneAndUpdate({ userId: req.user.userId }, { items: [] });
    res.status(200).json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to clear cart', error: err.message });
  }
});


module.exports = router;
