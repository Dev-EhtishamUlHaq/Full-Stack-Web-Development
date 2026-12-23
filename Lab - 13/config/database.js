const { Pool } = require('pg');
const products = require('../frontend/products.json');

// Connection settings come from environment variables, with local defaults.
const pool = new Pool({
    connectionTimeoutMillis: 3000,
    options: '-c search_path=lab12',
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT) || 5432,
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
    database: process.env.PGDATABASE || 'ecommerce'
});

const query = (text, params) => pool.query(text, params);

// Creates the tables if they do not exist yet.
const initDatabase = async () => {
    // Earlier labs use the public schema in the same database.
    await query('CREATE SCHEMA IF NOT EXISTS lab12');
    await query(`
        CREATE TABLE IF NOT EXISTS products (
            id          SERIAL PRIMARY KEY,
            data        JSONB NOT NULL,
            created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    await query(`
        INSERT INTO products (data)
        SELECT product - 'id' FROM jsonb_array_elements($1::jsonb) AS product
        WHERE NOT EXISTS (SELECT 1 FROM products)
    `, [JSON.stringify(products)]);

    await query(`
        CREATE TABLE IF NOT EXISTS cart (
            id          SERIAL PRIMARY KEY,
            cart_id     UUID NOT NULL,
            product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
            qty         INTEGER NOT NULL CHECK (qty BETWEEN 1 AND 10),
            UNIQUE (cart_id, product_id)
        );
        CREATE TABLE IF NOT EXISTS orders (
            id          SERIAL PRIMARY KEY,
            data        JSONB NOT NULL,
            created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
};

module.exports = { pool, query, initDatabase };
