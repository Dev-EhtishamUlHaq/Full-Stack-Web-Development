const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { randomUUID } = require('node:crypto');
const axios = require('axios');
const { handleRequest } = require('../controllers/apiController');
const { initDatabase, pool } = require('../config/database');

test('guest carts are isolated and stale checkout rolls back', async t => {
    const server = http.createServer(handleRequest);
    const cartId = randomUUID();
    t.after(async () => {
        server.close();
        try {
            await pool.query('DELETE FROM cart WHERE cart_id = $1', [cartId]);
        } finally {
            await pool.end();
        }
    });
    await initDatabase();
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

    const guest = id => axios.create({
        baseURL: `http://127.0.0.1:${server.address().port}/api`,
        headers: { 'X-Cart-Id': id, 'X-API-Key': process.env.API_KEY },
        timeout: 5000
    });
    const cart = guest(cartId);
    const other = guest(randomUUID());

    const [product] = (await cart.get('/products')).data;
    const productId = product.id;
    await assert.rejects(cart.post('/cart', { productId, qty: 11 }), { status: 400 });
    const { data: row } = (await cart.post('/cart', { productId, qty: 1 })).data;
    const path = '/cart/' + row.id;
    assert.deepEqual((await other.get('/cart')).data, []);
    await assert.rejects(other.put(path, { qty: 5 }), { status: 404 });
    await assert.rejects(other.delete(path), { status: 404 });

    await cart.put(path, { qty: 2 });
    await assert.rejects(cart.post('/orders', {
        shipping: 'standard',
        items: [{ id: productId, price: product.price, quantity: 1 }]
    }), { status: 409 });
    assert.equal((await cart.get(path)).data.qty, 2);
    await cart.delete(path);
    assert.deepEqual((await cart.get('/cart')).data, []);
});
