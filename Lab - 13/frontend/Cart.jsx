import React from 'react'
import { Thumbnail, money } from './Product'

export function CartItems({ items, change }) {
  if (!items.length) return <p className="p-3">Your cart is empty.</p>

  return items.map(({ id, quantity, ...product }) => (
    <div key={id} className="d-flex align-items-center gap-3 py-3 border-bottom">
      <Thumbnail product={product} small />
      <div className="flex-grow-1">
        <strong>{product.name}</strong>
        <div className="small text-secondary">{quantity} × {money(product.price)}</div>
        {change && <div className="input-group input-group-sm qty-group mt-2">
          <button className="btn btn-outline-secondary" disabled={quantity === 1}
            aria-label="Decrease quantity" onClick={() => change(id, quantity - 1)}>−</button>
          <input type="number" className="form-control text-center" min="1" max="10"
            aria-label={'Quantity for ' + product.name} value={quantity}
            onChange={e => change(id, Number(e.target.value) || 1)} />
          <button className="btn btn-outline-secondary" disabled={quantity === 10}
            aria-label="Increase quantity" onClick={() => change(id, quantity + 1)}>+</button>
        </div>}
      </div>
      <div className="text-end">
        <strong>{money(product.price * quantity)}</strong>
        {change && <button className="btn btn-sm btn-outline-danger d-block ms-auto mt-2"
          aria-label={'Remove ' + product.name} onClick={() => change(id, 0)}><i className="bi bi-trash" /></button>}
      </div>
    </div>
  ))
}

export function CartDrawer({ items, count, subtotal, status }) {
  return (
    <aside className="offcanvas offcanvas-end" tabIndex="-1" id="cartDrawer" aria-label="Your cart">
      <div className="offcanvas-header">
        <h2 className="h5 mb-0">Your Cart{!status && ` (${count})`}</h2>
        <button className="btn-close" data-bs-dismiss="offcanvas" aria-label="Close" />
      </div>
      <div className="offcanvas-body">
        {status || <>
          <CartItems items={items} />
          <p className="fw-bold mt-3">Subtotal {money(subtotal)}</p>
          <a className="btn btn-primary w-100" href="cart.html">View cart</a>
          {count > 0 && <a className="btn btn-outline-primary w-100 mt-2" href="checkout.html">Checkout</a>}
        </>}
      </div>
    </aside>
  )
}

export function Summary({ items, subtotal, shipping, tax, total, discount, coupon, setCoupon, busy }) {
  const rows = { Subtotal: subtotal, Discount: -discount, Shipping: shipping, 'Tax (5%)': tax, Total: total }
  return (
    <div className="card border-0 shadow-sm p-3">
      <h2 className="h5 fw-bold">Order Summary</h2>
      {!setCoupon && <CartItems items={items} />}
      {Object.entries(rows).map(([label, value]) => (
        <div className="d-flex justify-content-between py-2 border-bottom" key={label}>
          <span>{label}</span><strong>{label === 'Shipping' && !value ? 'FREE' : money(value)}</strong>
        </div>
      ))}
      {setCoupon && <>
        <label className="form-label mt-3" htmlFor="coupon">Coupon code</label>
        <input id="coupon" className="form-control" value={coupon} placeholder="SAVE10 or STUDENT15"
          onChange={e => setCoupon(e.target.value.trim().toUpperCase())} />
        {coupon && <small role="status">{discount ? 'Coupon applied' : 'Invalid coupon'}</small>}
        <a className="btn btn-primary mt-3" aria-disabled={busy} href={busy ? undefined : 'checkout.html'}>Proceed to checkout</a>
      </>}
    </div>
  )
}
