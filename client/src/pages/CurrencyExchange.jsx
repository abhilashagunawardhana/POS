"use client"

import { useState, useEffect, useMemo } from "react"
import { useAuth } from "../context/AuthContext"
import { toast } from "react-toastify"
import Flag from "react-flagkit"
import Navbar from "../components/Navbar"
import Select2Dropdown from "../components/Select2Dropdown"

// Country code mapping for flag icons
const countryCodeMap = {
  USD: "US",
  EUR: "EU",
  LKR: "LK",
  GBP: "GB",
  JPY: "JP",
}

const getCountryCode = (currency) => countryCodeMap[currency] || currency

const CurrencyExchange = () => {
  const { user, token } = useAuth()
  const [rates, setRates] = useState(null)
  const [currencies, setCurrencies] = useState([])
  const [favorites, setFavorites] = useState([])
  const [history, setHistory] = useState([])
  const [formData, setFormData] = useState({
    base: "USD",
    target: "LKR",
    amount: 1,
    type: "sell",
  })
  const [conversionResult, setConversionResult] = useState(null)
  const [loading, setLoading] = useState({
    rates: false,
    conversion: false,
    favorites: false,
    history: false,
    currencies: false
  })
  
  // Calculate live preview
  const liveCalculation = useMemo(() => {
    if (!formData.amount || formData.amount <= 0) return null;
    if (formData.base === formData.target) {
      return {
        input: `${formData.amount} ${formData.base}`,
        output: `${formData.amount} ${formData.base}`,
        rate: 1,
        same: true
      };
    }
    if (!rates || !rates.data) return null;
    const rateToUse = formData.type === 'buy' ? rates.data.sellRate : rates.data.buyRate;
    
    if (formData.type === 'buy') {
      // Buy: User enters amount in base currency (USD) to buy, gets target currency (LKR) to pay
      // Rate: 299.94961 LKR per USD
      // If user enters 1 USD, they pay 1 * 299.94961 = 299.94961 LKR
      const result = formData.amount * rateToUse;
      return { 
        input: `${formData.amount} ${formData.base}`, 
        output: `${result.toFixed(2)} ${formData.target}`, 
        rate: rateToUse 
      };
    } else {
      // Sell: User enters amount in base currency (USD) to get target currency (LKR)
      // Rate: 299.94961 LKR per USD
      // If user enters 1 USD, they get 1 * 299.94961 = 299.94961 LKR
      const result = formData.amount * rateToUse;
      return { 
        input: `${formData.amount} ${formData.base}`, 
        output: `${result.toFixed(2)} ${formData.target}`, 
        rate: rateToUse 
      };
    }
  }, [formData.amount, formData.type, formData.base, formData.target, rates]);

  // Enhanced API request function
  const makeRequest = async (endpoint, method = "GET", body = null) => {
    try {
      const response = await fetch(`http://localhost:5001/api/exchange${endpoint}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: body ? JSON.stringify(body) : null,
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || `Request failed with status ${response.status}`)
      }
      return data
    } catch (error) {
      console.error("API request failed:", error)
      toast.error(error.message || "Request failed")
      throw error
    }
  }

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      if (!user) {
        console.log("User not logged in, skipping favorites and history")
        setFavorites([])
        setHistory([])
        return
      }
      try {
        const [favoritesData, historyData] = await Promise.all([makeRequest("/favorites"), makeRequest("/history")])
        setFavorites(favoritesData.data || favoritesData || [])
        setHistory(historyData.data || historyData || [])
      } catch (error) {
        console.error("Failed to load exchange data:", error)
        setFavorites([])
        setHistory([])
      }
    }
    fetchData()
  }, [user])

  // Fetch available currencies
  useEffect(() => {
    const fetchCurrencies = async () => {
      setLoading(prev => ({ ...prev, currencies: true }))
      try {
        const response = await fetch('http://localhost:5001/api/exchange/currencies')
        const data = await response.json()
        if (data.success) {
          const currencyCodes = data.data.map(currency => currency.code)
          setCurrencies(currencyCodes)
          // Set default currencies if they exist
          if (!formData.base || !currencyCodes.includes(formData.base)) {
            setFormData(prev => ({ ...prev, base: currencyCodes.includes('USD') ? 'USD' : currencyCodes[0] }))
          }
          if (!formData.target || !currencyCodes.includes(formData.target)) {
            setFormData(prev => ({ ...prev, target: currencyCodes.includes('LKR') ? 'LKR' : currencyCodes[1] || currencyCodes[0] }))
          }
        }
      } catch (error) {
        console.error('Failed to fetch currencies:', error)
        // Fallback to common currencies
        setCurrencies(['USD', 'EUR', 'LKR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR'])
      } finally {
        setLoading(prev => ({ ...prev, currencies: false }))
      }
    }

    fetchCurrencies()
  }, [])

  // Fetch rates with debouncing
  useEffect(() => {
    const fetchRates = async () => {
      setLoading((prev) => ({ ...prev, rates: true }))
      try {
        const data = await makeRequest(`/rates?base=${formData.base}&target=${formData.target}`)
        console.log("Rates data received:", data)
        setRates(data)
      } catch (error) {
        console.error("Failed to fetch rates:", error)
        toast.error("Failed to fetch exchange rates")
      } finally {
        setLoading((prev) => ({ ...prev, rates: false }))
      }
    }
    const timer = setTimeout(() => fetchRates(), 500)
    return () => clearTimeout(timer)
  }, [formData.base, formData.target])

  const validateForm = () => {
    if (formData.amount <= 0) {
      toast.error("Amount must be greater than 0")
      return false
    }
    if (formData.base === formData.target) {
      toast.error("Cannot convert between same currencies")
      return false
    }
    return true
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleConvert = async () => {
    if (!validateForm()) return
    if (!rates) {
      toast.error("Please wait for rates to load")
      return
    }
    setLoading((prev) => ({ ...prev, conversion: true }))
    try {
      const result = await makeRequest("/convert", "POST", {
        base: formData.base,
        target: formData.target,
        amount: Number.parseFloat(formData.amount),
        type: formData.type,
      })
      setConversionResult(result)
      const historyData = await makeRequest("/history")
      setHistory(historyData.data || historyData || [])
      toast.success("Conversion successful!")
    } catch (error) {
      toast.error(error.message || "Conversion failed")
    } finally {
      setLoading((prev) => ({ ...prev, conversion: false }))
    }
  }

  const handleSwapCurrencies = () => {
    setFormData((prev) => ({
      ...prev,
      base: prev.target,
      target: prev.base,
    }))
  }

  const handleAddFavorite = async () => {
    setLoading((prev) => ({ ...prev, favorites: true }))
    try {
      await makeRequest("/favorites", "POST", {
        base: formData.base,
        target: formData.target,
      })
      const favoritesData = await makeRequest("/favorites")
      setFavorites(favoritesData.data || favoritesData || [])
      toast.success("Added to favorites")
    } catch (error) {
      toast.error(error.message || "Failed to add favorite")
    } finally {
      setLoading((prev) => ({ ...prev, favorites: false }))
    }
  }

  const handleRemoveFavorite = async (base, target) => {
    setLoading((prev) => ({ ...prev, favorites: true }))
    try {
      await makeRequest("/favorites", "DELETE", { base, target })
      const favoritesData = await makeRequest("/favorites")
      setFavorites(favoritesData.data || favoritesData || [])
      toast.success("Removed from favorites")
    } catch (error) {
      toast.error(error.message || "Failed to remove favorite")
    } finally {
      setLoading((prev) => ({ ...prev, favorites: false }))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Navbar />
      <div className="max-w-6xl mx-auto p-6 mt-6">
        {/* Login Prompt */}
        {!user && (
          <div className="mb-8 p-6 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl shadow-sm">
            <div className="flex items-center gap-3">
              <div className="text-2xl">⚠️</div>
              <div>
                <h3 className="font-semibold text-amber-800 mb-1">Authentication Required</h3>
                <p className="text-amber-700">
                  Log in to save favorites and view conversion history. Exchange rates and conversions work without
                  login.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Converter */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">Currency Converter</h2>

              {/* Currency Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">From</label>
                  <div className="relative">
                    <Select2Dropdown
                      name="base"
                      value={formData.base}
                      onChange={handleInputChange}
                      options={currencies}
                      placeholder="Select base currency"
                      disabled={loading.rates}
                    />
                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none z-10">
                      <Flag country={getCountryCode(formData.base)} size={24} />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">To</label>
                  <div className="relative">
                    <Select2Dropdown
                      name="target"
                      value={formData.target}
                      onChange={handleInputChange}
                      options={currencies}
                      placeholder="Select target currency"
                      disabled={loading.rates}
                    />
                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none z-10">
                      <Flag country={getCountryCode(formData.target)} size={24} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Swap Button */}
              <div className="flex justify-center mb-6">
                <button
                  onClick={handleSwapCurrencies}
                  className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-full hover:from-blue-600 hover:to-purple-600 transform hover:scale-110 transition-all duration-200 shadow-lg"
                  disabled={loading.conversion || loading.rates}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                    />
                  </svg>
                </button>
              </div>

              {/* Amount Input - Modified Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Amount to Convert</label>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleInputChange}
                    className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 text-lg font-semibold"
                    min="0.01"
                    step="0.01"
                    disabled={loading.conversion}
                    placeholder="Enter amount"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Converted Amount</label>
                  <div className="w-full p-4 border-2 border-gray-200 rounded-xl bg-gray-50 text-lg font-semibold">
                    {liveCalculation ? (
                      <span className="text-gray-800">{liveCalculation.output.split(' ')[0]}</span>
                    ) : (
                      <span className="text-gray-400">0.00</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Buy/Sell Toggle */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <button
                  onClick={() => setFormData((prev) => ({ ...prev, type: "buy" }))}
                  className={`p-4 rounded-xl font-semibold transition-all duration-200 ${
                    formData.type === "buy"
                      ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg transform scale-105"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  disabled={loading.conversion}
                >
                  Sell {formData.base}
                </button>
                <button
                  onClick={() => setFormData((prev) => ({ ...prev, type: "sell" }))}
                  className={`p-4 rounded-xl font-semibold transition-all duration-200 ${
                    formData.type === "sell"
                      ? "bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg transform scale-105"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  disabled={loading.conversion}
                >
                  Buy {formData.base}
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={handleConvert}
                  className="flex-1 min-w-[200px] p-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 font-semibold transition-all duration-200 shadow-lg transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
                  disabled={loading.conversion || loading.rates}
                >
                  {loading.conversion ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Converting...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">Convert Now</span>
                  )}
                </button>

                {!favorites.some((f) => f.baseCurrency === formData.base && f.targetCurrency === formData.target) && (
                  <button
                    onClick={handleAddFavorite}
                    className="p-4 bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-xl hover:from-yellow-500 hover:to-orange-500 font-semibold transition-all duration-200 shadow-lg transform hover:scale-105 disabled:opacity-50"
                    disabled={loading.favorites}
                  >
                    {loading.favorites ? "⏳" : "⭐ Favorite"}
                  </button>
                )}
              </div>
            </div>

            {/* Conversion Result */}
            {conversionResult && conversionResult.data && (
              <div className="mt-8 p-8 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl shadow-xl border border-green-200">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl">🎉</span>
                  <h3 className="text-2xl font-bold text-green-800">Conversion Successful!</h3>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm">
                  {formData.type === "buy" ? (
                    <p className="text-2xl font-bold text-gray-800 mb-2">
                      {formData.amount} {formData.target} → {conversionResult.data.convertedAmount} {formData.base}
                    </p>
                  ) : (
                    <p className="text-2xl font-bold text-gray-800 mb-2">
                      {formData.amount} {formData.base} → {conversionResult.data.convertedAmount} {formData.target}
                    </p>
                  )}
                  <p className="text-gray-600 mb-1">
                    Rate used: {conversionResult.data.rateUsed} {formData.target} per {formData.base}
                  </p>
                  <p className="text-sm text-gray-500">Transaction ID: {conversionResult.data.transactionId}</p>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Rate Display */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">Current Rates</h3>
              {loading.rates ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                  <span className="ml-3 text-gray-600">Loading rates...</span>
                </div>
              ) : rates && rates.data ? (
                <div className="space-y-4">
                  {formData.base === formData.target ? (
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl">
                      <p className="text-sm text-gray-600 mb-1">No conversion needed</p>
                      <p className="text-lg font-bold text-gray-800">1 {formData.base} = 1 {formData.base}</p>
                    </div>
                  ) : (
                    <>
                      <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl">
                        <p className="text-sm text-gray-600 mb-1">
                          {formData.type === "buy" ? "Buy Rate" : "Sell Rate"}
                        </p>
                        {formData.type === "buy" ? (
                          <p className="text-lg font-bold text-gray-800">
                            {rates.data.sellRate} {formData.target} = 1 {formData.base}
                          </p>
                        ) : (
                          <p className="text-lg font-bold text-gray-800">
                            1 {formData.base} = {rates.data.buyRate} {formData.target}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 text-center">
                        Last updated: {new Date(rates.data.lastUpdated).toLocaleDateString()}
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-center p-4">No rates available</p>
              )}
            </div>

            {/* Favorites Section */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">Favorite Pairs</h3>
              {loading.favorites && favorites.length === 0 ? (
                <div className="flex items-center justify-center p-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-yellow-500"></div>
                  <span className="ml-2 text-gray-600">Loading...</span>
                </div>
              ) : favorites.length > 0 ? (
                <div className="space-y-3">
                  {favorites.map((pair, index) => (
                    <div
                      key={`${pair.baseCurrency}-${pair.targetCurrency}-${index}`}
                      className="flex items-center justify-between p-3 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl border border-yellow-200 hover:shadow-md transition-all duration-200 cursor-pointer"
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          base: pair.baseCurrency,
                          target: pair.targetCurrency
                        }));
                        toast.success(`Loaded ${pair.baseCurrency}/${pair.targetCurrency} into converter`);
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <Flag country={getCountryCode(pair.baseCurrency)} size={20} />
                        <span className="font-semibold">{pair.baseCurrency}</span>
                        <span className="text-gray-400">→</span>
                        <Flag country={getCountryCode(pair.targetCurrency)} size={20} />
                        <span className="font-semibold">{pair.targetCurrency}</span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveFavorite(pair.baseCurrency, pair.targetCurrency);
                        }}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded-full transition-all duration-200"
                        disabled={loading.favorites}
                        title="Remove from favorites"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-6">
                  <div className="text-4xl mb-2">⭐</div>
                  <p className="text-gray-500">No favorites yet</p>
                  <p className="text-sm text-gray-400 mt-1">Add currency pairs to see them here</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* History Section */}
        <div className="mt-8 bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">Recent Conversions</h2>
          {loading.history && history.length === 0 ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              <span className="ml-3 text-gray-600">Loading history...</span>
            </div>
          ) : history.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 rounded-l-xl">Date</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700">Amount</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700">From</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700">To</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700">Result</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 rounded-r-xl">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {history.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors duration-200">
                      <td className="py-4 px-6 text-sm text-gray-600">
                        {new Date(item.createdAt || item.timestamp).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-6 text-sm font-semibold text-gray-800">{item.amount}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <Flag country={getCountryCode(item.baseCurrency)} size={16} />
                          <span className="text-sm font-medium">{item.baseCurrency}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <Flag country={getCountryCode(item.targetCurrency)} size={16} />
                          <span className="text-sm font-medium">{item.targetCurrency}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm font-semibold text-green-600">{item.convertedAmount}</td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                            item.type === "buy" ? "bg-blue-100 text-blue-800" : "bg-green-100 text-green-800"
                          }`}
                        >
                          {item.type === "buy" ? "Buy" : "Sell"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center p-12">
              <p className="text-gray-500 text-lg">No conversion history yet</p>
              <p className="text-gray-400 mt-2">Your conversion history will appear here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default CurrencyExchange