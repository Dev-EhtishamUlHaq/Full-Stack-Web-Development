const { query } = require('../config/database');

const columns = 'id::text, product_id::text AS "productId", qty';

// Every read and write is scoped to one guest cart, including lookups by row ID.
module.exports = cartId => ({
    async findAll() {
        const result = await query(`SELECT ${columns} FROM cart WHERE cart_id = $1 ORDER BY id`, [cartId]);
        return result.rows;
    },
    async findById(id) {
        const result = await query(`SELECT ${columns} FROM cart WHERE cart_id = $1 AND id = $2`, [cartId, id]);
        return result.rows[0];
    },
    async create(productId, qty) {
        const result = await query(`
            INSERT INTO cart (cart_id, product_id, qty)
            SELECT $1, id, $3 FROM products WHERE id = $2
            ON CONFLICT (cart_id, product_id) DO UPDATE SET qty = EXCLUDED.qty
            RETURNING ${columns}
        `, [cartId, productId, qty]);
        return result.rows[0];
    },
    async updateById(id, qty) {
        const result = await query(`
            UPDATE cart SET qty = $3 WHERE cart_id = $1 AND id = $2 RETURNING ${columns}
        `, [cartId, id, qty]);
        return result.rows[0];
    },
    async deleteById(id) {
        const result = await query(`
            DELETE FROM cart WHERE cart_id = $1 AND id = $2 RETURNING ${columns}
        `, [cartId, id]);
        return result.rows[0];
    },
    async clear() {
        await query('DELETE FROM cart WHERE cart_id = $1', [cartId]);
    }
});
