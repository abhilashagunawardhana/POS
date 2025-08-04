const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema(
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
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

// Compound index to ensure unique currency pairs per user
favoriteSchema.index({ user: 1, baseCurrency: 1, targetCurrency: 1 }, { unique: true });

module.exports = mongoose.model('Favorite', favoriteSchema); 