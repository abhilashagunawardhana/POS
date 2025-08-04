// backend/models/Invoice.js
const mongoose = require('mongoose');

const invoiceItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  name: String,
  jewelleryType: String,
  purity: String,
  weight: Number,
  pricePerGram: Number,
  quantity: Number,
  price: Number,
  totalPrice: Number
});

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: { 
    type: String, 
    required: true, 
    unique: true 
  },
  customerName: { 
    type: String, 
    required: true 
  },
  customerPhone: { 
    type: String, 
    required: true 
  },
  items: [invoiceItemSchema],
  subTotal: Number,
  totalAmount: Number,
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Invoice', invoiceSchema);
