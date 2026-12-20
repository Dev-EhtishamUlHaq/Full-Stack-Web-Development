const http = require('http');
const apiController = require('./controllers/apiController');
const { initDatabase } = require('./config/database');

const PORT = Number(process.env.PORT) || 3012;

const start = async () => {
    await initDatabase();
    console.log('Connected to PostgreSQL');

    const server = http.createServer(apiController.handleRequest);
    server.listen(PORT, '127.0.0.1', () => {
        console.log(`Server running on http://127.0.0.1:${PORT}`);
    });
};

start().catch(error => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
});
