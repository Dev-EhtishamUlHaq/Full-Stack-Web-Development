const { HttpException } = require('../common/exceptions');
const { sendJson } = require('../common/http');

// Handles every HttpException (400, 401, 403, 404, 429, ...).
class HttpExceptionFilter {
    constructor() {
        this.exceptionTypes = [HttpException];
    }

    handle(exception, context) {
        sendJson(context.getResponse(), exception.getStatus(), { message: exception.message });
    }
}

module.exports = HttpExceptionFilter;
