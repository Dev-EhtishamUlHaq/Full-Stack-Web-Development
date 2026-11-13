const http = require('http');
const apiController = require('./controllers/apiController');

const server = http.createServer(apiController.handleRequest);

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});