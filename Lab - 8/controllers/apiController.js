const productService = require('../services/productService');
const cartService = require('../services/cartService');

const services = {
    products: productService,
    cart: cartService
};

const getRequestBody = req => new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });
    req.on('end', () => {
        try {
            const data = body ? JSON.parse(body) : {};

            if (data === null || typeof data !== 'object' || Array.isArray(data)) {
                const error = new Error('Request body must be a JSON object');
                error.statusCode = 400;
                reject(error);
                return;
            }

            resolve(data);
        } catch (error) {
            error.statusCode = 400;
            reject(error);
        }
    });
    req.on('error', reject);
});

const sendResponse = (res, statusCode, data) => {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
};

const handleRequest = async (req, res) => {
    try {
        const method = req.method;
        const pathParts = new URL(req.url, 'http://localhost').pathname
            .split('/')
            .filter(part => part !== '');

        if (pathParts[0] !== 'api' || pathParts.length < 2 || pathParts.length > 3) {
            return sendResponse(res, 404, { message: 'Route not found' });
        }

        if (!Object.prototype.hasOwnProperty.call(services, pathParts[1])) {
            return sendResponse(res, 404, { message: 'Invalid Module' });
        }

        const service = services[pathParts[1]];
        const id = pathParts[2] ? decodeURIComponent(pathParts[2]) : undefined;

        if (method === 'POST' && !id) {
            const item = service.create(await getRequestBody(req));
            return sendResponse(res, 201, { message: 'Created', data: item });
        }

        if (method === 'GET' && !id) {
            return sendResponse(res, 200, service.getAll());
        }

        if (method === 'GET' && id) {
            const item = service.getById(id);
            if (!item) return sendResponse(res, 404, { message: 'Not found' });
            return sendResponse(res, 200, item);
        }

        if (method === 'PUT' && id) {
            const item = service.update(id, await getRequestBody(req));
            if (!item) return sendResponse(res, 404, { message: 'Not found' });
            return sendResponse(res, 200, { message: 'Updated', data: item });
        }

        if (method === 'DELETE' && id) {
            const item = service.delete(id);
            if (!item) return sendResponse(res, 404, { message: 'Not found' });
            return sendResponse(res, 200, { message: 'Deleted', data: item });
        }

        return sendResponse(res, 400, { message: 'Invalid Request' });
    } catch (error) {
        if (res.headersSent) {
            res.destroy(error);
            return;
        }

        if (error.statusCode === 400) {
            return sendResponse(res, 400, { message: error.message });
        }

        if (error instanceof URIError) {
            return sendResponse(res, 400, { message: 'Invalid URL encoding' });
        }

        console.error('API request failed:', error);
        return sendResponse(res, 500, { message: 'Internal server error' });
    }
};

module.exports = { handleRequest };
