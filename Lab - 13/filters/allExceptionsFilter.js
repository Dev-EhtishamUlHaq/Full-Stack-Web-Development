const { sendJson } = require('../common/http');

// Catch-all: anything that is not an HttpException becomes a 500.
class AllExceptionsFilter {
    constructor() {
        this.exceptionTypes = []; // empty = catches everything
    }

    handle(exception, context) {
        console.error('API request failed:', exception);
        sendJson(context.getResponse(), 500, { message: 'Internal server error' });
    }
}

module.exports = AllExceptionsFilter;
