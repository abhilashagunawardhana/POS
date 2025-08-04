const ConversionHistory = require('../models/ConversionHistory');
const Favorite = require('../models/Favorite');
const Big = require('big.js');
const mongoose = require('mongoose');
const { getLatestRatesFromDB, manualFetchRates } = require('../services/rateFetcher');
const { getCronStatus } = require('../services/cronService');

// @desc    Get cron job status
// @route   GET /api/exchange/cron-status
// @access  Private/Admin
exports.getCronStatus = async (req, res) => {
  try {
    const status = getCronStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Get cron status error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to get cron status' 
    });
  }
};

// @desc    Get exchange rate for specific pair
// @route   GET /api/exchange/rates
// @access  Public
exports.getRates = async (req, res) => {
  try {
    const { base, target } = req.query;
    
    if (!base || !target) {
      return res.status(400).json({ 
        success: false,
        message: 'Please provide base and target currencies' 
      });
    }

    // Handle same currency conversion
    if (base.toUpperCase() === target.toUpperCase()) {
      return res.json({
        success: true,
        data: {
          pair: `${base.toUpperCase()}/${target.toUpperCase()}`,
          buyRate: 1,
          sellRate: 1,
          lastUpdated: new Date(),
          source: 'Database'
        }
      });
    }

    // Get rates from database
    const dailyRates = await getLatestRatesFromDB();
    
    if (!dailyRates || !dailyRates.rates) {
      return res.status(500).json({ 
        success: false,
        message: 'No rates available' 
      });
    }

    // Convert Map to object for easier access
    const ratesData = {};
    dailyRates.rates.forEach((value, key) => {
      ratesData[key] = value;
    });

    const baseRate = ratesData[base.toUpperCase()];
    const targetRate = ratesData[target.toUpperCase()];

    if (!baseRate || !targetRate) {
      return res.status(404).json({ 
        success: false,
        message: 'One or both currencies not found' 
      });
    }

    // Calculate cross rate
    const crossRate = targetRate.value / baseRate.value;
    
    // For currency exchange business, add a small spread (0.5%)
    const spread = 0.005;
    const buyRate = crossRate * (1 - spread);
    const sellRate = crossRate * (1 + spread);

    res.json({
      success: true,
      data: {
        pair: `${base.toUpperCase()}/${target.toUpperCase()}`,
        buyRate: parseFloat(buyRate.toFixed(6)),
        sellRate: parseFloat(sellRate.toFixed(6)),
        lastUpdated: dailyRates.lastUpdated,
        source: 'Database'
      }
    });
  } catch (error) {
    console.error('Get rates error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch exchange rates' 
    });
  }
};

// @desc    Get all available currencies
// @route   GET /api/exchange/currencies
// @access  Public
exports.getAllCurrencies = async (req, res) => {
  try {
    const dailyRates = await getLatestRatesFromDB();
    
    if (!dailyRates || !dailyRates.rates) {
      return res.status(500).json({ 
        success: false,
        message: 'No rates available' 
      });
    }

    const currencies = [];
    dailyRates.rates.forEach((value, key) => {
      currencies.push({
        code: key,
        name: value.code
      });
    });

    res.json({
      success: true,
      data: currencies
    });
  } catch (error) {
    console.error('Get currencies error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch currencies' 
    });
  }
};

// @desc    Manual trigger to fetch rates (for testing)
// @route   POST /api/exchange/fetch-rates
// @access  Private/Admin
exports.manualFetchRates = async (req, res) => {
  try {
    const result = await manualFetchRates();
    res.json({
      success: true,
      message: 'Rates fetched and stored successfully',
      data: {
        date: result.date,
        ratesCount: result.rates.size,
        lastUpdated: result.lastUpdated
      }
    });
  } catch (error) {
    console.error('Manual fetch rates error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch rates' 
    });
  }
};

// @desc    Convert currency
// @route   POST /api/exchange/convert
// @access  Private
exports.convertCurrency = async (req, res) => {
  try {
    const { base, target, amount, type } = req.body;
    
    // Validation
    if (!base || !target) {
      return res.status(400).json({ 
        success: false,
        message: 'Base and target currencies are required' 
      });
    }
    
    if (isNaN(amount) || amount <= 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Valid amount is required' 
      });
    }
    
    if (!['buy', 'sell'].includes(type)) {
      return res.status(400).json({ 
        success: false,
        message: 'Transaction type must be either "buy" or "sell"' 
      });
    }

    // Handle same currency conversion
    if (base.toUpperCase() === target.toUpperCase()) {
      const amountNum = parseFloat(amount);
      return res.json({
        success: true,
        message: 'No conversion needed',
        data: {
          transactionId: null,
          amount: amountNum,
          fromCurrency: base.toUpperCase(),
          toCurrency: target.toUpperCase(),
          convertedAmount: amountNum,
          rateUsed: 1,
          type,
          timestamp: new Date()
        }
      });
    }

    // Get current rates from database
    const dailyRates = await getLatestRatesFromDB();
    
    if (!dailyRates || !dailyRates.rates) {
      return res.status(500).json({ 
        success: false,
        message: 'No rates available' 
      });
    }

    // Convert Map to object for easier access
    const ratesData = {};
    dailyRates.rates.forEach((value, key) => {
      ratesData[key] = value;
    });

    const baseRate = ratesData[base.toUpperCase()];
    const targetRate = ratesData[target.toUpperCase()];

    if (!baseRate || !targetRate) {
      return res.status(404).json({ 
        success: false,
        message: 'One or both currencies not found' 
      });
    }

    // Calculate cross rate with spread
    const crossRate = targetRate.value / baseRate.value;
    const spread = 0.005;
    const buyRate = crossRate * (1 - spread);  // Lower rate for buying (customer pays less)
    const sellRate = crossRate * (1 + spread); // Higher rate for selling (customer pays more)

    // Perform conversion - use appropriate rate for each transaction type
    const rateToUse = type === 'buy' ? buyRate : sellRate;
    let convertedAmount;

    if (type === 'buy') {
      // Buy: User enters amount in base currency (what they want to buy), gets target currency (what they pay)
      // Example: User enters 10 USD (base) to buy, pays in LKR (target)
      // Rate: 299.94961 LKR per USD
      // Result: 10 * 299.94961 = 2999.50 LKR
      convertedAmount = new Big(amount).times(rateToUse).toNumber();
    } else {
      // Sell: User enters amount in base currency (what they sell), gets target currency (what they receive)
      // Example: User enters 10 USD (base) to sell, receives LKR (target)
      // Rate: 299.94961 LKR per USD
      // Result: 10 * 299.94961 = 2999.50 LKR
      convertedAmount = new Big(amount).times(rateToUse).toNumber();
    }

    console.log(`Conversion: ${amount} ${base} ${type} = ${convertedAmount} ${target}`);
    console.log(`Rate used: ${rateToUse} (${type === 'buy' ? 'sellRate' : 'buyRate'})`);

    // Save conversion history (only if DB is connected)
    let history = null;
    if (mongoose.connection.readyState === 1) {
      try {
        history = await ConversionHistory.create({
          user: req.user._id,
          baseCurrency: base.toUpperCase(),
          targetCurrency: target.toUpperCase(),
          amount: parseFloat(amount),
          convertedAmount: parseFloat(convertedAmount.toFixed(6)),
          rateUsed: rateToUse,
          type,
          status: 'completed'
        });
      } catch (error) {
        console.error('Failed to save conversion history:', error);
      }
    }

    res.json({
      success: true,
      message: 'Conversion successful',
      data: {
        transactionId: history?._id || null,
        amount: parseFloat(amount),
        fromCurrency: base.toUpperCase(),
        toCurrency: target.toUpperCase(),
        convertedAmount: parseFloat(convertedAmount.toFixed(6)),
        rateUsed: rateToUse,
        type,
        timestamp: history?.createdAt || new Date()
      }
    });
  } catch (error) {
    console.error('Currency conversion error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to process conversion' 
    });
  }
};

// @desc    Get user favorites
// @route   GET /api/exchange/favorites
// @access  Private
exports.getFavorites = async (req, res) => {
  console.log('getFavorites endpoint called');
  console.log('User:', req.user);
  try {
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: []
      });
    }

    const favorites = await Favorite.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: favorites
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error' 
    });
  }
};

// @desc    Add favorite
// @route   POST /api/exchange/favorites
// @access  Private
exports.addFavorite = async (req, res) => {
  try {
    const { base, target } = req.body;
    
    if (!base || !target) {
      return res.status(400).json({ 
        success: false,
        message: 'Base and target currencies are required' 
      });
    }

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      return res.status(500).json({ 
        success: false,
        message: 'Database not connected' 
      });
    }

    // Check if favorite already exists
    const existingFavorite = await Favorite.findOne({
      user: req.user._id,
      baseCurrency: base.toUpperCase(),
      targetCurrency: target.toUpperCase()
    });

    if (existingFavorite) {
      return res.status(400).json({ 
        success: false,
        message: 'This currency pair is already in your favorites' 
      });
    }

    // Create new favorite
    const favorite = await Favorite.create({
      user: req.user._id,
      baseCurrency: base.toUpperCase(),
      targetCurrency: target.toUpperCase()
    });

    res.json({
      success: true,
      message: 'Favorite added successfully',
      data: favorite
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false,
        message: 'This currency pair is already in your favorites' 
      });
    }
    res.status(500).json({ 
      success: false,
      message: 'Failed to add favorite' 
    });
  }
};

// @desc    Remove favorite
// @route   DELETE /api/exchange/favorites
// @access  Private
exports.removeFavorite = async (req, res) => {
  try {
    const { base, target } = req.body;
    
    if (!base || !target) {
      return res.status(400).json({ 
        success: false,
        message: 'Base and target currencies are required' 
      });
    }

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      return res.status(500).json({ 
        success: false,
        message: 'Database not connected' 
      });
    }

    // Find and delete the favorite
    const deletedFavorite = await Favorite.findOneAndDelete({
      user: req.user._id,
      baseCurrency: base.toUpperCase(),
      targetCurrency: target.toUpperCase()
    });

    if (!deletedFavorite) {
      return res.status(404).json({ 
        success: false,
        message: 'Favorite not found' 
      });
    }

    res.json({
      success: true,
      message: 'Favorite removed successfully'
    });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to remove favorite' 
    });
  }
};

// @desc    Get conversion history
// @route   GET /api/exchange/history
// @access  Private
exports.getHistory = async (req, res) => {
  console.log('getHistory endpoint called');
  console.log('User:', req.user);
  try {
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: []
      });
    }

    const history = await ConversionHistory.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error' 
    });
  }
};