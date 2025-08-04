const cron = require('node-cron');
const { fetchAndStoreDailyRates } = require('./rateFetcher');

// @desc    Initialize cron jobs
const initCronJobs = () => {
  console.log('🕐 Initializing cron jobs...');

  // Schedule daily rate fetching at 12:00 AM (midnight)
  cron.schedule('0 0 * * *', async () => {
    console.log('⏰ Daily rate fetch cron job triggered at:', new Date().toISOString());
    try {
      await fetchAndStoreDailyRates();
      console.log('✅ Daily rate fetch completed successfully');
    } catch (error) {
      console.error('❌ Daily rate fetch failed:', error);
    }
  }, {
    scheduled: true,
    timezone: "Asia/Colombo" // Sri Lanka timezone
  });

  console.log('✅ Cron jobs initialized successfully');
  console.log('📅 Daily rate fetch scheduled for 12:00 AM (Asia/Colombo timezone)');
};

// @desc    Get cron job status
const getCronStatus = () => {
  return {
    dailyRateFetch: {
      schedule: '0 0 * * *',
      description: 'Fetch daily rates at 12:00 AM',
      timezone: 'Asia/Colombo',
      nextRun: getNextRunTime('0 0 * * *')
    }
  };
};

// @desc    Get next run time for a cron expression
const getNextRunTime = (cronExpression) => {
  try {
    const parser = require('cron-parser');
    const interval = parser.parseExpression(cronExpression, {
      tz: 'Asia/Colombo'
    });
    return interval.next().toDate();
  } catch (error) {
    console.error('Error parsing cron expression:', error);
    return null;
  }
};

module.exports = {
  initCronJobs,
  getCronStatus
}; 