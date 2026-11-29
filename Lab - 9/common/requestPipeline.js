const { sendJson } = require('./http');
const { ForbiddenException } = require('./exceptions');

/*
 * Request pipeline (the NestJS request lifecycle).
 *
 *   Incoming request
 *     1. Middleware            (global)
 *     2. Route resolution      (router -> route descriptor, throws 404/400)
 *     3. Guards                (global -> controller -> route)   canActivate()
 *     4. Interceptors (before) (global -> controller -> route)   intercept()
 *     5. Pipes                 (global -> controller -> route -> param)  transform()
 *     6. Route handler         (-> service -> model)
 *     7. Interceptors (after)  (route -> controller -> global)
 *     8. Exception filters     (route -> controller -> global), only when something throws
 *     Response
 *
 * Priority inside a "filters" list: the first filter that matches the exception wins,
 * so list specific filters first and the catch-all filter last.
 */

class ExecutionContext {
    constructor(req, res) {
        this.req = req;
        this.res = res;
        this.route = null;
    }

    getRequest() {
        return this.req;
    }

    getResponse() {
        return this.res;
    }

    getRoute() {
        return this.route;
    }

    setRoute(route) {
        this.route = route;
    }
}

class RequestPipeline {
    constructor({ resolveRoute, global = {}, controller = {} }) {
        this.resolveRoute = resolveRoute;
        this.global = this.normalize(global);
        this.controller = this.normalize(controller);
    }

    normalize(components) {
        return {
            middleware: components.middleware || [],
            guards: components.guards || [],
            interceptors: components.interceptors || [],
            pipes: components.pipes || [],
            filters: components.filters || []
        };
    }

    // Components of one kind in execution order: global -> controller -> route
    collect(kind, route) {
        return [
            ...this.global[kind],
            ...this.controller[kind],
            ...((route && route[kind]) || [])
        ];
    }

    async handle(req, res) {
        const context = new ExecutionContext(req, res);

        try {
            // 1. Middleware
            const proceed = await this.runMiddleware(req, res);
            if (!proceed) return; // a middleware already answered (e.g. CORS preflight)

            // 2. Route resolution
            const route = this.resolveRoute(req);
            context.setRoute(route);

            // 3. Guards
            await this.runGuards(context);

            // 4. Interceptors (before) -> 5. Pipes -> 6. Handler -> 7. Interceptors (after)
            const result = await this.runInterceptors(context, () => this.invokeHandler(context));

            sendJson(res, route.status || 200, result);
        } catch (exception) {
            // 8. Exception filters
            await this.runExceptionFilters(exception, context);
        }
    }

    runMiddleware(req, res) {
        const stack = this.global.middleware;

        return new Promise((resolve, reject) => {
            let index = 0;

            // Chain stops (resolves false) when a middleware ends the response itself.
            res.once('close', () => resolve(false));

            const next = error => {
                if (error) return reject(error);

                const middleware = stack[index++];
                if (!middleware) return resolve(true);

                Promise.resolve()
                    .then(() => middleware(req, res, next))
                    .catch(reject);
            };

            next();
        });
    }

    async runGuards(context) {
        for (const guard of this.collect('guards', context.getRoute())) {
            const allowed = await guard.canActivate(context);
            if (!allowed) throw new ForbiddenException();
        }
    }

    runInterceptors(context, terminal) {
        const interceptors = this.collect('interceptors', context.getRoute());

        const dispatch = async index => {
            if (index === interceptors.length) return terminal();
            return interceptors[index].intercept(context, {
                handle: () => dispatch(index + 1)
            });
        };

        return dispatch(0);
    }

    async invokeHandler(context) {
        const route = context.getRoute();
        const args = await this.resolveArguments(context);
        return route.handler(...args);
    }

    // Pipes run on every handler argument: global -> controller -> route -> param
    async resolveArguments(context) {
        const route = context.getRoute();
        const sharedPipes = this.collect('pipes', route);
        const args = [];

        for (const param of route.params) {
            let value = this.extractValue(context, param);
            const metadata = { type: param.type, data: param.name };

            for (const pipe of [...sharedPipes, ...(param.pipes || [])]) {
                value = await pipe.transform(value, metadata);
            }

            args.push(value);
        }

        return args;
    }

    extractValue(context, param) {
        if (param.type === 'param') return context.getRoute().paramValues[param.name];
        if (param.type === 'body') return context.getRequest().body;
        return undefined;
    }

    async runExceptionFilters(exception, context) {
        const res = context.getResponse();

        if (res.headersSent) {
            res.destroy(exception);
            return;
        }

        const filters = [
            ...((context.getRoute() && context.getRoute().filters) || []),
            ...this.controller.filters,
            ...this.global.filters
        ];

        const filter = filters.find(candidate => {
            const types = candidate.exceptionTypes || [];
            return types.length === 0 || types.some(Type => exception instanceof Type);
        });

        try {
            if (!filter) throw exception;
            await filter.handle(exception, context);
        } catch (error) {
            console.error('API request failed:', error);
            if (!res.headersSent) sendJson(res, 500, { message: 'Internal server error' });
        }
    }
}

module.exports = { RequestPipeline, ExecutionContext };
