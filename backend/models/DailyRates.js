const mongoose = require('mongoose');

const dailyRatesSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
      unique: true,
      index: true
    },
    rates: {
      type: Map,
      of: {
        code: String,
        value: Number
      },
      required: true
    },
    source: {
      type: String,
      default: 'CurrencyAPI'
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

// Index for faster queries
dailyRatesSchema.index({ date: -1 });

module.exports = mongoose.model('DailyRates', dailyRatesSchema); 