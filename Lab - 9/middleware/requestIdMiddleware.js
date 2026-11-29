const crypto = require('crypto');

// Gives every request an id (reuses a sane incoming X-Request-Id) and echoes it back.
module.exports = (req, res, next) => {
    const incoming = req.headers['x-request-id'];
    const valid = typeof incoming === 'string' && /^[\w-]{1,64}$/.test(incoming);

    req.id = valid ? incoming : crypto.randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
};
