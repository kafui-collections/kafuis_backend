const mongoose = require('mongoose');


const tokenSchema = new mongoose.Schema({
  email: { type: String, required: true },
  token: { type: String, required: true },
  purpose: { type: String, enum: ['verify', 'reset'], required: true },
  createdAt: { type: Date, default: Date.now }
});

tokenSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 }); // 5 minutes TTL

module.exports = mongoose.model('Token', tokenSchema);
