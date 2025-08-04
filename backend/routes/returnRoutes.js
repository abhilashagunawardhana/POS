const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  searchSale,
  getSaleDetails,
  calculateRefund,
  processReturn,
  getReturnHistory,
  getReturnDetails
} = require('../controllers/returnController');

// Search and get sale details
router.get('/search-sale', protect, searchSale);
router.get('/sale/:invoiceId', protect, getSaleDetails);

// Calculate refund
router.post('/calculate-refund', protect, calculateRefund);

// Process return
router.post('/process', protect, processReturn);

// Get return history and details
router.get('/history', protect, getReturnHistory);
router.get('/:id', protect, getReturnDetails);

module.exports = router; 