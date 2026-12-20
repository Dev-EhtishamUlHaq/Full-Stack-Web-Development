// The checkout preview and the API both calculate prices in integer cents.
export function totals(items, coupon, express) {
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  const rate = coupon === 'SAVE10' ? 0.1 : coupon === 'STUDENT15' ? 0.15 : 0
  const discount = Math.round(subtotal * rate)
  const shipping = !count ? 0 : express ? 1999 : subtotal > 10000 ? 0 : 999
  const tax = Math.round((subtotal - discount) * 0.05)
  const total = subtotal - discount + shipping + tax
  return { count, subtotal, shipping, tax, discount, total }
}
