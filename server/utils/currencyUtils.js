import axios from 'axios';

// Cache exchange rates for 1 hour
const EXCHANGE_RATE_CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
let exchangeRateCache = {};
let lastCacheUpdate = 0;

// Supported currencies with their symbols and formatting
export const SUPPORTED_CURRENCIES = {
  USD: {
    symbol: '$',
    name: 'US Dollar',
    format: 'en-US',
    countries: ['US', 'CA'],
    precision: 2,
  },
  AED: {
    symbol: 'د.إ',
    name: 'UAE Dirham',
    format: 'ar-AE',
    countries: ['AE'],
    precision: 2,
  },
  SAR: {
    symbol: 'ر.س',
    name: 'Saudi Riyal',
    format: 'ar-SA',
    countries: ['SA'],
    precision: 2,
  },
  EUR: {
    symbol: '€',
    name: 'Euro',
    format: 'en-EU',
    countries: ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'IE', 'FI', 'PT', 'GR', 'LU'],
    precision: 2,
  },
};

// Multiple exchange rate APIs for redundancy
const EXCHANGE_RATE_APIS = [
  {
    name: 'exchangerate.host',
    url: 'https://api.exchangerate.host/latest?base=USD',
    transform: (data) => data.rates,
  },
  {
    name: 'fixer.io',
    url: `https://data.fixer.io/api/latest?access_key=${process.env.FIXER_API_KEY}&base=USD`,
    transform: (data) => data.rates,
  },
  {
    name: 'currencyapi.com',
    url: `https://api.currencyapi.com/v3/latest?apikey=${process.env.CURRENCY_API_KEY}&base_currency=USD`,
    transform: (data) => data.data && Object.fromEntries(Object.entries(data.data).map(([k, v]) => [k, v.value])),
  },
];

// Get exchange rates with fallback APIs
export const getExchangeRates = async () => {
  const now = Date.now();

  // Return cached rates if still valid
  if (now - lastCacheUpdate < EXCHANGE_RATE_CACHE_DURATION && Object.keys(exchangeRateCache).length > 0) {
    return exchangeRateCache;
  }

  // Try each API in sequence
  for (const api of EXCHANGE_RATE_APIS) {
    try {
      console.log(`🔄 Fetching exchange rates from ${api.name}...`);

      const response = await axios.get(api.url, {
        timeout: 10000, // 10 second timeout
        headers: {
          'User-Agent': 'AISmartMall/1.0',
        },
      });

      if (response.data && response.status === 200) {
        const rates = api.transform(response.data);

        if (rates && typeof rates === 'object') {
          // Filter only supported currencies
          const filteredRates = {};
          Object.keys(SUPPORTED_CURRENCIES).forEach(currency => {
            if (rates[currency] && typeof rates[currency] === 'number') {
              filteredRates[currency] = rates[currency];
            }
          });

          // Always include USD with rate 1
          filteredRates.USD = 1;

          // Validate rates are reasonable
          if (Object.keys(filteredRates).length >= 2) {
            exchangeRateCache = filteredRates;
            lastCacheUpdate = now;

            console.log(`✅ Exchange rates updated from ${api.name}:`, filteredRates);
            console.log('💰 Final exchange rates used:', exchangeRateCache); // ← ADD THIS
            return filteredRates;
          }
        }
      }
    } catch (error) {
      console.error(`❌ Error fetching from ${api.name}:`, error.message);
      continue; // Try next API
    }
  }

  // If all APIs fail, use cached rates or fallback
  if (Object.keys(exchangeRateCache).length > 0) {
    console.log('⚠️ Using cached exchange rates due to API failures');
    return exchangeRateCache;
  }

  // Fallback rates (should be updated regularly)
  const fallbackRates = {
    USD: 1,
    AED: 3.67,
    SAR: 3.75,
    EUR: 0.85,
  };

  console.log('⚠️ Using fallback exchange rates');
  return fallbackRates;
};

// Convert amount from one currency to another
export const convertCurrency = async (amount, fromCurrency = 'USD', toCurrency = 'USD') => {
  if (fromCurrency === toCurrency) {
    return amount;
  }

  if (!isValidCurrency(fromCurrency) || !isValidCurrency(toCurrency)) {
    throw new Error(`Unsupported currency: ${fromCurrency} or ${toCurrency}`);
  }

  const rates = await getExchangeRates();

  if (!rates[fromCurrency] || !rates[toCurrency]) {
    throw new Error(`Exchange rate not available for ${fromCurrency} or ${toCurrency}`);
  }

  // Convert from USD to target currency
  const usdAmount = amount / rates[fromCurrency];
  const convertedAmount = usdAmount * rates[toCurrency];

  // Round to appropriate precision
  const precision = SUPPORTED_CURRENCIES[toCurrency]?.precision || 2;
  return Math.round(convertedAmount * Math.pow(10, precision)) / Math.pow(10, precision);
};

// Format currency amount with proper locale
export const formatCurrency = (amount, currency = 'USD', locale = null) => {
  const currencyInfo = SUPPORTED_CURRENCIES[currency];
  if (!currencyInfo) {
    throw new Error(`Unsupported currency: ${currency}`);
  }

  const targetLocale = locale || currencyInfo.format;

  return new Intl.NumberFormat(targetLocale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: currencyInfo.precision,
    maximumFractionDigits: currencyInfo.precision,
  }).format(amount);
};

// Detect user's currency based on IP address with caching
const currencyDetectionCache = new Map();
const CURRENCY_DETECTION_CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export const detectUserCurrency = async (ipAddress) => {
  // Check cache first
  const cacheKey = ipAddress;
  const cached = currencyDetectionCache.get(cacheKey);
  if (cached && (Date.now() - cached.timestamp) < CURRENCY_DETECTION_CACHE_DURATION) {
    return cached.currency;
  }

  try {
    // Use multiple IP geolocation services for redundancy
    const services = [
      `https://ipapi.co/${ipAddress}/json/`,
      `https://ip-api.com/json/${ipAddress}`,
      `https://api.ipgeolocation.io/ipgeo?apiKey=${process.env.IPGEO_API_KEY || 'demo'}&ip=${ipAddress}`,
    ];

    for (const serviceUrl of services) {
      try {
        const response = await axios.get(serviceUrl, {
          timeout: 5000,
          headers: {
            'User-Agent': 'AISmartMall/1.0',
          },
        });

        if (response.data && response.status === 200) {
          let detectedCurrency = null;

          // Handle different API response formats
          if (response.data.currency) {
            detectedCurrency = response.data.currency.toUpperCase();
          } else if (response.data.countryCode) {
            // Map country codes to currencies
            const countryCurrencyMap = {
              'US': 'USD', 'CA': 'USD',
              'AE': 'AED',
              'SA': 'SAR',
              'DE': 'EUR', 'FR': 'EUR', 'IT': 'EUR', 'ES': 'EUR', 'NL': 'EUR',
              'BE': 'EUR', 'AT': 'EUR', 'IE': 'EUR', 'FI': 'EUR', 'PT': 'EUR',
              'GR': 'EUR', 'LU': 'EUR',
            };
            detectedCurrency = countryCurrencyMap[response.data.countryCode];
          }

          if (detectedCurrency && SUPPORTED_CURRENCIES[detectedCurrency]) {
            // Cache the result
            currencyDetectionCache.set(cacheKey, {
              currency: detectedCurrency,
              timestamp: Date.now(),
            });

            console.log(`✅ Currency detected for IP ${ipAddress}: ${detectedCurrency}`);
            return detectedCurrency;
          }
        }
      } catch (error) {
        console.error(`Error with currency detection service:`, error.message);
        continue; // Try next service
      }
    }
  } catch (error) {
    console.error('Error detecting user currency:', error.message);
  }

  // Default to USD if detection fails
  return 'USD';
};

// Get currency symbol
export const getCurrencySymbol = (currency) => {
  const currencyInfo = SUPPORTED_CURRENCIES[currency];
  return currencyInfo ? currencyInfo.symbol : '$';
};

// Validate currency
export const isValidCurrency = (currency) => {
  return Object.keys(SUPPORTED_CURRENCIES).includes(currency);
};

// Get all supported currencies
export const getSupportedCurrencies = () => {
  return Object.keys(SUPPORTED_CURRENCIES);
};

// Calculate tax rate based on country and currency
export const getTaxRate = (country, currency) => {
  const taxRates = {
    US: { USD: 0.08 }, // Average US sales tax
    CA: { USD: 0.13 }, // Canadian GST/HST
    AE: { AED: 0.05 }, // UAE VAT
    SA: { SAR: 0.15 }, // Saudi Arabia VAT
    DE: { EUR: 0.19 }, // German VAT
    FR: { EUR: 0.20 }, // French VAT
    IT: { EUR: 0.22 }, // Italian VAT
    ES: { EUR: 0.21 }, // Spanish VAT
    NL: { EUR: 0.21 }, // Dutch VAT
    BE: { EUR: 0.21 }, // Belgian VAT
    AT: { EUR: 0.20 }, // Austrian VAT
    IE: { EUR: 0.23 }, // Irish VAT
    FI: { EUR: 0.24 }, // Finnish VAT
    PT: { EUR: 0.23 }, // Portuguese VAT
    GR: { EUR: 0.24 }, // Greek VAT
    LU: { EUR: 0.17 }, // Luxembourg VAT
  };

  // Check for specific country
  if (taxRates[country] && taxRates[country][currency]) {
    return taxRates[country][currency];
  }

  // Default tax rates by currency
  const defaultRates = {
    USD: 0.08,
    AED: 0.05,
    SAR: 0.15,
    EUR: 0.20,
  };

  return defaultRates[currency] || 0.10;
};

// Calculate shipping cost based on country, currency, and method
export const getShippingCost = (country, currency, shippingMethod = 'standard') => {
  const baseShippingCosts = {
    standard: {
      USD: 5,
      AED: 18,
      SAR: 19,
      EUR: 4
    },
    express: {
      USD: 10,
      AED: 37,
      SAR: 38,
      EUR: 8
    },
    priority: {
      USD: 15,
      AED: 55,
      SAR: 56,
      EUR: 12
    },
  };

  const costs = baseShippingCosts[shippingMethod] || baseShippingCosts.standard;
  return costs[currency] || costs.USD;
};

// Calculate estimated delivery time
export const getEstimatedDelivery = (country, shippingMethod = 'standard') => {
  const deliveryTimes = {
    standard: {
      US: 5, CA: 7, AE: 10, SA: 12,
      DE: 8, FR: 8, IT: 8, ES: 8, NL: 8, BE: 8, AT: 8, IE: 8, FI: 8, PT: 8, GR: 8, LU: 8,
    },
    express: {
      US: 2, CA: 3, AE: 5, SA: 6,
      DE: 4, FR: 4, IT: 4, ES: 4, NL: 4, BE: 4, AT: 4, IE: 4, FI: 4, PT: 4, GR: 4, LU: 4,
    },
    priority: {
      US: 1, CA: 2, AE: 3, SA: 4,
      DE: 2, FR: 2, IT: 2, ES: 2, NL: 2, BE: 2, AT: 2, IE: 2, FI: 2, PT: 2, GR: 2, LU: 2,
    },
  };

  const times = deliveryTimes[shippingMethod] || deliveryTimes.standard;
  return times[country] || times.US;
};

// Get currency info for display
export const getCurrencyInfo = (currency) => {
  return SUPPORTED_CURRENCIES[currency] || null;
};

// Clear caches (useful for testing or manual refresh)
export const clearCurrencyCaches = () => {
  exchangeRateCache = {};
  lastCacheUpdate = 0;
  currencyDetectionCache.clear();
};

// Get cache status
export const getCacheStatus = () => {
  return {
    exchangeRates: {
      cached: Object.keys(exchangeRateCache).length > 0,
      lastUpdate: lastCacheUpdate,
      age: Date.now() - lastCacheUpdate,
    },
    currencyDetection: {
      cached: currencyDetectionCache.size,
    },
  };
};
