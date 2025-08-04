const mongoose = require('mongoose');

const returnItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  jewelleryType: {
    type: String,
    required: true
  },
  purity: {
    type: String,
    required: true
  },
  weight: {
    type: Number,
    required: true
  },
  originalPrice: {
    type: Number,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  condition: {
    type: String,
    enum: ['Good', 'Damaged', 'Scratched'],
    required: true
  },
  reason: {
    type: String,
    enum: ['Damaged', 'Customer Changed Mind', 'Size Issue', 'Defective', 'Other'],
    required: true
  },
  refundAmount: {
    type: Number,
    required: true
  },
  damageDeduction: {
    type: Number,
    default: 0
  },
  goldRateValuation: {
    enabled: {
      type: Boolean,
      default: false
    },
    currentGoldRate: {
      type: Number,
      default: 0
    },
    calculatedValue: {
      type: Number,
      default: 0
    }
  }
});

const returnSchema = new mongoose.Schema({
  originalInvoice: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice',
    required: true
  },
  customerName: {
    type: String,
    required: true
  },
  customerPhone: {
    type: String,
    required: true
  },
  returnType: {
    type: String,
    enum: ['Partial', 'Full'],
    required: true
  },
  items: [returnItemSchema],
  totalRefundAmount: {
    type: Number,
    required: true
  },
  refundMethod: {
    type: String,
    enum: ['Cash', 'Store Credit', 'Bank Transfer'],
    required: true
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Completed', 'Rejected'],
    default: 'Pending'
  },
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Indexes for faster queries
returnSchema.index({ originalInvoice: 1 });
returnSchema.index({ customerPhone: 1 });
returnSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Return', returnSchema); 