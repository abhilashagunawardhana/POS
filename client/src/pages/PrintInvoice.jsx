// client/src/pages/PrintInvoice.jsx
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const PrintInvoice = () => {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const res = await axios.get(`/api/invoices/${id}`);
        setInvoice(res.data);
      } catch (err) {
        console.error('Failed to load invoice:', err);
      }
    };

    fetchInvoice();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (!invoice) return <p className="p-4">Loading invoice...</p>;

  return (
    <div className="p-8 bg-white text-black print:p-2">
      {/* Company Header */}
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold">Your Jewellery Store</h1>
        <p>123 Gold Street, Colombo, Sri Lanka</p>
        <p>Tel: +94 77 123 4567</p>
      </div>

      {/* Invoice Info */}
      <div className="flex justify-between mb-4">
        <div>
          <p><strong>Invoice No:</strong> {invoice.invoiceNumber}</p>
          <p><strong>Date:</strong> {new Date(invoice.createdAt).toLocaleDateString()}</p>
        </div>
        <div>
          <p><strong>Customer:</strong> {invoice.customerName || 'N/A'}</p>
          <p><strong>Phone:</strong> {invoice.customerPhone || 'N/A'}</p>
        </div>
      </div>

      {/* Item Table */}
      <table className="w-full text-sm border border-collapse mb-4">
        <thead>
          <tr className="bg-gray-200">
            <th className="border p-2">#</th>
            <th className="border p-2 text-left">Product</th>
            <th className="border p-2">Karat</th>
            <th className="border p-2">Weight (g)</th>
            <th className="border p-2">Qty</th>
            <th className="border p-2">Rate/g</th>
            <th className="border p-2">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, index) => (
            <tr key={index}>
              <td className="border p-2 text-center">{index + 1}</td>
              <td className="border p-2">{item.name}</td>
              <td className="border p-2 text-center">{item.karat}</td>
              <td className="border p-2 text-center">{item.weight}</td>
              <td className="border p-2 text-center">{item.quantity}</td>
              <td className="border p-2 text-center">Rs. {item.pricePerGram}</td>
              <td className="border p-2 text-right">
                Rs. {(item.pricePerGram * item.weight * item.quantity).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="text-right space-y-1 text-sm">
        <p><strong>Sub Total:</strong> Rs. {invoice.subTotal}</p>
        <p className="text-lg font-bold">Total: Rs. {invoice.total}</p>
      </div>

      {/* Print Button */}
      <div className="mt-6 text-center print:hidden">
        <button
          onClick={handlePrint}
          className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
        >
          Print Invoice
        </button>
      </div>
    </div>
  );
};

export default PrintInvoice;
