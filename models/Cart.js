const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  productId: {
    type: String, // UUID from your Product schema
    required: true
  },
  name: {
    type: String, // Snapshot of the product name
    required: true
  },
  image: {
    type: String // Thumbnail or main product image URL
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  size: {
    type: String
  },
  color: {
    type: String
  },
  price: {
    type: Number,
    required: true // Snapshot of unit price at time of adding
  },
  total: {
    type: Number,
    required: true // quantity × price
  }
}, { _id: false });

const cartSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  items: [cartItemSchema],
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Cart', cartSchema);
