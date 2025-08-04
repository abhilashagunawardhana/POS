const mongoose = require('mongoose');

const conversionHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    baseCurrency: {
      type: String,
      required: true,
      uppercase: true
    },
    targetCurrency: {
      type: String,
      required: true,
      uppercase: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01
    },
    convertedAmount: {
      type: Number,
      required: true,
      min: 0.000001
    },
    rateUsed: {
      type: Number,
      required: true,
      min: 0.000001
    },
    type: {
      type: String,
      enum: ['buy', 'sell'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'completed'
    }
  },
  { timestamps: true }
);

// Indexes for faster queries
conversionHistorySchema.index({ user: 1 });
conversionHistorySchema.index({ createdAt: -1 });

module.exports = mongoose.model('ConversionHistory', conversionHistorySchema);