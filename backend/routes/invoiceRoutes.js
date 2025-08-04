// backend/routes/invoiceRoutes.js
const express = require('express');
const Invoice = require('../models/Invoice'); // Also CommonJS

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    console.log('[INVOICE BODY]', req.body); // ✅ Debug log

    const count = await Invoice.countDocuments();
    const invoiceNumber = `INV-${String(count + 1).padStart(4, '0')}`;

    const newInvoice = new Invoice({ ...req.body, invoiceNumber });
    const saved = await newInvoice.save();

    res.status(201).json(saved);
  } catch (err) {
    console.error('[SAVE ERROR]', err); // ✅ Error log
    res.status(500).json({ message: 'Invoice save error', error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    res.json(invoice);
  } catch (err) {
    res.status(404).json({ message: 'Invoice not found' });
  }
});


module.exports = router;
