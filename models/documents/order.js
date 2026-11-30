const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  paymentMethod: { type: String, default: 'Tarjeta' },
  items: [
    {
      productId: Number,
      variantId: Number,
      sku: String,
      name: String,
      quantity: { type: Number, default: 1 },
      unitPrice: { type: Number, default: 0 },
    },
  ],
  totals: {
    subtotal: { type: Number, default: 0 },
    shipping: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
  },
  shippingAddress: {
    street: String,
    number: String,
    city: String,
    state: String,
    postalCode: String,
    country: String,
  },
  status: { type: String, default: 'Creado' },
  statusHistory: [
    {
      status: { type: String, required: true },
      changedById: { type: Number, default: null },
      changedAt: { type: Date, default: Date.now },
      note: { type: String, default: '' },
    },
  ],
}, {
  timestamps: true,
});

module.exports = mongoose.model('Order', orderSchema);
