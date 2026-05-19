import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { useGetExchangeRatesQuery, useDetectUserCurrencyQuery } from '../redux/api/paymentApiSlice';

// Currency symbols and names
export const CURRENCIES = {
  USD: { symbol: '$', name: 'US Dollar', flag: '🇺🇸' },
  AED: { symbol: 'د.إ', name: 'UAE Dirham', flag: '🇦🇪' },
  SAR: { symbol: 'ر.س', name: 'Saudi Riyal', flag: '🇸🇦' },
  EUR: { symbol: '€', name: 'Euro', flag: '🇪🇺' },
};

// Initial state
const initialState = {
  selectedCurrency: 'USD',
  exchangeRates: {},
  isLoading: false,
  error: null,
  lastUpdated: null,
};

// Action types
const CURRENCY_ACTIONS = {
  SET_CURRENCY: 'SET_CURRENCY',
  SET_EXCHANGE_RATES: 'SET_EXCHANGE_RATES',
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  UPDATE_RATES: 'UPDATE_RATES',
};

// Reducer
function currencyReducer(state, action) {
  switch (action.type) {
    case CURRENCY_ACTIONS.SET_CURRENCY:
      return {
        ...state,
        selectedCurrency: action.payload,
      };
    
    case CURRENCY_ACTIONS.SET_EXCHANGE_RATES:
      return {
        ...state,
        exchangeRates: action.payload,
        lastUpdated: new Date(),
      };
    
    case CURRENCY_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };
    
    case CURRENCY_ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };
    
    case CURRENCY_ACTIONS.UPDATE_RATES:
      return {
        ...state,
        exchangeRates: action.payload.rates,
        lastUpdated: new Date(),
        isLoading: false,
      };
    
    default:
      return state;
  }
}

// Create context
const CurrencyContext = createContext();

// Provider component
export function CurrencyProvider({ children }) {
  const [state, dispatch] = useReducer(currencyReducer, initialState);
  
  // Get exchange rates from API
  const { data: exchangeRates, isLoading: ratesLoading, error: ratesError } = useGetExchangeRatesQuery();
  
  // Detect user currency
  const { data: userCurrencyData, isLoading: currencyLoading } = useDetectUserCurrencyQuery();

  // Load saved currency from localStorage
  useEffect(() => {
    const savedCurrency = localStorage.getItem('selectedCurrency');
    if (savedCurrency && CURRENCIES[savedCurrency]) {
      dispatch({ type: CURRENCY_ACTIONS.SET_CURRENCY, payload: savedCurrency });
    }
  }, []);

  // Set detected currency if no saved currency
  useEffect(() => {
    if (userCurrencyData?.currency && !localStorage.getItem('selectedCurrency')) {
      const detectedCurrency = userCurrencyData.currency;
      if (CURRENCIES[detectedCurrency]) {
        dispatch({ type: CURRENCY_ACTIONS.SET_CURRENCY, payload: detectedCurrency });
        localStorage.setItem('selectedCurrency', detectedCurrency);
      }
    }
  }, [userCurrencyData]);

  // Update exchange rates when API data changes
  useEffect(() => {
    if (exchangeRates) {
      dispatch({ type: CURRENCY_ACTIONS.UPDATE_RATES, payload: { rates: exchangeRates } });
    }
  }, [exchangeRates]);

  // Handle loading state
  useEffect(() => {
    dispatch({ type: CURRENCY_ACTIONS.SET_LOADING, payload: ratesLoading || currencyLoading });
  }, [ratesLoading, currencyLoading]);

  // Handle error state
  useEffect(() => {
    if (ratesError) {
      dispatch({ type: CURRENCY_ACTIONS.SET_ERROR, payload: ratesError.message });
    }
  }, [ratesError]);

  // Actions
  const setCurrency = (currency) => {
    if (CURRENCIES[currency]) {
      dispatch({ type: CURRENCY_ACTIONS.SET_CURRENCY, payload: currency });
      localStorage.setItem('selectedCurrency', currency);
    }
  };

  const convertPrice = (price, fromCurrency = 'USD', toCurrency = null) => {
    const targetCurrency = toCurrency || state.selectedCurrency;
    
    if (fromCurrency === targetCurrency) {
      return price;
    }

    const rates = state.exchangeRates;
    if (!rates || !rates[fromCurrency] || !rates[targetCurrency]) {
      return price; // Return original price if conversion not possible
    }

    const usdAmount = price / rates[fromCurrency];
    const convertedAmount = usdAmount * rates[targetCurrency];
    
    return Math.round(convertedAmount * 100) / 100;
  };

  const formatPrice = (price, currency = null) => {
    const targetCurrency = currency || state.selectedCurrency;
    const currencyInfo = CURRENCIES[targetCurrency];
    
    if (!currencyInfo) {
      return `$${price.toFixed(2)}`;
    }

    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: targetCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return formatter.format(price);
  };

  const getCurrencySymbol = (currency = null) => {
    const targetCurrency = currency || state.selectedCurrency;
    return CURRENCIES[targetCurrency]?.symbol || '$';
  };

  const getCurrencyFlag = (currency = null) => {
    const targetCurrency = currency || state.selectedCurrency;
    return CURRENCIES[targetCurrency]?.flag || '🇺🇸';
  };

  const getCurrencyName = (currency = null) => {
    const targetCurrency = currency || state.selectedCurrency;
    return CURRENCIES[targetCurrency]?.name || 'US Dollar';
  };

  const isCurrencySupported = (currency) => {
    return !!CURRENCIES[currency];
  };

  const getSupportedCurrencies = () => {
    return Object.keys(CURRENCIES);
  };

  const value = {
    ...state,
    setCurrency,
    convertPrice,
    formatPrice,
    getCurrencySymbol,
    getCurrencyFlag,
    getCurrencyName,
    isCurrencySupported,
    getSupportedCurrencies,
    currencies: CURRENCIES,
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

// Custom hook to use currency context
export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}

export default CurrencyContext;
