import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 10000 })

// Keep only the guest cart identifier in this browser. PostgreSQL stores its items.
const cartId = localStorage.getItem('lab12.cartId') || crypto.randomUUID()
localStorage.setItem('lab12.cartId', cartId)
const guest = { headers: { 'X-Cart-Id': cartId } }

export async function loadShop() {
  const [products, cart] = await Promise.all([
    api.get('/products'),
    api.get('/cart', guest)
  ])
  return { products: products.data, cart: cart.data }
}

export async function saveItem(productId, row, qty) {
  if (!qty) {
    await api.delete(`/cart/${row.id}`, guest)
    return null
  }
  const response = row
    ? await api.put(`/cart/${row.id}`, { qty }, guest)
    : await api.post('/cart', { productId, qty }, guest)
  return response.data.data
}

export function clearCart() {
  return api.delete('/cart', guest)
}

export async function submitOrder(items, coupon, express) {
  const response = await api.post('/orders', {
    items: items.map(({ id, price, quantity }) => ({ id, price, quantity })),
    shipping: express ? 'express' : 'standard',
    coupon
  }, guest)
  return response.data.data
}
