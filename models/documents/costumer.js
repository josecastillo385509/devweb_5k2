const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  userID: { type: Number, required: true },
  name: { type: String, default: '' },
  phone: String,
  email: String,

  // Lista de direcciones del cliente EMBEBIDO
  addresses: [
    {
      type: { type: String, enum: ['SHIPPING', 'BILLING'], default: 'SHIPPING' },
      number: String,
      street: String,
      city: String,
      state: String,
      zipCode: String,
      postalCode: String,
      country: String,
    },
  ],
}, {
  timestamps: true,
});

module.exports = mongoose.model('Customer', customerSchema);
