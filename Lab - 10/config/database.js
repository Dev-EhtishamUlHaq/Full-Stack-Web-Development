const { Pool } = require('pg');

// Connection settings come from environment variables, with local defaults.
const pool = new Pool({
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT) || 5432,
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
    database: process.env.PGDATABASE || 'ecommerce'
});

const query = (text, params) => pool.query(text, params);

// Creates the tables if they do not exist yet.
const initDatabase = async () => {
    await query(`
        CREATE TABLE IF NOT EXISTS products (
            id          SERIAL PRIMARY KEY,
            data        JSONB NOT NULL,
            created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS cart (
            id          SERIAL PRIMARY KEY,
            data        JSONB NOT NULL,
            created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
};

module.exports = { pool, query, initDatabase };
