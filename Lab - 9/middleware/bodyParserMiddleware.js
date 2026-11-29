const { BadRequestException } = require('../common/exceptions');

const readBody = req => new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
});

// Reads the JSON body of POST/PUT requests into req.body.
// (Checking that it is a proper object is the job of the ValidationPipe.)
module.exports = async (req, res, next) => {
    if (req.method !== 'POST' && req.method !== 'PUT') {
        next();
        return;
    }

    const body = await readBody(req);

    try {
        req.body = body ? JSON.parse(body) : {};
    } catch (error) {
        throw new BadRequestException(error.message);
    }

    next();
};
