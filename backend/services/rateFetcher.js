const DailyRates = require('../models/DailyRates');

// CurrencyAPI configuration
const CURRENCY_API_KEY = 'cur_live_rCnSBIVTZa9RP7lkqx8ERdiit5j8AJoRszt23Ukn';
const CURRENCY_API_BASE_URL = 'https://api.currencyapi.com/v3';

// @desc    Fetch and store daily rates from CurrencyAPI
// @access  Private (called by cron job)
const fetchAndStoreDailyRates = async () => {
  try {
    console.log('🔄 Starting daily rate fetch...');
    
    // Check if we already have today's rates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existingRates = await DailyRates.findOne({ date: today });
    if (existingRates) {
      console.log('✅ Today\'s rates already exist in database');
      return existingRates;
    }

    // Fetch fresh rates from CurrencyAPI
    console.log('📡 Fetching rates from CurrencyAPI...');
    const response = await fetch(`${CURRENCY_API_BASE_URL}/latest?apikey=${CURRENCY_API_KEY}`);
    
    if (!response.ok) {
      throw new Error(`CurrencyAPI error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // Transform rates for storage
    const ratesMap = new Map();
    Object.keys(data.data).forEach(code => {
      ratesMap.set(code, {
        code: code,
        value: data.data[code].value
      });
    });

    // Store in database
    const dailyRates = new DailyRates({
      date: today,
      rates: ratesMap,
      source: 'CurrencyAPI',
      lastUpdated: new Date()
    });

    await dailyRates.save();
    console.log('✅ Daily rates stored successfully');
    console.log(`📊 Stored ${ratesMap.size} currency rates for ${today.toDateString()}`);
    
    return dailyRates;
  } catch (error) {
    console.error('❌ Error fetching daily rates:', error);
    throw error;
  }
};

// @desc    Get latest rates from database
// @access  Private
const getLatestRatesFromDB = async () => {
  try {
    const latestRates = await DailyRates.findOne().sort({ date: -1 });
    
    if (!latestRates) {
      console.log('⚠️ No rates found in database, fetching fresh rates...');
      return await fetchAndStoreDailyRates();
    }

    // Check if rates are from today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const ratesDate = new Date(latestRates.date);
    ratesDate.setHours(0, 0, 0, 0);

    if (ratesDate.getTime() !== today.getTime()) {
      console.log('⚠️ Rates are not from today, fetching fresh rates...');
      return await fetchAndStoreDailyRates();
    }

    console.log('✅ Using rates from database');
    return latestRates;
  } catch (error) {
    console.error('❌ Error getting rates from database:', error);
    throw error;
  }
};

// @desc    Manual trigger for rate fetching (for testing)
const manualFetchRates = async () => {
  try {
    console.log('🔄 Manual rate fetch triggered...');
    return await fetchAndStoreDailyRates();
  } catch (error) {
    console.error('❌ Manual rate fetch failed:', error);
    throw error;
  }
};

module.exports = {
  fetchAndStoreDailyRates,
  getLatestRatesFromDB,
  manualFetchRates
}; 