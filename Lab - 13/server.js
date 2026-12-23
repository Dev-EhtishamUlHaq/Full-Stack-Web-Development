const http = require('http');
const apiController = require('./controllers/apiController');
const { initDatabase, query } = require('./config/database');
const { sendJson } = require('./common/http');

const PORT = Number(process.env.PORT) || 3012;
const HOST = process.env.HOST || '127.0.0.1';

const handleRequest = async (req, res) => {
    if (req.method === 'GET' && req.url === '/api/health') {
        try {
            await query('SELECT 1');
            sendJson(res, 200, { status: 'ok' });
        } catch {
            sendJson(res, 503, { status: 'unavailable' });
        }
        return;
    }
    return apiController.handleRequest(req, res);
};

const start = async () => {
    await initDatabase();
    console.log('Connected to PostgreSQL');

    const server = http.createServer(handleRequest);
    server.listen(PORT, HOST, () => {
        console.log(`Server listening on ${HOST}:${PORT}`);
    });
};

start().catch(error => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
});
