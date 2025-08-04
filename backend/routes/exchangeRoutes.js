const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  getRates,
  getAllCurrencies,
  convertCurrency,
  getFavorites,
  addFavorite,
  removeFavorite,
  getHistory,
  manualFetchRates,
  getCronStatus
} = require('../controllers/exchangeController');

// Public routes (no authentication required)
router.get('/rates', getRates);
router.get('/currencies', getAllCurrencies);

// Protected routes (authentication required)
router.get('/favorites', protect, getFavorites);
router.post('/favorites', protect, addFavorite);
router.delete('/favorites', protect, removeFavorite);
router.get('/history', protect, getHistory);
router.post('/convert', protect, convertCurrency);

// Admin-only routes (authentication + admin role required)
router.post('/fetch-rates', protect, adminOnly, manualFetchRates);
router.get('/cron-status', protect, adminOnly, getCronStatus);

module.exports = router;