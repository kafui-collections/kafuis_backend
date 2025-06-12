const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const orderSchema = new mongoose.Schema({
  orderId: { type: String, default: uuidv4, unique: true },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [
    {
      product: { type: String, required: true }, // Store product UUID string
      quantity: { type: Number, required: true, min: 1 },
      size: { type: String },
      color: { type: String },
      priceAtPurchase: { type: Number, required: true },
      productSnapshot: {
        name: String,
        image: String,
        brand: String
      }
    }
  ],
  totalAmount: { type: Number, required: true },
  isPaid: { type: Boolean, default: false },
  paymentConfirmedAt: { type: Date },
  status: {
    type: String,
    enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
    default: 'Pending'
  },
  shippingAddress: {
    street: String,
    city: String,
    region: String,
    country: String,
    postalCode: String
  },
  paymentMethod: {
    type: String,
    enum: ['card', 'momo', 'cash'],
    default: 'cash'
  },
  loyaltyPointsEarned: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
