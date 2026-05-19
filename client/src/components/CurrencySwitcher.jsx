import React, { useState, useRef, useEffect } from 'react';
import { useCurrency } from '../contexts/CurrencyContext';
import { FaGlobe, FaChevronDown, FaCheck, FaSyncAlt } from 'react-icons/fa';

const CurrencySwitcher = ({ 
  className = '', 
  variant = 'dropdown', // 'dropdown' | 'inline' | 'compact'
  showFlags = true,
  showNames = true,
  showSymbols = true,
  disabled = false
}) => {
  const { 
    selectedCurrency, 
    setCurrency, 
    currencies, 
    getCurrencyFlag, 
    getCurrencyName, 
    getCurrencySymbol,
    isLoading,
    lastUpdated 
  } = useCurrency();
  
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCurrencyChange = (currency) => {
    setCurrency(currency);
    setIsOpen(false);
  };

  const formatLastUpdated = () => {
    if (!lastUpdated) return '';
    const now = new Date();
    const diff = now - new Date(lastUpdated);
    const minutes = Math.floor(diff / (1000 * 60));
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(lastUpdated).toLocaleDateString();
  };

  if (variant === 'compact') {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        {showFlags && (
          <span className="text-lg">{getCurrencyFlag()}</span>
        )}
        <span className="font-medium">{selectedCurrency}</span>
        {showSymbols && (
          <span className="text-gray-600">{getCurrencySymbol()}</span>
        )}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className={`flex items-center space-x-1 ${className}`}>
        {Object.keys(currencies).map((currency) => (
          <button
            key={currency}
            onClick={() => handleCurrencyChange(currency)}
            disabled={disabled}
            className={`
              flex items-center space-x-1 px-3 py-1 rounded-lg text-sm font-medium transition-all duration-200
              ${selectedCurrency === currency
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            {showFlags && (
              <span className="text-sm">{getCurrencyFlag(currency)}</span>
            )}
            <span>{currency}</span>
            {showSymbols && (
              <span className="text-xs opacity-75">{getCurrencySymbol(currency)}</span>
            )}
          </button>
        ))}
      </div>
    );
  }

  // Default dropdown variant
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          flex items-center justify-between w-full px-4 py-2 bg-white border border-gray-300 rounded-lg
          hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
          transition-all duration-200
          ${isOpen ? 'ring-2 ring-blue-500 border-transparent' : ''}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
      >
        <div className="flex items-center space-x-2">
          <FaGlobe className="text-gray-500" />
          <div className="flex items-center space-x-2">
            {showFlags && (
              <span className="text-lg">{getCurrencyFlag()}</span>
            )}
            <div className="text-left">
              <div className="font-medium text-gray-900">
                {selectedCurrency}
                {showSymbols && (
                  <span className="ml-1 text-gray-600">({getCurrencySymbol()})</span>
                )}
              </div>
              {showNames && (
                <div className="text-xs text-gray-500">{getCurrencyName()}</div>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {isLoading && (
            <FaSyncAlt className="text-gray-400 animate-spin" />
          )}
          <FaChevronDown className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
          <div className="p-2">
            {Object.keys(currencies).map((currency) => (
              <button
                key={currency}
                onClick={() => handleCurrencyChange(currency)}
                className={`
                  w-full flex items-center justify-between px-3 py-2 rounded-lg text-left
                  hover:bg-gray-50 transition-colors duration-150
                  ${selectedCurrency === currency ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}
                `}
              >
                <div className="flex items-center space-x-3">
                  {showFlags && (
                    <span className="text-lg">{getCurrencyFlag(currency)}</span>
                  )}
                  <div>
                    <div className="font-medium">
                      {currency}
                      {showSymbols && (
                        <span className="ml-1 text-gray-600">({getCurrencySymbol(currency)})</span>
                      )}
                    </div>
                    {showNames && (
                      <div className="text-xs text-gray-500">{getCurrencyName(currency)}</div>
                    )}
                  </div>
                </div>
                
                {selectedCurrency === currency && (
                  <FaCheck className="text-blue-600" />
                )}
              </button>
            ))}
          </div>
          
          {lastUpdated && (
            <div className="px-3 py-2 border-t border-gray-200 bg-gray-50 rounded-b-lg">
              <div className="text-xs text-gray-500">
                Rates updated: {formatLastUpdated()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CurrencySwitcher; 