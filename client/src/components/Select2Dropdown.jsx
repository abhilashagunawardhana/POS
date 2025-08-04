import React, { useEffect, useRef } from 'react';
import $ from 'jquery';
import 'select2';
import 'select2/dist/css/select2.css';

// Country code mapping for flag icons
const countryCodeMap = {
  // Major currencies
  USD: "US",    // United States Dollar
  EUR: "EU",    // Euro
  LKR: "LK",    // Sri Lankan Rupee
  GBP: "GB",    // British Pound
  JPY: "JP",    // Japanese Yen
  CAD: "CA",    // Canadian Dollar
  AUD: "AU",    // Australian Dollar
  CHF: "CH",    // Swiss Franc
  CNY: "CN",    // Chinese Yuan
  INR: "IN",    // Indian Rupee
  
  // Asian currencies
  SGD: "SG",    // Singapore Dollar
  HKD: "HK",    // Hong Kong Dollar
  KRW: "KR",    // South Korean Won
  THB: "TH",    // Thai Baht
  MYR: "MY",    // Malaysian Ringgit
  IDR: "ID",    // Indonesian Rupiah
  PHP: "PH",    // Philippine Peso
  VND: "VN",    // Vietnamese Dong
  BDT: "BD",    // Bangladeshi Taka
  PKR: "PK",    // Pakistani Rupee
  
  // Additional currencies
  NZD: "NZ",    // New Zealand Dollar
  SEK: "SE",    // Swedish Krona
  NOK: "NO",    // Norwegian Krone
  DKK: "DK",    // Danish Krone
  PLN: "PL",    // Polish Złoty
  CZK: "CZ",    // Czech Koruna
  HUF: "HU",    // Hungarian Forint
  RON: "RO",    // Romanian Leu
  BGN: "BG",    // Bulgarian Lev
  HRK: "HR",    // Croatian Kuna
  
  // Middle East & Africa
  AED: "AE",    // UAE Dirham
  SAR: "SA",    // Saudi Riyal
  QAR: "QA",    // Qatari Riyal
  KWD: "KW",    // Kuwaiti Dinar
  BHD: "BH",    // Bahraini Dinar
  OMR: "OM",    // Omani Rial
  JOD: "JO",    // Jordanian Dinar
  LBP: "LB",    // Lebanese Pound
  EGP: "EG",    // Egyptian Pound
  ZAR: "ZA",    // South African Rand
  
  // Latin America
  BRL: "BR",    // Brazilian Real
  MXN: "MX",    // Mexican Peso
  ARS: "AR",    // Argentine Peso
  CLP: "CL",    // Chilean Peso
  COP: "CO",    // Colombian Peso
  PEN: "PE",    // Peruvian Sol
  UYU: "UY",    // Uruguayan Peso
  VES: "VE",    // Venezuelan Bolívar
  
  // Other currencies
  RUB: "RU",    // Russian Ruble
  TRY: "TR",    // Turkish Lira
  ILS: "IL",    // Israeli Shekel
  NGN: "NG",    // Nigerian Naira
  KES: "KE",    // Kenyan Shilling
  GHS: "GH",    // Ghanaian Cedi
  MAD: "MA",    // Moroccan Dirham
  TND: "TN",    // Tunisian Dinar
  DZD: "DZ",    // Algerian Dinar
  EGP: "EG"     // Egyptian Pound
};

const getCountryCode = (currency) => {
  const flagCode = countryCodeMap[currency];
  if (flagCode) {
    return flagCode;
  }
  // Fallback: try to find a country code for the currency
  // This handles cases where the currency code might not be in our map
  return currency;
};

const Select2Dropdown = ({ 
  value, 
  onChange, 
  options, 
  placeholder = "Select currency...",
  disabled = false,
  name 
}) => {
  const selectRef = useRef(null);
  const select2Ref = useRef(null);

  useEffect(() => {
    if (selectRef.current) {
      // Initialize Select2
      $(selectRef.current).select2({
        placeholder: placeholder,
        width: '100%',
        templateResult: formatCurrencyOption,
        templateSelection: formatCurrencySelection
      });

      // Store the Select2 instance
      select2Ref.current = $(selectRef.current);

      // Handle change events
      $(selectRef.current).on('select2:select', (e) => {
        onChange({ target: { name, value: e.params.data.id } });
      });

      // Cleanup function
      return () => {
        if (select2Ref.current) {
          select2Ref.current.select2('destroy');
        }
      };
    }
  }, []);

  // Update Select2 when value changes
  useEffect(() => {
    if (select2Ref.current && value !== undefined) {
      select2Ref.current.val(value).trigger('change');
    }
  }, [value]);

  // Update Select2 when options change
  useEffect(() => {
    if (selectRef.current) {
      // Reinitialize Select2 with new options
      if (select2Ref.current) {
        select2Ref.current.select2('destroy');
      }
      
      $(selectRef.current).select2({
        placeholder: placeholder,
        width: '100%',
        templateResult: formatCurrencyOption,
        templateSelection: formatCurrencySelection
      });

      select2Ref.current = $(selectRef.current);

      $(selectRef.current).on('select2:select', (e) => {
        onChange({ target: { name, value: e.params.data.id } });
      });
    }
  }, [options]);

  // Format currency options with flags
  const formatCurrencyOption = (option) => {
    if (!option.id) return option.text;
    
    const currency = option.id;
    const flagCode = getCountryCode(currency);
    
    return $(`
      <div class="flex items-center gap-2">
        <div class="w-6 h-4 flex-shrink-0 flex items-center justify-center">
          <img src="https://flagcdn.com/16x12/${flagCode.toLowerCase()}.png" 
               alt="${currency}" 
               class="w-4 h-3 object-cover rounded-sm"
               onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <div class="w-4 h-3 bg-gray-200 rounded-sm flex items-center justify-center text-xs font-bold text-gray-600" 
               style="display: none;">
            ${currency}
          </div>
        </div>
        <span class="font-medium">${currency}</span>
      </div>
    `);
  };

  // Format selected currency with flag
  const formatCurrencySelection = (option) => {
    if (!option.id) return option.text;
    
    const currency = option.id;
    const flagCode = getCountryCode(currency);
    
    return $(`
      <div class="flex items-center gap-2">
        <div class="w-6 h-4 flex-shrink-0 flex items-center justify-center">
          <img src="https://flagcdn.com/16x12/${flagCode.toLowerCase()}.png" 
               alt="${currency}" 
               class="w-4 h-3 object-cover rounded-sm"
               onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <div class="w-4 h-3 bg-gray-200 rounded-sm flex items-center justify-center text-xs font-bold text-gray-600" 
               style="display: none;">
            ${currency}
          </div>
        </div>
        <span class="font-medium">${currency}</span>
      </div>
    `);
  };

  return (
    <div className="relative">
      <select
        ref={selectRef}
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="w-full p-4 pr-12 border-2 border-gray-200 rounded-xl appearance-none bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
};

export default Select2Dropdown; 