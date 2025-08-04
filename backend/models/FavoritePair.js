const mongoose = require('mongoose');

const favoritePairSchema = new mongoose.Schema({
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
  }
}, {
  timestamps: true
});

// Ensure unique combination of user and currency pair
favoritePairSchema.index(
  { user: 1, baseCurrency: 1, targetCurrency: 1 }, 
  { unique: true }
);

module.exports = mongoose.model('FavoritePair', favoritePairSchema);