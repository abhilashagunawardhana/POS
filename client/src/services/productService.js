// client/src/services/productService.js
import axios from 'axios';

export const getAllProducts = async () => {
  const res = await axios.get('/api/products');
  return res.data;
};
