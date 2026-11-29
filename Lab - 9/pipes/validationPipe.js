const { BadRequestException } = require('../common/exceptions');

// Validates the request body (only arguments of type "body").
class ValidationPipe {
    transform(value, metadata) {
        if (metadata.type !== 'body') return value;

        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
            throw new BadRequestException('Request body must be a JSON object');
        }

        if (Object.keys(value).length === 0) {
            throw new BadRequestException('Request body must not be empty');
        }

        return value;
    }
}

module.exports = ValidationPipe;
