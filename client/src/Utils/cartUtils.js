import { CURRENCIES } from '../contexts/CurrencyContext';
import { getTaxRate } from './getTaxRate';

export const addDecimals = (num) => {
  return (Math.round(num * 100) / 100).toFixed(2);
};

// Centralized, region/currency-aware cart total calculation
export function calculateCartTotals({ cartItems, shippingAddress, shippingMethod = 'standard', selectedCurrency = 'USD' }) {
  // Calculate items price (convert all to selectedCurrency)
  // Assume all prices are already in selectedCurrency for now (conversion should be done at add-to-cart or display time)
  const itemsPrice = cartItems.reduce((acc, item) => {
    const itemPrice = item.salePrice || item.price;
    return acc + itemPrice * item.qty;
  }, 0);

  // Tax logic (region/currency aware)
  let country = shippingAddress?.country;
  if (!country) {
    console.warn('No shipping country provided for tax calculation. Defaulting to 0%.');
    country = null;
  }
  const taxRate = getTaxRate(country, selectedCurrency);
  const taxPrice = Number((itemsPrice * taxRate).toFixed(2));

  // Shipping logic (region/currency/method aware)
  const baseShippingCosts = {
    standard: { USD: 5, AED: 18, SAR: 19, EUR: 4 },
    express: { USD: 10, AED: 37, SAR: 38, EUR: 8 },
    priority: { USD: 15, AED: 55, SAR: 56, EUR: 12 },
  };
  const shippingPrice = baseShippingCosts[shippingMethod]?.[selectedCurrency] || baseShippingCosts.standard.USD;

  // Total
  const totalPrice = Number((itemsPrice + taxPrice + shippingPrice).toFixed(2));

  return {
    itemsPrice: Number(itemsPrice.toFixed(2)),
    taxPrice,
    taxRate,
    shippingPrice,
    totalPrice,
  };
}

// Legacy updateCart (deprecated, use calculateCartTotals)
export const updateCart = (state) => {
  const { itemsPrice, taxPrice, shippingPrice, totalPrice } = calculateCartTotals({
    cartItems: state.cartItems,
    shippingAddress: state.shippingAddress,
    shippingMethod: state.shippingMethod || 'standard',
    selectedCurrency: state.selectedCurrency || 'USD',
  });
  state.itemsPrice = itemsPrice;
  state.taxPrice = taxPrice;
  state.shippingPrice = shippingPrice;
  state.totalPrice = totalPrice;
  localStorage.setItem("cart", JSON.stringify(state));
  return state;
};

// Utility to generate a cart item with deal/sale info
export function getCartItemWithDeal(product, deal, quantity = 1) {
  if (!deal) {
    return {
      ...product,
      quantity,
      originalPrice: product.price,
      salePrice: product.price,
    };
  }
  let salePrice = product.price;
  if (deal.discountType === 'percent') {
    salePrice = parseFloat((product.price * (1 - deal.discountValue / 100)).toFixed(2));
  } else {
    salePrice = parseFloat((product.price - deal.discountValue).toFixed(2));
  }
  return {
    ...product,
    quantity,
    dealId: deal._id,
    dealType: deal.type,
    discountType: deal.discountType,
    discountValue: deal.discountValue,
    originalPrice: product.price,
    salePrice,
  };
}
