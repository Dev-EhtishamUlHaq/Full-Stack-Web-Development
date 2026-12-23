const productService = require('../services/productService');
const cartService = require('../services/cartService');
const { placeOrder } = require('../services/orderService');

const { RequestPipeline } = require('../common/requestPipeline');
const { BadRequestException, NotFoundException } = require('../common/exceptions');

const requestIdMiddleware = require('../middleware/requestIdMiddleware');
const corsMiddleware = require('../middleware/corsMiddleware');
const bodyParserMiddleware = require('../middleware/bodyParserMiddleware');
const RateLimitGuard = require('../guards/rateLimitGuard');
const ApiKeyGuard = require('../guards/apiKeyGuard');
const LoggingInterceptor = require('../interceptors/loggingInterceptor');
const ValidationPipe = require('../pipes/validationPipe');
const ParseIdPipe = require('../pipes/parseIdPipe');
const HttpExceptionFilter = require('../filters/httpExceptionFilter');
const AllExceptionsFilter = require('../filters/allExceptionsFilter');

// ---- Route-level components -------------------------------------------------
const apiKeyGuard = new ApiKeyGuard();
const idParam = { type: 'param', name: 'id', pipes: [new ParseIdPipe()] };
const bodyParam = { type: 'body' };

// ---- Routes: /api/:module and /api/:module/:id ------------------------------
const routeTable = [
    {
        method: 'POST',
        hasId: false,
        status: 201,
        guards: [apiKeyGuard],
        params: [bodyParam],
        handler: async (service, body) => ({ message: 'Created', data: await service.create(body) })
    },
    {
        method: 'GET',
        hasId: false,
        params: [],
        handler: service => service.getAll()
    },
    {
        method: 'GET',
        hasId: true,
        params: [idParam],
        handler: async (service, id) => {
            const item = await service.getById(id);
            if (!item) throw new NotFoundException('Not found');
            return item;
        }
    },
    {
        method: 'PUT',
        hasId: true,
        guards: [apiKeyGuard],
        params: [idParam, bodyParam],
        handler: async (service, id, body) => {
            const item = await service.update(id, body);
            if (!item) throw new NotFoundException('Not found');
            return { message: 'Updated', data: item };
        }
    },
    {
        method: 'DELETE',
        hasId: true,
        guards: [apiKeyGuard],
        params: [idParam],
        handler: async (service, id) => {
            const item = await service.delete(id);
            if (!item) throw new NotFoundException('Not found');
            return { message: 'Deleted', data: item };
        }
    }
];

const resolveRoute = req => {
    let pathParts;

    try {
        pathParts = new URL(req.url, 'http://localhost').pathname
            .split('/')
            .filter(part => part !== '');
    } catch (error) {
        throw new BadRequestException('Invalid URL');
    }

    if (pathParts[0] !== 'api' || pathParts.length < 2 || pathParts.length > 3) {
        throw new NotFoundException('Route not found');
    }

    const resource = pathParts[1];
    const hasId = Boolean(pathParts[2]);
    let service = productService;
    if (resource === 'cart' || resource === 'orders') {
        const cartId = req.headers['x-cart-id'];
        if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(cartId)) {
            throw new BadRequestException('A valid X-Cart-Id is required.');
        }
        if (resource === 'orders') {
            if (hasId || req.method !== 'POST') throw new NotFoundException('Route not found');
            service = { create: body => placeOrder(cartId, body) };
        } else {
            service = cartService(cartId);
            if (!hasId && req.method === 'DELETE') {
                return {
                    params: [], guards: [apiKeyGuard],
                    handler: async () => {
                        await service.clear();
                        return { message: 'Cart cleared' };
                    }
                };
            }
        }
    } else if (resource !== 'products') {
        throw new NotFoundException('Invalid Module');
    } else if (process.env.READ_ONLY_CATALOG === 'true' && req.method !== 'GET') {
        throw new NotFoundException('Route not found');
    }

    const entry = routeTable.find(route => route.method === req.method && route.hasId === hasId);

    if (!entry) throw new BadRequestException('Invalid Request');

    return {
        status: entry.status || 200,
        params: entry.params,
        guards: entry.guards || [],
        interceptors: entry.interceptors || [],
        pipes: entry.pipes || [],
        filters: entry.filters || [],
        paramValues: { id: pathParts[2] },
        handler: (...args) => entry.handler(service, ...args)
    };
};

// ---- Pipeline setup ---------------------------------------------------------
const pipeline = new RequestPipeline({
    resolveRoute,
    global: {
        middleware: [requestIdMiddleware, corsMiddleware, bodyParserMiddleware],
        interceptors: [new LoggingInterceptor()],
        pipes: [new ValidationPipe()],
        filters: [new HttpExceptionFilter(), new AllExceptionsFilter()]
    },
    controller: {
        guards: [new RateLimitGuard()]
    }
});

const handleRequest = (req, res) => pipeline.handle(req, res);

module.exports = { handleRequest };
