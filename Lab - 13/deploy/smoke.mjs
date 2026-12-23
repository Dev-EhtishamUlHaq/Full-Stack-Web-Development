import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const origin = process.argv[2] || 'http://127.0.0.1:8080';

async function request(path, status = 200, options = {}) {
    const response = await fetch(new URL(path, origin), {
        signal: AbortSignal.timeout(10000),
        ...options
    });
    const body = await response.text();
    assert.equal(response.status, status, `${path}: ${body}`);
    return response.headers.get('content-type')?.includes('application/json') ? JSON.parse(body) : body;
}

const storefront = await request('/');
assert.match(storefront, /ShopNest/i);
const script = storefront.match(/<script[^>]+src="(\/assets\/[^"]+\.js)"/);
assert.ok(script, 'The storefront should reference a built JavaScript asset');
assert.ok((await request(script[1])).length > 0);
assert.match(await request('/checkout.html'), /checkout/i);
assert.deepEqual(await request('/api/health'), { status: 'ok' });

const [product] = await request('/api/products');
assert.ok(product?.id && Number.isInteger(product.price), 'The catalog should contain a seeded product');
await request('/api/products', 404, { method: 'POST' });

const headers = { 'X-Cart-Id': randomUUID(), 'Content-Type': 'application/json' };
const other = { headers: { 'X-Cart-Id': randomUUID() } };
const cart = { headers };
await request('/api/cart', 201, {
    ...cart, method: 'POST', body: JSON.stringify({ productId: product.id, qty: 2 })
});
assert.equal((await request('/api/cart', 200, cart))[0].qty, 2);
assert.deepEqual(await request('/api/cart', 200, other), []);

function checkout(quantity) {
    return {
        ...cart,
        method: 'POST',
        body: JSON.stringify({
            shipping: 'standard',
            items: [{ id: product.id, price: product.price, quantity }]
        })
    };
}

await request('/api/orders', 409, checkout(1));
assert.equal((await request('/api/cart', 200, cart))[0].qty, 2);
const { data: order } = await request('/api/orders', 201, checkout(2));
assert.ok(Number.isSafeInteger(order.id) && order.id > 0);
assert.ok(Number.isSafeInteger(order.total) && order.total >= product.price * 2);
assert.deepEqual(await request('/api/cart', 200, cart), []);

console.error('Storefront, API, guest cart isolation, stale checkout, and completed checkout passed.');
console.log(order.id);
