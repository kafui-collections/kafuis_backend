// models/Product.js
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const productSchema = new mongoose.Schema({
  productId: { type: String, default: uuidv4, unique: true },
  name: { type: String, required: true, trim: true },
  description: { type: String },
  category: { type: String, required: true, index: true },
  subcategory: { type: String },
  brand: { type: String },
  price: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  stock: { type: Number, required: true },
  sizes: [{ type: String }], // e.g., ["S", "M", "L", "XL"]
  colors: [{ type: String }], // Optional if needed
  images: [{ type: String, required: true }],
  tags: [{ type: String }], // SEO & filtering
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  ratings: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
