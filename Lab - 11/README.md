# Lab 11 — ShopNest with React

Run `npm ci` and `npm run dev` from this directory. Open the local URL printed by Vite. Use `npm run build` to build all six pages in `frontend/dist`.

- `frontend/Catalog.jsx` uses `useState` for search, category, sort order and quick view.
- `frontend/Product.jsx` renders reusable product cards and thumbnails.
- `frontend/main.jsx` owns the cart, coupon and delivery state. React portals render the interactive sections inside the original Bootstrap pages.
- `frontend/Cart.jsx` shares cart items and totals between the drawer, cart and checkout.

The demo starts with four items. Cart changes persist in local storage. Checkout simulates an order in the browser. The copied Lab 10 PostgreSQL API still runs separately with `npm start` and is optional for this exercise.
