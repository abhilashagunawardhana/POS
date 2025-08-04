const express = require('express');
const Product = require('../models/Product');
const router = express.Router();

// Add product
router.post('/', async (req, res) => {
  try {
    const newProduct = new Product(req.body);
    const saved = await newProduct.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ message: 'Error saving product', error: err });
  }
});

// Get all products
router.get('/', async (req, res) => {
  try {
    const all = await Product.find().sort({ createdAt: -1 });
    res.json(all);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching products' });
  }
});

module.exports = router;
