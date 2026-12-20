const { pool } = require('../config/database');
const { HttpException, BadRequestException } = require('../common/exceptions');
const { totals } = require('../frontend/totals.mjs');

async function placeOrder(cartId, { shipping, coupon, items }) {
    if (!['standard', 'express'].includes(shipping) || !Array.isArray(items) || !items.length) {
        throw new BadRequestException('Invalid checkout details.');
    }
    const code = ['SAVE10', 'STUDENT15'].includes(coupon) ? coupon : '';
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        // Claim the cart rows once. A stale checkout or failed insert restores them.
        const { rows } = await client.query(`
            DELETE FROM cart c USING products p
            WHERE c.cart_id = $1 AND c.product_id = p.id
            RETURNING p.id::text, p.data->>'name' AS name, p.data->'price' AS price, c.qty AS quantity
        `, [cartId]);
        const expected = new Map(items.map(item => [item?.id, item]));
        if (rows.length !== items.length || rows.some(row =>
            expected.get(row.id)?.quantity !== row.quantity || expected.get(row.id)?.price !== row.price
        )) {
            throw new HttpException('Your cart changed. Reload to review it before placing the order.', 409);
        }
        const summary = totals(rows, code, shipping === 'express');
        const order = { items: rows, shipping, coupon: code, ...summary };
        const result = await client.query('INSERT INTO orders (data) VALUES ($1) RETURNING id', [order]);
        await client.query('COMMIT');
        return { id: result.rows[0].id, total: summary.total, shipping };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { placeOrder };
