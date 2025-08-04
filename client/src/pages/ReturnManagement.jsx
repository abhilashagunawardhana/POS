import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';

const ReturnManagement = () => {
  const { user, token } = useAuth();
  const [searchCriteria, setSearchCriteria] = useState({
    invoiceNumber: '',
    customerName: '',
    customerPhone: ''
  });
  const [searchResults, setSearchResults] = useState([]);
  const [selectedSale, setSelectedSale] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [returnType, setReturnType] = useState('Partial');
  const [goldRateValuation, setGoldRateValuation] = useState({
    enabled: false,
    currentGoldRate: 0
  });
  const [refundCalculation, setRefundCalculation] = useState(null);
  const [loading, setLoading] = useState({
    search: false,
    calculate: false,
    process: false
  });

  // API request function
  const makeRequest = async (endpoint, method = 'GET', body = null) => {
    try {
      const response = await fetch(`http://localhost:5001/api/returns${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: body ? JSON.stringify(body) : null,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Request failed with status ${response.status}`);
      }
      return data;
    } catch (error) {
      console.error('API request failed:', error);
      toast.error(error.message || 'Request failed');
      throw error;
    }
  };

  // Search for original sale
  const handleSearch = async () => {
    if (!searchCriteria.invoiceNumber && !searchCriteria.customerName && !searchCriteria.customerPhone) {
      toast.error('Please provide at least one search criteria');
      return;
    }

    setLoading(prev => ({ ...prev, search: true }));
    try {
      const queryParams = new URLSearchParams();
      if (searchCriteria.invoiceNumber) queryParams.append('invoiceNumber', searchCriteria.invoiceNumber);
      if (searchCriteria.customerName) queryParams.append('customerName', searchCriteria.customerName);
      if (searchCriteria.customerPhone) queryParams.append('customerPhone', searchCriteria.customerPhone);

      const data = await makeRequest(`/search-sale?${queryParams}`);
      setSearchResults(data.data);
      if (data.data.length === 0) {
        toast.info('No sales found with the provided criteria');
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(prev => ({ ...prev, search: false }));
    }
  };

  // Load sale details
  const handleSelectSale = async (invoiceId) => {
    try {
      const data = await makeRequest(`/sale/${invoiceId}`);
      setSelectedSale(data.data);
      setSelectedItems([]);
      setRefundCalculation(null);
    } catch (error) {
      console.error('Failed to load sale details:', error);
    }
  };

  // Handle item selection
  const handleItemSelection = (item, isSelected) => {
    if (isSelected) {
      setSelectedItems(prev => [...prev, {
        ...item,
        condition: 'Good',
        reason: 'Customer Changed Mind',
        quantity: 1
      }]);
    } else {
      setSelectedItems(prev => prev.filter(selected => selected._id !== item._id));
    }
  };

  // Handle full return
  const handleFullReturn = () => {
    if (!selectedSale) return;
    
    const allItems = selectedSale.items.map(item => ({
      ...item,
      condition: 'Good',
      reason: 'Customer Changed Mind',
      quantity: item.quantity
    }));
    
    setSelectedItems(allItems);
  };

  // Calculate refund
  const handleCalculateRefund = async () => {
    if (selectedItems.length === 0) {
      toast.error('Please select items to return');
      return;
    }

    setLoading(prev => ({ ...prev, calculate: true }));
    try {
      const data = await makeRequest('/calculate-refund', 'POST', {
        items: selectedItems,
        goldRateValuation
      });
      setRefundCalculation(data.data);
      toast.success('Refund calculated successfully');
    } catch (error) {
      console.error('Failed to calculate refund:', error);
    } finally {
      setLoading(prev => ({ ...prev, calculate: false }));
    }
  };

  // Process return
  const handleProcessReturn = async () => {
    if (!refundCalculation) {
      toast.error('Please calculate refund first');
      return;
    }

    setLoading(prev => ({ ...prev, process: true }));
    try {
      const returnData = {
        originalInvoice: selectedSale._id,
        customerName: selectedSale.customerName,
        customerPhone: selectedSale.customerPhone,
        returnType,
        items: refundCalculation.items,
        totalRefundAmount: refundCalculation.totalRefundAmount,
        refundMethod: 'Cash',
        notes: '',
        goldRateValuation
      };

      const data = await makeRequest('/process', 'POST', returnData);
      toast.success('Return processed successfully');
      
      // Reset form
      setSelectedSale(null);
      setSelectedItems([]);
      setRefundCalculation(null);
      setSearchResults([]);
      setSearchCriteria({ invoiceNumber: '', customerName: '', customerPhone: '' });
    } catch (error) {
      console.error('Failed to process return:', error);
    } finally {
      setLoading(prev => ({ ...prev, process: false }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Navbar />
      <div className="max-w-7xl mx-auto p-6 mt-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Return Management</h1>
          <p className="text-gray-600">Process jewellery returns and manage refunds</p>
        </div>

        {/* Search Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Search Original Sale</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Invoice Number</label>
              <input
                type="text"
                value={searchCriteria.invoiceNumber}
                onChange={(e) => setSearchCriteria(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                placeholder="Enter invoice number"
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Customer Name</label>
              <input
                type="text"
                value={searchCriteria.customerName}
                onChange={(e) => setSearchCriteria(prev => ({ ...prev, customerName: e.target.value }))}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                placeholder="Enter customer name"
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Customer Phone</label>
              <input
                type="text"
                value={searchCriteria.customerPhone}
                onChange={(e) => setSearchCriteria(prev => ({ ...prev, customerPhone: e.target.value }))}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                placeholder="Enter phone number"
              />
            </div>
          </div>

          <button
            onClick={handleSearch}
            disabled={loading.search}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 disabled:opacity-50"
          >
            {loading.search ? 'Searching...' : 'Search Sales'}
          </button>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Search Results</h3>
              <div className="space-y-3">
                {searchResults.map((sale) => (
                  <div
                    key={sale._id}
                    className="p-4 border-2 border-gray-200 rounded-xl hover:border-blue-500 cursor-pointer transition-all duration-200"
                    onClick={() => handleSelectSale(sale._id)}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-semibold">Invoice: {sale.invoiceNumber}</p>
                        <p className="text-gray-600">Customer: {sale.customerName}</p>
                        <p className="text-gray-600">Phone: {sale.customerPhone}</p>
                        <p className="text-gray-600">Date: {new Date(sale.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-green-600">Total: ${sale.totalAmount}</p>
                        <p className="text-sm text-gray-500">{sale.items.length} items</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Selected Sale Details */}
        {selectedSale && (
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Sale Details</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <p className="text-sm text-gray-600">Invoice Number</p>
                <p className="font-semibold">{selectedSale.invoiceNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Customer</p>
                <p className="font-semibold">{selectedSale.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-semibold">{selectedSale.customerPhone}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Sale Date</p>
                <p className="font-semibold">{new Date(selectedSale.createdAt).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Return Type Selection */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Return Type</label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="Partial"
                    checked={returnType === 'Partial'}
                    onChange={(e) => setReturnType(e.target.value)}
                    className="mr-2"
                  />
                  Partial Return
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="Full"
                    checked={returnType === 'Full'}
                    onChange={(e) => setReturnType(e.target.value)}
                    className="mr-2"
                  />
                  Full Return
                </label>
              </div>
            </div>

            {/* Gold Rate Valuation */}
            <div className="mb-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={goldRateValuation.enabled}
                  onChange={(e) => setGoldRateValuation(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="mr-2"
                />
                Enable Gold Rate Valuation
              </label>
              {goldRateValuation.enabled && (
                <div className="mt-3">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Current Gold Rate (per gram)</label>
                  <input
                    type="number"
                    value={goldRateValuation.currentGoldRate}
                    onChange={(e) => setGoldRateValuation(prev => ({ ...prev, currentGoldRate: parseFloat(e.target.value) || 0 }))}
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    placeholder="Enter current gold rate"
                  />
                </div>
              )}
            </div>

            {/* Items Selection */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Select Items to Return</h3>
                {returnType === 'Full' && (
                  <button
                    onClick={handleFullReturn}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-200"
                  >
                    Select All Items
                  </button>
                )}
              </div>
              
              <div className="space-y-3">
                {selectedSale.items.map((item) => (
                  <div
                    key={item._id}
                    className={`p-4 border-2 rounded-xl transition-all duration-200 ${
                      selectedItems.some(selected => selected._id === item._id)
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-4">
                          <input
                            type="checkbox"
                            checked={selectedItems.some(selected => selected._id === item._id)}
                            onChange={(e) => handleItemSelection(item, e.target.checked)}
                            className="mr-3"
                          />
                          <div>
                            <p className="font-semibold">{item.product.name}</p>
                            <p className="text-sm text-gray-600">
                              {item.product.jewelleryType} - {item.product.purity} - {item.weight}g
                            </p>
                            <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                            <p className="text-sm text-gray-600">Price: ${item.price}</p>
                          </div>
                        </div>
                      </div>
                      
                      {selectedItems.some(selected => selected._id === item._id) && (
                        <div className="ml-4 space-y-2">
                          <select
                            value={selectedItems.find(selected => selected._id === item._id)?.condition || 'Good'}
                            onChange={(e) => {
                              setSelectedItems(prev => prev.map(selected => 
                                selected._id === item._id 
                                  ? { ...selected, condition: e.target.value }
                                  : selected
                              ));
                            }}
                            className="p-2 border border-gray-300 rounded-lg text-sm"
                          >
                            <option value="Good">Good</option>
                            <option value="Scratched">Scratched</option>
                            <option value="Damaged">Damaged</option>
                          </select>
                          
                          <select
                            value={selectedItems.find(selected => selected._id === item._id)?.reason || 'Customer Changed Mind'}
                            onChange={(e) => {
                              setSelectedItems(prev => prev.map(selected => 
                                selected._id === item._id 
                                  ? { ...selected, reason: e.target.value }
                                  : selected
                              ));
                            }}
                            className="p-2 border border-gray-300 rounded-lg text-sm"
                          >
                            <option value="Customer Changed Mind">Customer Changed Mind</option>
                            <option value="Damaged">Damaged</option>
                            <option value="Size Issue">Size Issue</option>
                            <option value="Defective">Defective</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculate and Process Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handleCalculateRefund}
                disabled={selectedItems.length === 0 || loading.calculate}
                className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 disabled:opacity-50"
              >
                {loading.calculate ? 'Calculating...' : 'Calculate Refund'}
              </button>
              
              {refundCalculation && (
                <button
                  onClick={handleProcessReturn}
                  disabled={loading.process}
                  className="px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200 disabled:opacity-50"
                >
                  {loading.process ? 'Processing...' : 'Process Return'}
                </button>
              )}
            </div>

            {/* Refund Calculation Results */}
            {refundCalculation && (
              <div className="mt-6 p-6 bg-green-50 rounded-xl border border-green-200">
                <h3 className="text-lg font-semibold text-green-800 mb-4">Refund Calculation</h3>
                <div className="space-y-2">
                  {refundCalculation.items.map((item, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span>{item.product.name}</span>
                      <span className="font-semibold">${item.refundAmount.toFixed(2)}</span>
                    </div>
                  ))}
                  <hr className="my-2" />
                  <div className="flex justify-between items-center font-bold text-lg">
                    <span>Total Refund Amount:</span>
                    <span className="text-green-600">${refundCalculation.totalRefundAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReturnManagement; 