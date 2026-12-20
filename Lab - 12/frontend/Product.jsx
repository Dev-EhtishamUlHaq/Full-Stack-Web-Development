import React from 'react'

export const money = cents => '$' + (cents / 100).toFixed(2)

export function Thumbnail({ product, small = false }) {
  return (
    <div className={'product-thumb d-flex align-items-center justify-content-center text-white ' + (small ? 'thumb-sm' : '')}
      style={{ '--c1': product.from, '--c2': product.to }} aria-hidden="true">
      <i className={'bi bi-' + product.icon} />
    </div>
  )
}

export function ProductCard({ product, onView, onAdd, full, busy }) {
  const { name, category, price, oldPrice, rating, reviews, badge, badgeColor } = product
  return (
    <article className="card product-card h-100 border-0 shadow-sm">
      <div className="position-relative">
        <Thumbnail product={product} />
        {badge && <span className={'badge position-absolute top-0 start-0 m-3 text-bg-' + badgeColor}>{badge}</span>}
        <button className="btn btn-light btn-sm rounded-circle shadow-sm position-absolute top-0 end-0 m-3 quick-view"
          aria-label={'Quick view ' + name} onClick={onView}><i className="bi bi-eye" /></button>
      </div>
      <div className="card-body d-flex flex-column">
        <span className="small text-primary fw-semibold text-uppercase">{category}</span>
        <h3 className="h6 mt-1">
          <button className="border-0 bg-transparent p-0 text-start" onClick={onView}>{name}</button>
        </h3>
        <div className="small mb-2">
          <span className="text-warning stars" aria-label={rating + ' out of 5 stars'}>
            {[1,2,3,4,5].map(i => <i key={i} className={'bi bi-star' + (rating >= i ? '-fill' : rating > i-1 ? '-half' : '')} />)}
          </span> ({reviews})
        </div>
        <div className="mt-auto d-flex align-items-center justify-content-between flex-wrap">
          <div><strong className="fs-5">{money(price)}</strong> {oldPrice && <del className="small text-secondary">{money(oldPrice)}</del>}</div>
          <button className="btn btn-primary btn-sm" disabled={busy || full} onClick={onAdd} aria-label={'Add ' + name + ' to cart'}>
            <i className="bi bi-cart-plus" /> {full ? 'Max 10' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  )
}
