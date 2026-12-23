import React, { useState } from 'react'
import { Modal } from 'bootstrap'
import { ProductCard, Thumbnail, money } from './Product'

const sorters = {
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
  name: (a, b) => a.name.localeCompare(b.name)
}

export default function Catalog({ products, cart, add, busy }) {
  const categories = ['All', ...new Set(products.map(p => p.category))]
  const [query, setQuery] = useState(new URLSearchParams(location.search).get('q') || '')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('featured')
  const [selected, setSelected] = useState(null)

  const visible = products.filter(product =>
    (category === 'All' || product.category === category) &&
    product.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  if (sorters[sort]) visible.sort(sorters[sort])

  function view(product) {
    setSelected(product)
    Modal.getOrCreateInstance('#productModal').show()
  }

  return (
    <div className="container">
      <span className="text-primary fw-semibold text-uppercase small">Our collection</span>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold">Featured Products</h2>
        <span className="badge text-bg-light border fs-6 fw-normal" aria-live="polite">
          {visible.length} {visible.length === 1 ? 'product' : 'products'}
        </span>
      </div>
      <div className="card border-0 shadow-sm mb-4 p-3">
        <div className="row g-3 align-items-center">
          <div className="col-lg-7 d-flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {categories.map(item => (
              <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)}
                className={'btn btn-outline-primary rounded-pill' + (category === item ? ' active' : '')}>{item}</button>
            ))}
          </div>
          <div className="col-sm-7 col-lg-3">
            <input type="search" className="form-control" placeholder="Search…" aria-label="Filter products"
              value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <div className="col-sm-5 col-lg-2">
            <select className="form-select" aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="featured">Featured</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>
      </div>
      {!visible.length && <p role="status">No products match your search. <button className="btn btn-link"
        onClick={() => { setCategory('All'); setQuery('') }}>Clear filters</button></p>}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 g-4">
        {visible.map(product => (
          <div className="col" key={product.id}>
            <ProductCard product={product} full={cart[product.id]?.qty >= 10} busy={busy}
              onView={() => view(product)} onAdd={() => add(product.id)} />
          </div>
        ))}
      </div>
      <div className="modal fade" id="productModal" tabIndex="-1" aria-labelledby="product-title">
        <div className="modal-dialog modal-dialog-centered">
          {selected && <div className="modal-content">
            <div className="modal-header">
              <h2 className="h5 mb-0" id="product-title">{selected.name}</h2>
              <button className="btn-close" data-bs-dismiss="modal" aria-label="Close" />
            </div>
            <div className="modal-body">
              <Thumbnail product={selected} />
              <p className="mt-3">{selected.category} · {selected.rating}/5 stars · {money(selected.price)}</p>
              <button className="btn btn-primary" disabled={busy || cart[selected.id]?.qty >= 10} data-bs-dismiss="modal"
                onClick={() => add(selected.id, false)}>{cart[selected.id]?.qty >= 10 ? 'Max 10' : 'Add to cart'}</button>
            </div>
          </div>}
        </div>
      </div>
    </div>
  )
}
