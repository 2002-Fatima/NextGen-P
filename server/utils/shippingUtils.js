// Calculate shipping cost based on method and order value
export const calculateShippingCost = (method, orderValue) => {
  const baseCosts = {
    standard: 5.00,
    express: 10.00,
    priority: 15.00,
  };

  // Free shipping for orders over $100
  if (orderValue >= 100) {
    return 0;
  }

  // Get base cost for the shipping method
  const baseCost = baseCosts[method] || baseCosts.standard;

  // Add 2% of order value as handling fee
  const handlingFee = orderValue * 0.02;

  // Return total shipping cost
  return Number((baseCost + handlingFee).toFixed(2));
}; 