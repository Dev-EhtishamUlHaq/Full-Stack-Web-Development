const http = require('http');
const apiController = require('./controllers/apiController');
const { initDatabase } = require('./config/database');

const PORT = 3000;

const start = async () => {
    await initDatabase();
    console.log('Connected to PostgreSQL');

    const server = http.createServer(apiController.handleRequest);
    server.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
};

start().catch(error => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
});
