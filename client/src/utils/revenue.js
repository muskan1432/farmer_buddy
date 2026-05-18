/**
 * Shared utility for calculating revenue in the Farmer Dashboard and My Products pages.
 */

/**
 * Accepted Revenue = sum of revenue from all orders with status: Confirmed + Dispatched + Delivered.
 * @param {Array} orders - List of order objects
 * @returns {number} Total accepted revenue
 */
export const getAcceptedRevenue = (orders) => {
  if (!Array.isArray(orders)) return 0;
  
  const acceptedStatuses = ['Confirmed', 'Dispatched', 'Delivered'];
  
  return orders
    .filter(o => acceptedStatuses.includes(o.status))
    .reduce((sum, o) => {
      const price = parseFloat(o.product_price || o.price || 0);
      const quantity = parseFloat(o.quantity || 0);
      return sum + (price * quantity);
    }, 0);
};

/**
 * Delivered Revenue = sum of revenue from all orders with status: Delivered.
 * @param {Array} orders - List of order objects
 * @returns {number} Total delivered revenue
 */
export const getDeliveredRevenue = (orders) => {
  if (!Array.isArray(orders)) return 0;
  
  return orders
    .filter(o => o.status === 'Delivered')
    .reduce((sum, o) => {
      const price = parseFloat(o.product_price || o.price || 0);
      const quantity = parseFloat(o.quantity || 0);
      return sum + (price * quantity);
    }, 0);
};
