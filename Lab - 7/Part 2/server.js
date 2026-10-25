const http = require('http');
const fs = require('fs');
const path = require('path');

const productsFile = path.join(__dirname, 'products.json');
const cartFile = path.join(__dirname, 'cart.json');

if (!fs.existsSync(productsFile)) fs.writeFileSync(productsFile, '[]');
if (!fs.existsSync(cartFile)) fs.writeFileSync(cartFile, '[]');

const readData = (file) => {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
};

const writeData = (file, data) => {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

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
    const pathParts = req.url.split('?')[0].split('/').filter(part => part !== '');

    if (pathParts[0] !== 'api' || pathParts.length < 2 || pathParts.length > 3) {
        return sendResponse(res, 404, { message: "Route not found" });
    }

    const moduleName = pathParts[1];
    const id = pathParts[2];

    let file;
    if (moduleName === 'products') file = productsFile;
    else if (moduleName === 'cart') file = cartFile;
    else return sendResponse(res, 404, { message: "Invalid Module" });

    let data = readData(file);

    if (method === 'POST' && !id) {
        const body = await getRequestBody(req);
        const item = { id: Date.now().toString(), ...body };
        data.push(item);
        writeData(file, data);
        return sendResponse(res, 201, { message: "Created", data: item });
    }

    if (method === 'GET' && !id) {
        return sendResponse(res, 200, data);
    }

    if (method === 'GET' && id) {
        const item = data.find(item => item.id === id);
        if (!item) return sendResponse(res, 404, { message: "Not found" });
        return sendResponse(res, 200, item);
    }

    if (method === 'PUT' && id) {
        const index = data.findIndex(item => item.id === id);
        if (index === -1) return sendResponse(res, 404, { message: "Not found" });
        const body = await getRequestBody(req);
        data[index] = { ...data[index], ...body, id: id };
        writeData(file, data);
        return sendResponse(res, 200, { message: "Updated", data: data[index] });
    }

    if (method === 'DELETE' && id) {
        const index = data.findIndex(item => item.id === id);
        if (index === -1) return sendResponse(res, 404, { message: "Not found" });
        const deleted = data.splice(index, 1);
        writeData(file, data);
        return sendResponse(res, 200, { message: "Deleted", data: deleted[0] });
    }

    return sendResponse(res, 400, { message: "Invalid Request" });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});