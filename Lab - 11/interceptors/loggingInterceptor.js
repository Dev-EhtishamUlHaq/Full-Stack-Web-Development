// Wraps the route handler: logs the request before, and status + duration after.
// Also exposes the duration in the X-Response-Time header.
class LoggingInterceptor {
    async intercept(context, next) {
        const req = context.getRequest();
        const res = context.getResponse();
        const started = process.hrtime.bigint();

        console.log(`[${req.id}] --> ${req.method} ${req.url}`);

        const finish = status => {
            const duration = Number(process.hrtime.bigint() - started) / 1e6;
            if (!res.headersSent) res.setHeader('X-Response-Time', `${duration.toFixed(1)}ms`);
            console.log(`[${req.id}] <-- ${req.method} ${req.url} ${status} ${duration.toFixed(1)}ms`);
        };

        try {
            const result = await next.handle();
            finish(context.getRoute().status || 200);
            return result;
        } catch (error) {
            finish(error.status || 500);
            throw error;
        }
    }
}

module.exports = LoggingInterceptor;
