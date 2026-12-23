// Adds CORS headers and answers preflight (OPTIONS) requests without entering the pipeline.
module.exports = (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-API-Key, X-Request-Id, X-Cart-Id');
    res.setHeader('Access-Control-Expose-Headers', 'X-Request-Id, X-Response-Time');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    next();
};
