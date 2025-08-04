import axios from 'axios';

export const submitInvoice = async (invoiceData) => {
  const response = await axios.post('/api/invoices', invoiceData);
  return response.data;
};
