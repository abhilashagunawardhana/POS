const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  itemCode: {
    type: String,
    required: true,
    unique: true
  },
  jewelleryType: { 
    type: String, 
    required: true 
  }, // e.g. ring, necklace, bracelet
  purity: { 
    type: String, 
    required: true 
  }, // e.g. 22K, 24K
  weight: { 
    type: Number, 
    required: true 
  },
  pricePerGram: { 
    type: Number, 
    required: true 
  },
  stock: {
    type: Number,
    default: 0
  },
  image: { 
    type: String 
  }, // image URL or base64
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Product', productSchema);
