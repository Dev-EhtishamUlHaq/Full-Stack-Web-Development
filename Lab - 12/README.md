# Lab 12 — ShopNest with Axios

Use Node.js 22.12+ and a running PostgreSQL server. Create the database `ecommerce` if needed. The local connection defaults are in `config/database.js`. Override them with `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE` as needed. The database user needs permission to create the `lab12` schema.

1. Run `npm ci` once from the Lab 12 folder.
2. Run `npm start` to start the API at http://127.0.0.1:3012.
3. In a second terminal in the same folder, run `npm run dev` and open the address printed by Vite, usually http://127.0.0.1:5173.

The API creates its tables and seeds an empty catalog from `frontend/products.json`. Earlier labs keep their own tables in the public schema. If you change `PORT`, set it in both terminals. Leave `API_KEY` unset for this local demo. The browser does not carry a server secret.

## Frontend and backend

React calls `frontend/api.js`, which uses an Axios instance with base URL `/api`. Vite forwards requests under `/api/` to the Node server. For a deployed build, route that path to the API on the same origin.

| Request | Purpose |
| --- | --- |
| GET /api/products | Load the catalog with prices in cents |
| GET /api/cart | Read this browser's cart |
| POST /api/cart | Add a product with `productId` and `qty` |
| PUT /api/cart/:id | Change a cart row's quantity from 1 to 10 |
| DELETE /api/cart/:id | Remove a cart row |
| DELETE /api/cart | Clear the guest cart |
| POST /api/orders | Check the cart, calculate the total and save a demo order |

Cart and order calls carry a random guest UUID in `X-Cart-Id`. Local storage keeps this identifier and the coupon. PostgreSQL stores the cart rows. The API checks product IDs, prices and quantities again at checkout. It saves the order and clears the cart in one transaction. Contact and card details stay in the browser. No payment is processed. Login and signup are outside this guest shopping flow.

## Checks

Run `npm test` with PostgreSQL running to check cart isolation, quantity validation and rollback after a stale checkout. Run `npm run build` to build the six pages in `frontend/dist`.
