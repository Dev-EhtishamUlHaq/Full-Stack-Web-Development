const { TooManyRequestsException } = require('../common/exceptions');

// Limits how many requests one client (IP) can make inside a time window.
class RateLimitGuard {
    constructor({ limit = 100, windowMs = 60 * 1000 } = {}) {
        this.limit = limit;
        this.windowMs = windowMs;
        this.clients = new Map();
    }

    canActivate(context) {
        const req = context.getRequest();
        const res = context.getResponse();
        const key = req.socket.remoteAddress || 'unknown';
        const now = Date.now();

        let entry = this.clients.get(key);
        if (!entry || entry.resetAt <= now) {
            this.removeExpired(now);
            entry = { count: 0, resetAt: now + this.windowMs };
            this.clients.set(key, entry);
        }

        entry.count += 1;

        res.setHeader('X-RateLimit-Limit', this.limit);
        res.setHeader('X-RateLimit-Remaining', Math.max(this.limit - entry.count, 0));

        if (entry.count > this.limit) {
            res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
            throw new TooManyRequestsException();
        }

        return true;
    }

    removeExpired(now) {
        if (this.clients.size < 1000) return;

        for (const [key, entry] of this.clients) {
            if (entry.resetAt <= now) this.clients.delete(key);
        }
    }
}

module.exports = RateLimitGuard;
