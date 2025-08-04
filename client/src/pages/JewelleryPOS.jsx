import React, { useEffect,useState } from 'react';
import {Trash2 } from 'lucide-react';
import { submitInvoice } from '../services/invoiceService';
import { useNavigate } from 'react-router-dom';
import { getAllProducts } from '../services/productService';
import Navbar from '../components/Navbar';

const JewelleryPOS = () => {
  const [products, setProducts] = useState([]);

  
  
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  
  
  const handleAddToInvoice = (product) => {
      const existing = invoiceItems.find((item) => item.id === product.id);
      if (existing) {
          setInvoiceItems((prev) =>
            prev.map((item) =>
                item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
        )
    );
} else {
    setInvoiceItems((prev) => [
        ...prev,
        {
          ...product,
          quantity: 1,
        },
      ]);
    }
  };
  
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getAllProducts();
        setProducts(data);
      } catch (err) {
        console.error('Failed to load products:', err);
      }
    };
  
    fetchProducts();
  }, []);
  
  const calculateSubtotal = (item) =>
    (item.weight * item.pricePerGram * item.quantity).toFixed(2);

  const calculateTotal = () => {
    return invoiceItems
      .reduce(
        (sum, item) => sum + item.weight * item.pricePerGram * item.quantity,
        0
      )
      .toFixed(2);
  };

  const navigate = useNavigate();

const handleSubmit = async () => {
  if (!invoiceItems.length) return alert('No items in invoice');

  const invoiceData = {
    customerName: customerName,
    customerPhone: customerPhone,
    items: invoiceItems,
    subTotal: calculateTotal(),
    total: calculateTotal(), // you can add discount/tax later
  };

  try {
    const saved = await submitInvoice(invoiceData);
    // Redirect to print page with invoice ID
    navigate(`/print/${saved._id}`);
  } catch (err) {
    alert('Failed to save invoice');
    console.error(err);
  }
};


  return (
    <div className="flex flex-col h-screen bg-gray-100">
      {/* Navbar */}
      <Navbar />
      
      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel – Billing Section */}
        <div className="w-1/3 bg-white shadow-lg p-4 flex flex-col">
          <h2 className="text-xl font-semibold mb-4">Invoice</h2>
          <div className="space-y-2 mb-4">
            <input
  type="text"
  placeholder="Customer Name"
  value={customerName}
  onChange={(e) => setCustomerName(e.target.value)}
  className="w-full border rounded px-3 py-2"
/>
<input
  type="text"
  placeholder="Phone Number"
  value={customerPhone}
  onChange={(e) => setCustomerPhone(e.target.value)}
  className="w-full border rounded px-3 py-2"
/>

          </div>

          {/* Invoice Table */}
          <div className="flex-1 border rounded p-2 mb-4 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left">Product</th>
                  <th>Qty</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
  {invoiceItems.length === 0 ? (
    <tr className="text-gray-400 text-center">
      <td colSpan={4}>No Items Added</td>
    </tr>
  ) : (
    invoiceItems.map((item) => (
      <tr key={item.id} className="border-b hover:bg-gray-50">
        <td>{item.name}</td>

        {/* Quantity with +/- */}
        <td className="text-center">
          <div className="flex justify-center items-center gap-1">
            <button
              onClick={() =>
                setInvoiceItems((prev) =>
                  prev.map((i) =>
                    i.id === item.id
                      ? { ...i, quantity: i.quantity > 1 ? i.quantity - 1 : 1 }
                      : i
                  )
                )
              }
              className="px-2 py-0.5 text-xs font-bold bg-gray-200 rounded hover:bg-gray-300"
            >
              −
            </button>
            <span className="mx-1">{item.quantity}</span>
            <button
              onClick={() =>
                setInvoiceItems((prev) =>
                  prev.map((i) =>
                    i.id === item.id
                      ? { ...i, quantity: i.quantity + 1 }
                      : i
                  )
                )
              }
              className="px-2 py-0.5 text-xs font-bold bg-gray-200 rounded hover:bg-gray-300"
            >
              +
            </button>
          </div>
        </td>

        <td className="text-right">Rs. {calculateSubtotal(item)}</td>
        <td className="text-center">
          <button
            onClick={() =>
              setInvoiceItems((prev) =>
                prev.filter((i) => i.id !== item.id)
              )
            }
            className="text-red-500 hover:text-red-700"
          >
            <Trash2 size={16} />
          </button>
        </td>
      </tr>
    ))
  )}
</tbody>
            </table>
          </div>

          {/* Total and Submit */}
          <div className="border-t pt-4">
            <div className="text-right mb-4">
              <div className="text-lg font-semibold">
                Total: Rs. {calculateTotal()}
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={!invoiceItems.length}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              Generate Invoice
            </button>
          </div>
        </div>

        {/* Right Panel – Products */}
        <div className="flex-1 p-4 overflow-y-auto">
          <h2 className="text-xl font-semibold mb-4">Products</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white p-4 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => handleAddToInvoice(product)}
              >
                <h3 className="font-semibold mb-2">{product.name}</h3>
                <p className="text-gray-600 text-sm mb-2">
                  {product.karat} • {product.weight}g
                </p>
                <p className="text-lg font-bold text-blue-600">
                  Rs. {product.pricePerGram}/g
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JewelleryPOS;
