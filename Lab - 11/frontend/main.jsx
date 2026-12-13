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
import products from './products.json'

// Keep Lab 10's static page sections and render interactive components in their slots.
function slot(id, component) {
  const target = document.getElementById(id)
  return target && createPortal(component, target)
}

function App() {
  const [cart, setCart] = useState(() =>
    JSON.parse(localStorage.getItem('lab11.cart')) ?? { 1: 2, 7: 1, 11: 1 }
  )
  const [coupon, setCoupon] = useState(() => localStorage.getItem('lab11.coupon') || '')
  const [express, setExpress] = useState(false)

  useEffect(() => {
    localStorage.setItem('lab11.cart', JSON.stringify(cart))
    localStorage.setItem('lab11.coupon', coupon)
  }, [cart, coupon])

  function change(id, quantity) {
    if (Number.isInteger(quantity) && quantity >= 0 && quantity <= 10) {
      setCart(previous => ({ ...previous, [id]: quantity }))
    }
  }

  function add(id, showDrawer = true) {
    change(id, (cart[id] || 0) + 1)
    if (showDrawer) Offcanvas.getOrCreateInstance('#cartDrawer').show()
  }

  // Prices and totals use integer cents.
  const items = products.filter(p => cart[p.id]).map(p => ({ ...p, quantity: cart[p.id] }))
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  const rate = coupon === 'SAVE10' ? 0.1 : coupon === 'STUDENT15' ? 0.15 : 0
  const discount = Math.round(subtotal * rate)
  const shipping = !count ? 0 : express ? 1999 : subtotal > 10000 ? 0 : 999
  const tax = Math.round((subtotal - discount) * 0.05)
  const total = subtotal - discount + shipping + tax
  const summary = { items, subtotal, shipping, tax, discount, total }

  useEffect(() => {
    const form = document.querySelector('form[action="order-success.html"]')
    if (!form) return

    function updateDelivery() {
      setExpress(form.elements.shipping.value === 'express')
    }
    function placeOrder(event) {
      event.preventDefault()
      if (!count) return
      sessionStorage.setItem('lab11.total', money(total))
      sessionStorage.setItem('lab11.delivery', express ? '1–2 days' : '3–5 days')
      localStorage.setItem('lab11.cart', '{}')
      localStorage.removeItem('lab11.coupon')
      location.replace('order-success.html')
    }
    form.querySelector('[type="submit"]').disabled = !count
    updateDelivery()
    form.addEventListener('change', updateDelivery)
    form.addEventListener('submit', placeOrder)
    return () => {
      form.removeEventListener('change', updateDelivery)
      form.removeEventListener('submit', placeOrder)
    }
  }, [count, total, express])

  return <>
    {slot('products', <Catalog cart={cart} add={add} />)}
    {slot('cart-count', count)}
    <CartDrawer items={items} count={count} subtotal={subtotal} />
    {slot('cart-page', <>
      <h1 className="fw-bold mb-4">Shopping Cart ({count})</h1>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm px-3">
            <CartItems items={items} change={change} />
            <div className="d-flex justify-content-between py-3">
              <a className="btn btn-outline-primary" href="index.html#products">Continue shopping</a>
              {count > 0 && <button className="btn btn-outline-danger" onClick={() => {
                if (window.confirm('Clear your cart?')) { setCart({}); setCoupon('') }
              }}>Clear cart</button>}
            </div>
          </div>
        </div>
        {count > 0 && <div className="col-lg-4">
          <Summary {...summary} coupon={coupon} setCoupon={setCoupon} />
        </div>}
      </div>
    </>)}
    {slot('summary', <Summary {...summary} />)}
    {slot('receipt', sessionStorage.getItem('lab11.total') || '—')}
    {slot('delivery', sessionStorage.getItem('lab11.delivery') || '—')}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
