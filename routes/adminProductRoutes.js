// routes/adminProductRoutes.js
const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { authMiddleware,  adminOnly } = require('../middleware/auth');
const multer = require('multer');
const upload = multer(); // memory storage
const { uploadToSupabase } = require('../config/supabase');

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Admin operations on products
 */

// Middleware chain: Verify token, API key, and admin role
const protected = [authMiddleware, adminOnly];

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Create a new product with image upload
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - category
 *               - price
 *               - stock
 *               - images
 *             properties:
 *               name:
 *                 type: string
 *                 example: Classic White T-Shirt
 *               description:
 *                 type: string
 *                 example: 100% cotton crew neck T-shirt
 *               category:
 *                 type: string
 *                 example: Clothing
 *               subcategory:
 *                 type: string
 *                 example: T-Shirts
 *               brand:
 *                 type: string
 *                 example: Kafui Originals
 *               price:
 *                 type: number
 *                 example: 89.99
 *               discount:
 *                 type: number
 *                 example: 10
 *               stock:
 *                 type: integer
 *                 example: 50
 *               sizes:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["S", "M", "L", "XL"]
 *               colors:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["White", "Black"]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["summer", "cotton", "bestseller"]
 *               isFeatured:
 *                 type: boolean
 *                 example: true
 *               isActive:
 *                 type: boolean
 *                 example: true
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Product created successfully
 *       400:
 *         description: Error creating product
 */
router.post('/', protected, upload.array('images'), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'At least one image file is required' });
    }

    const imageUrls = await uploadToSupabase(req.files, 'products');

    if (!imageUrls || imageUrls.length === 0) {
      return res.status(400).json({ message: 'Image upload failed. No URLs returned.' });
    }

    // Normalize comma-separated fields to arrays
    const normalizeToArray = value => {
      if (!value) return [];
      return Array.isArray(value)
        ? value
        : value.split(',').map(item => item.trim()).filter(Boolean);
    };

    const productData = {
      ...req.body,
      images: imageUrls,
      sizes: normalizeToArray(req.body.sizes),
      colors: normalizeToArray(req.body.colors),
      tags: normalizeToArray(req.body.tags),
      isFeatured: req.body.isFeatured === 'true',
      isActive: req.body.isActive === 'true',
      price: parseFloat(req.body.price),
      discount: parseFloat(req.body.discount || 0),
      stock: parseInt(req.body.stock, 10)
    };

    const product = await Product.create(productData);
    res.status(201).json(product);
  } catch (err) {
    console.error('Product creation error:', err);
    res.status(400).json({
      message: 'Error creating product',
      error: err.message,
    });
  }
});



/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *       - apiKeyAuth: []
 *     responses:
 *       200:
 *         description: List of products
 */
router.get('/', async (req, res) => {
  try {
    const products = await Product.find();
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve products', error: err.message });
  }
});

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Get a product by ID
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *       - apiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The product ID
 *     responses:
 *       200:
 *         description: Product found
 *       404:
 *         description: Product not found
 */
router.get('/:id', protected, async (req, res) => {
  try {
    const product = await Product.findOne({ productId: req.params.id });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json(product);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving product', error: err.message });
  }
});


/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Update a product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *       - apiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The product ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example:
 *             name: Updated T-Shirt
 *             description: Updated description for the t-shirt
 *             category: Clothing
 *             subcategory: T-Shirts
 *             brand: Kafui Premium
 *             price: 99.99
 *             discount: 5
 *             stock: 100
 *             sizes: ["M", "L", "XL"]
 *             colors: ["White", "Grey"]
 *             images: ["/images/updated-front.jpg", "/images/updated-back.jpg"]
 *             tags: ["new", "fashion", "sale"]
 *             isFeatured: false
 *             isActive: true
 *     responses:
 *       200:
 *         description: Product updated
 *       404:
 *         description: Product not found
 */

router.put('/:id', protected, async (req, res) => {
  try {
    const updated = await Product.findOneAndUpdate(
      { productId: req.params.id }, // find by productId, not _id
      req.body,
      { new: true } // return the updated document
    );

    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Error updating product', error: err.message });
  }
});


/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Delete a product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *       - apiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The product ID
 *     responses:
 *       200:
 *         description: Product deleted
 *       404:
 *         description: Product not found
 */
router.delete('/:id', protected, async (req, res) => {
  try {
    const deleted = await Product.findOneAndDelete({ productId: req.params.id });
    if (!deleted) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting product', error: err.message });
  }
});

/**
 * @swagger
 * /api/products/stats/total:
 *   get:
 *     summary: Get total number of products
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Total number of products
 */
router.get('/stats/total', protected, async (req, res) => {
  try {
    const count = await Product.countDocuments();
    res.status(200).json({ total: count });
  } catch (err) {
    res.status(500).json({ message: 'Failed to count products', error: err.message });
  }
});

/**
 * @swagger
 * /api/products/category/{category}:
 *   get:
 *     summary: Get products by category
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: category
 *         schema:
 *           type: string
 *         required: true
 *         description: Product category name
 *     responses:
 *       200:
 *         description: Products in the category
 */
router.get('/category/:category', async (req, res) => {
  try {
    const products = await Product.find({ category: req.params.category });
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving products by category', error: err.message });
  }
});

/**
 * @swagger
 * /api/products/featured:
 *   get:
 *     summary: Get all featured products
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Featured products list
 */
router.get('/featured', protected, async (req, res) => {
  try {
    const featured = await Product.find({ isFeatured: true });
    res.status(200).json(featured);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving featured products', error: err.message });
  }
});


/**
 * @swagger
 * /api/products/{id}/toggle-active:
 *   patch:
 *     summary: Toggle a product's active status
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product UUID (productId)
 *     responses:
 *       200:
 *         description: Product status toggled
 */
router.patch('/:id/toggle-active', protected, async (req, res) => {
  try {
    const product = await Product.findOne({ productId: req.params.id });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    product.isActive = !product.isActive;
    await product.save();

    res.status(200).json({ message: 'Product active status updated', isActive: product.isActive });
  } catch (err) {
    res.status(500).json({ message: 'Error updating product status', error: err.message });
  }
});

/**
 * @swagger
 * /api/products/low-stock:
 *   get:
 *     summary: Get products with low stock (e.g., below 10)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Products with low stock
 */
router.get('/low-stock', protected, async (req, res) => {
  try {
    const lowStock = await Product.find({ stock: { $lt: 10 } });
    res.status(200).json(lowStock);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching low stock products', error: err.message });
  }
});

/**
 * @swagger
 * /api/products/public:
 *   get:
 *     summary: Public product listing with search, filters, and pagination
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by product name or tag
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: brand
 *         schema:
 *           type: string
 *       - in: query
 *         name: isFeatured
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [price, createdAt, name]
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Product list with pagination
 */

router.get('/public', async (req, res) => {
  try {
    const {
      search,
      category,
      brand,
      isFeatured,
      isActive,
      minPrice,
      maxPrice,
      sort = 'createdAt',
      order = 'desc',
      page = 1,
      limit = 10
    } = req.query;

    // Build query object
    const query = {};

    if (search) {
      const regex = new RegExp(search, 'i');
      query.$or = [
        { name: regex },
        { tags: regex },
        { category: regex },
        { brand: regex }
      ];
    }

    if (category) query.category = category;
    if (brand) query.brand = brand;
    if (isFeatured !== undefined) query.isFeatured = isFeatured === 'true';
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Fetch matching products (not paginated yet)
    let products = await Product.find(query).lean();

    // Sort manually
    products.sort((a, b) => {
      if (order === 'asc') {
        return a[sort] > b[sort] ? 1 : -1;
      } else {
        return a[sort] < b[sort] ? 1 : -1;
      }
    });

    // Pagination manually
    const start = (parseInt(page) - 1) * parseInt(limit);
    const end = start + parseInt(limit);
    const paginated = products.slice(start, end);

    res.status(200).json({
      total: products.length,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(products.length / parseInt(limit)),
      data: paginated
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch products', error: err.message });
  }
});

/**
 * @swagger
 * /api/products/fix-fields:
 *   patch:
 *     summary: Fix malformed sizes, colors, and tags arrays
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     description: Converts any single-item arrays like ["S,M,L"] into proper arrays ["S", "M", "L"] for sizes, colors, and tags.
 *     responses:
 *       200:
 *         description: Fields fixed for all products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Fields fixed for all products
 *                 updatedCount:
 *                   type: integer
 *                   example: 25
 *       500:
 *         description: Failed to fix product fields
 */
router.patch('/fix-fields', async (req, res) => {
  try {
    const products = await Product.find();

    const updates = await Promise.all(
      products.map(async (product) => {
        const updateData = {};

        const normalize = (field) => {
          const val = product[field];
          if (Array.isArray(val) && val.length === 1 && typeof val[0] === 'string' && val[0].includes(',')) {
            return val[0].split(',').map(s => s.trim());
          }
          return val;
        };

        updateData.sizes = normalize('sizes');
        updateData.colors = normalize('colors');
        updateData.tags = normalize('tags');

        return await Product.findByIdAndUpdate(product._id, updateData, { new: true });
      })
    );

    res.json({ message: 'Fields fixed for all products', updatedCount: updates.length });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fix product fields', error: err.message });
  }
});

module.exports = router;
