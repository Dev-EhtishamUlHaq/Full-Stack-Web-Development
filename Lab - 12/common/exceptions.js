// HTTP exceptions (same idea as @nestjs/common exceptions).
// Throw these anywhere in the pipeline; the exception filters turn them into responses.

class HttpException extends Error {
    constructor(message, status) {
        super(message);
        this.name = this.constructor.name;
        this.status = status;
    }

    getStatus() {
        return this.status;
    }
}

class BadRequestException extends HttpException {
    constructor(message = 'Bad Request') {
        super(message, 400);
    }
}

class UnauthorizedException extends HttpException {
    constructor(message = 'Unauthorized') {
        super(message, 401);
    }
}

class ForbiddenException extends HttpException {
    constructor(message = 'Forbidden resource') {
        super(message, 403);
    }
}

class NotFoundException extends HttpException {
    constructor(message = 'Not Found') {
        super(message, 404);
    }
}

class TooManyRequestsException extends HttpException {
    constructor(message = 'Too many requests') {
        super(message, 429);
    }
}

module.exports = {
    HttpException,
    BadRequestException,
    UnauthorizedException,
    ForbiddenException,
    NotFoundException,
    TooManyRequestsException
};
