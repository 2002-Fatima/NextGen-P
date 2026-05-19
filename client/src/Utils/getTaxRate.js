// Centralized tax rate utility for frontend (mirrors backend)
const TAX_RATES = {
  US: { USD: 0.07 }, // US average
  CA: { USD: 0.13 },
  AE: { AED: 0.05 },
  SA: { SAR: 0.15 },
  DE: { EUR: 0.19 },
  FR: { EUR: 0.20 },
  IT: { EUR: 0.22 },
  ES: { EUR: 0.21 },
  NL: { EUR: 0.21 },
  BE: { EUR: 0.21 },
  AT: { EUR: 0.20 },
  IE: { EUR: 0.23 },
  FI: { EUR: 0.24 },
  PT: { EUR: 0.23 },
  GR: { EUR: 0.24 },
  LU: { EUR: 0.17 },
  PK: { PKR: 0.17 },
};
const DEFAULT_RATES = { USD: 0.07, AED: 0.05, SAR: 0.15, EUR: 0.20, PKR: 0.17 };
export function getTaxRate(country, currency) {
  if (country && TAX_RATES[country] && TAX_RATES[country][currency]) {
    return TAX_RATES[country][currency];
  }
  if (DEFAULT_RATES[currency]) return DEFAULT_RATES[currency];
  return 0.0;
} 