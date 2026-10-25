const http = require('http');

let students = [];
let teachers = [];
let attendance = [];
let marks = [];

const getRequestBody = (req) => {
    return new Promise((resolve) => {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (e) {
                resolve({});
            }
        });
    });
};

const sendResponse = (res, statusCode, data) => {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
};

const server = http.createServer(async (req, res) => {
    const method = req.method;
    const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
    const pathParts = parsedUrl.pathname.split('/').filter(part => part !== '');

    if (pathParts[0] !== 'api' || pathParts.length < 2) {
        return sendResponse(res, 404, { message: "Route not found" });
    }

    const moduleName = pathParts[1];
    const id = pathParts[2];

    let database;
    if (moduleName === 'students') database = students;
    else if (moduleName === 'teachers') database = teachers;
    else if (moduleName === 'attendance') database = attendance;
    else if (moduleName === 'marks') database = marks;
    else return sendResponse(res, 404, { message: "Invalid Module" });

    if (method === 'POST' && !id) {
        const body = await getRequestBody(req);
        const newItem = { id: Date.now().toString(), ...body };
        database.push(newItem);
        return sendResponse(res, 201, { message: "Created", data: newItem });
    }

    if (method === 'GET' && !id) {
        return sendResponse(res, 200, database);
    }

    if (method === 'GET' && id) {
        const item = database.find(i => i.id === id);
        if (!item) return sendResponse(res, 404, { message: "Not found" });
        return sendResponse(res, 200, item);
    }

    if (method === 'PUT' && id) {
        const index = database.findIndex(i => i.id === id);
        if (index === -1) return sendResponse(res, 404, { message: "Not found" });
        const body = await getRequestBody(req);
        database[index] = { ...database[index], ...body, id: id };
        return sendResponse(res, 200, { message: "Updated", data: database[index] });
    }

    if (method === 'DELETE' && id) {
        const index = database.findIndex(i => i.id === id);
        if (index === -1) return sendResponse(res, 404, { message: "Not found" });
        const deleted = database.splice(index, 1);
        return sendResponse(res, 200, { message: "Deleted", data: deleted[0] });
    }

    return sendResponse(res, 400, { message: "Invalid Request" });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});