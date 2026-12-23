import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import { Offcanvas } from 'bootstrap'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './css/style.css'
import Catalog from './Catalog'
import { CartDrawer, CartItems, Summary } from './Cart'
import { money } from './Product'
import { loadShop, saveItem, clearCart, submitOrder } from './api'
import { totals } from './totals.mjs'

function slot(id, component) {
  const target = document.getElementById(id)
  return target && createPortal(component, target)
}

function Receipt() {
  const order = JSON.parse(sessionStorage.getItem('lab12.order'))
  if (!order) return null
  return <>
    {slot('order-id', 'SN-' + order.id)}
    {slot('receipt', money(order.total))}
    {slot('delivery', order.shipping === 'express' ? '1–2 days' : '3–5 days')}
  </>
}

function App() {
  const [products, setProducts] = useState(null)
  const [cart, setCart] = useState({})
  const [coupon, setCoupon] = useState(() => localStorage.getItem('lab12.coupon') || '')
  const [express, setExpress] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadShop().then(({ products, cart }) => {
      setProducts(products)
      setCart(Object.fromEntries(cart.map(row => [row.productId, row])))
    }).catch(() => setError('Could not load the store. Check that the API is running.'))
  }, [])

  useEffect(() => {
    localStorage.setItem('lab12.coupon', coupon)
  }, [coupon])

  async function save(action) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.response?.data?.message || 'Could not confirm your changes. Reload to check your cart.')
    } finally {
      setBusy(false)
    }
  }

  function change(id, quantity, showDrawer = false) {
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 10) return
    save(async () => {
      const row = await saveItem(id, cart[id], quantity)
      setCart(previous => ({ ...previous, [id]: row }))
      if (showDrawer) Offcanvas.getOrCreateInstance('#cartDrawer').show()
    })
  }

  function add(id, showDrawer = true) {
    change(id, (cart[id]?.qty || 0) + 1, showDrawer)
  }

  function clear() {
    if (!window.confirm('Clear your cart?')) return
    save(async () => {
      await clearCart()
      setCart({})
      setCoupon('')
    })
  }

  const items = (products || []).filter(p => cart[p.id]).map(p => ({ ...p, quantity: cart[p.id].qty }))
  const summary = { items, ...totals(items, coupon, express) }
  const { count, subtotal } = summary

  useEffect(() => {
    const form = document.querySelector('form[action="order-success.html"]')
    if (!form) return

    function updateDelivery() {
      setExpress(form.elements.shipping.value === 'express')
    }
    function placeOrder(event) {
      event.preventDefault()
      if (!count) return
      save(async () => {
        const order = await submitOrder(items, coupon, express)
        sessionStorage.setItem('lab12.order', JSON.stringify(order))
        localStorage.removeItem('lab12.coupon')
        location.replace('order-success.html')
      })
    }
    form.querySelector('[type="submit"]').disabled = !count || busy
    updateDelivery()
    form.addEventListener('change', updateDelivery)
    form.addEventListener('submit', placeOrder)
    return () => {
      form.removeEventListener('change', updateDelivery)
      form.removeEventListener('submit', placeOrder)
    }
  }, [items, coupon, express, busy])

  const status = !products && <p className="container py-3" role="status">{error || 'Loading store…'}</p>
  return <>
    {error && <div role="alert" className="alert alert-danger fixed-top mx-auto mt-2 shadow container">
      {error} <button className="btn btn-outline-danger btn-sm" onClick={() => location.reload()}>Reload</button>
      {products && <button className="btn-close float-end" aria-label="Dismiss" onClick={() => setError('')} />}
    </div>}
    {slot('products', status || <Catalog products={products} cart={cart} add={add} busy={busy} />)}
    {slot('cart-count', products ? String(count) : '…')}
    <CartDrawer items={items} count={count} subtotal={subtotal} status={status} />
    {slot('cart-page', status || <>
      <h1 className="fw-bold mb-4">Shopping Cart ({count})</h1>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm px-3">
            <fieldset disabled={busy}>
              <CartItems items={items} change={change} />
            </fieldset>
            <div className="d-flex justify-content-between py-3">
              <a className="btn btn-outline-primary" href="index.html#products">Continue shopping</a>
              {count > 0 && <button className="btn btn-outline-danger" disabled={busy} onClick={clear}>Clear cart</button>}
            </div>
          </div>
        </div>
        {count > 0 && <div className="col-lg-4">
          <Summary {...summary} coupon={coupon} setCoupon={setCoupon} busy={busy} />
        </div>}
      </div>
    </>)}
    {slot('summary', status || <Summary {...summary} />)}
  </>
}

createRoot(document.getElementById('root')).render(document.getElementById('receipt') ? <Receipt /> : <App />)
