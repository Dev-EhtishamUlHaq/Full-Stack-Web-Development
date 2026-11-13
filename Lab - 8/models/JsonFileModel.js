const fs = require('fs');
const path = require('path');

class JsonFileModel {
    constructor(fileName) {
        this.filePath = path.join(__dirname, '..', fileName);

        if (!fs.existsSync(this.filePath)) {
            fs.writeFileSync(this.filePath, '[]');
        }
    }

    findAll() {
        const items = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));

        if (!Array.isArray(items)) {
            throw new TypeError(`Data file must contain an array: ${this.filePath}`);
        }

        return items;
    }

    findById(id) {
        return this.findAll().find(item => item.id === id) || null;
    }

    create(data) {
        const items = this.findAll();
        let id = Date.now().toString();

        while (items.some(item => item.id === id)) {
            id = (Number(id) + 1).toString();
        }

        const item = { ...data, id };
        items.push(item);
        this.save(items);
        return item;
    }

    updateById(id, data) {
        const items = this.findAll();
        const index = items.findIndex(item => item.id === id);

        if (index === -1) return null;

        items[index] = { ...items[index], ...data, id };
        this.save(items);
        return items[index];
    }

    deleteById(id) {
        const items = this.findAll();
        const index = items.findIndex(item => item.id === id);

        if (index === -1) return null;

        const [deleted] = items.splice(index, 1);
        this.save(items);
        return deleted;
    }

    save(items) {
        fs.writeFileSync(this.filePath, JSON.stringify(items, null, 2));
    }
}

module.exports = JsonFileModel;
