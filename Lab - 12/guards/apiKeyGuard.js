const crypto = require('crypto');
const { UnauthorizedException } = require('../common/exceptions');

const digest = value => crypto.createHash('sha256').update(value).digest();

// Protects a route with an API key sent in the X-API-Key header.
// Only active when the API_KEY environment variable is set, so the API stays open by default.
class ApiKeyGuard {
    canActivate(context) {
        const expected = process.env.API_KEY;
        if (!expected) return true;

        const provided = context.getRequest().headers['x-api-key'];

        if (typeof provided !== 'string' || !crypto.timingSafeEqual(digest(provided), digest(expected))) {
            throw new UnauthorizedException('Invalid or missing API key');
        }

        return true;
    }
}

module.exports = ApiKeyGuard;
