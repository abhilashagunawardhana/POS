const Return = require('../models/Return');
const Invoice = require('../models/Invoice');
const Product = require('../models/Product');

// @desc    Search original sale by invoice number or customer details
// @route   GET /api/returns/search-sale
// @access  Private
exports.searchSale = async (req, res) => {
  try {
    const { invoiceNumber, customerName, customerPhone } = req.query;

    if (!invoiceNumber && !customerName && !customerPhone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide invoice number, customer name, or phone number'
      });
    }

    let query = {};
    if (invoiceNumber) {
      query.invoiceNumber = invoiceNumber;
    }
    if (customerName) {
      query.customerName = { $regex: customerName, $options: 'i' };
    }
    if (customerPhone) {
      query.customerPhone = { $regex: customerPhone, $options: 'i' };
    }

    const invoices = await Invoice.find(query)
      .populate('items.product')
      .sort({ createdAt: -1 })
      .limit(10);

    if (invoices.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No sales found with the provided criteria'
      });
    }

    res.json({
      success: true,
      data: invoices
    });
  } catch (error) {
    console.error('Search sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search sales'
    });
  }
};

// @desc    Get original sale details by invoice ID
// @route   GET /api/returns/sale/:invoiceId
// @access  Private
exports.getSaleDetails = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const invoice = await Invoice.findById(invoiceId)
      .populate('items.product');

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found'
      });
    }

    // Check if this sale already has returns
    const existingReturns = await Return.find({ originalInvoice: invoiceId });
    const returnedItems = existingReturns.flatMap(ret => ret.items.map(item => item.originalItem.toString()));

    // Mark items that have already been returned
    const itemsWithReturnStatus = invoice.items.map(item => ({
      ...item.toObject(),
      isReturned: returnedItems.includes(item._id.toString()),
      returnQuantity: existingReturns
        .flatMap(ret => ret.items)
        .filter(retItem => retItem.originalItem.toString() === item._id.toString())
        .reduce((sum, retItem) => sum + retItem.quantity, 0)
    }));

    res.json({
      success: true,
      data: {
        ...invoice.toObject(),
        items: itemsWithReturnStatus
      }
    });
  } catch (error) {
    console.error('Get sale details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get sale details'
    });
  }
};

// @desc    Calculate refund amount with gold rate valuation
// @route   POST /api/returns/calculate-refund
// @access  Private
exports.calculateRefund = async (req, res) => {
  try {
    const { items, goldRateValuation } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No items provided for refund calculation'
      });
    }

    let totalRefundAmount = 0;
    const calculatedItems = [];

    for (const item of items) {
      let refundAmount = 0;
      let damageDeduction = 0;

      // Calculate damage deduction based on condition
      if (item.condition === 'Damaged') {
        damageDeduction = item.originalPrice * 0.15; // 15% deduction for damaged
      } else if (item.condition === 'Scratched') {
        damageDeduction = item.originalPrice * 0.05; // 5% deduction for scratched
      }

      if (goldRateValuation && goldRateValuation.enabled) {
        // Calculate based on current gold rate
        const goldValue = item.weight * goldRateValuation.currentGoldRate;
        refundAmount = Math.max(goldValue - damageDeduction, 0);
      } else {
        // Calculate based on original price
        refundAmount = item.originalPrice - damageDeduction;
      }

      calculatedItems.push({
        ...item,
        refundAmount: refundAmount,
        damageDeduction: damageDeduction
      });

      totalRefundAmount += refundAmount * item.quantity;
    }

    res.json({
      success: true,
      data: {
        items: calculatedItems,
        totalRefundAmount: totalRefundAmount
      }
    });
  } catch (error) {
    console.error('Calculate refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate refund'
    });
  }
};

// @desc    Process return
// @route   POST /api/returns/process
// @access  Private
exports.processReturn = async (req, res) => {
  try {
    console.log('Processing return with data:', JSON.stringify(req.body, null, 2));
    
    const {
      originalInvoice,
      customerName,
      customerPhone,
      returnType,
      items,
      totalRefundAmount,
      refundMethod,
      notes,
      goldRateValuation
    } = req.body;

    // Validate required fields
    if (!originalInvoice || !customerName || !customerPhone || !returnType || !items || !totalRefundAmount || !refundMethod) {
      console.log('Missing required fields:', { originalInvoice, customerName, customerPhone, returnType, items: items?.length, totalRefundAmount, refundMethod });
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    console.log('Creating return record...');
    
    // Create return record
    const returnRecord = new Return({
      originalInvoice,
      customerName,
      customerPhone,
      returnType,
      items,
      totalRefundAmount,
      refundMethod,
      processedBy: req.user._id,
      notes,
      status: 'Completed'
    });

    console.log('Saving return record...');
    await returnRecord.save();
    console.log('Return record saved successfully');

    // Update stock for returned items
    console.log('Updating stock for returned items...');
    for (const item of items) {
      if (item.condition === 'Good') {
        console.log(`Updating stock for product ${item.product}, adding ${item.quantity}`);
        // Add back to available stock
        await Product.findByIdAndUpdate(
          item.product,
          { $inc: { stock: item.quantity } }
        );
      }
      // Damaged items are not added back to stock
    }

    console.log('Stock update completed');

    res.json({
      success: true,
      message: 'Return processed successfully',
      data: returnRecord
    });
  } catch (error) {
    console.error('Process return error:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    res.status(500).json({
      success: false,
      message: 'Failed to process return',
      error: error.message
    });
  }
};

// @desc    Get return history
// @route   GET /api/returns/history
// @access  Private
exports.getReturnHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, customerPhone, status } = req.query;

    let query = {};
    if (customerPhone) {
      query.customerPhone = { $regex: customerPhone, $options: 'i' };
    }
    if (status) {
      query.status = status;
    }

    const returns = await Return.find(query)
      .populate('originalInvoice')
      .populate('processedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Return.countDocuments(query);

    res.json({
      success: true,
      data: {
        returns,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      }
    });
  } catch (error) {
    console.error('Get return history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get return history'
    });
  }
};

// @desc    Get return details by ID
// @route   GET /api/returns/:id
// @access  Private
exports.getReturnDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const returnRecord = await Return.findById(id)
      .populate('originalInvoice')
      .populate('processedBy', 'name');

    if (!returnRecord) {
      return res.status(404).json({
        success: false,
        message: 'Return not found'
      });
    }

    res.json({
      success: true,
      data: returnRecord
    });
  } catch (error) {
    console.error('Get return details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get return details'
    });
  }
}; 