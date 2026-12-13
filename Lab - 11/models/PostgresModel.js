const { query } = require('../config/database');

// Generic model backed by a PostgreSQL table with columns (id, data JSONB, created_at, updated_at).
// Replaces the JsonFileModel used in Lab 9. Every method is async and returns plain objects.
class PostgresModel {
    constructor(tableName) {
        this.table = tableName;
    }

    toItem(row) {
        return { ...row.data, id: String(row.id) };
    }

    // Ids are SERIAL integers; anything else simply cannot match a row.
    parseId(id) {
        return /^\d{1,9}$/.test(id) ? Number(id) : null;
    }

    async findAll() {
        const { rows } = await query(`SELECT id, data FROM ${this.table} ORDER BY id`);
        return rows.map(row => this.toItem(row));
    }

    async findById(id) {
        const key = this.parseId(id);
        if (key === null) return null;

        const { rows } = await query(`SELECT id, data FROM ${this.table} WHERE id = $1`, [key]);
        return rows[0] ? this.toItem(rows[0]) : null;
    }

    async create(data) {
        const { id, ...fields } = data;
        const { rows } = await query(
            `INSERT INTO ${this.table} (data) VALUES ($1) RETURNING id, data`,
            [fields]
        );
        return this.toItem(rows[0]);
    }

    async updateById(id, data) {
        const key = this.parseId(id);
        if (key === null) return null;

        const { id: ignored, ...fields } = data;
        const { rows } = await query(
            `UPDATE ${this.table}
                SET data = data || $2::jsonb, updated_at = NOW()
              WHERE id = $1
          RETURNING id, data`,
            [key, fields]
        );
        return rows[0] ? this.toItem(rows[0]) : null;
    }

    async deleteById(id) {
        const key = this.parseId(id);
        if (key === null) return null;

        const { rows } = await query(
            `DELETE FROM ${this.table} WHERE id = $1 RETURNING id, data`,
            [key]
        );
        return rows[0] ? this.toItem(rows[0]) : null;
    }
}

module.exports = PostgresModel;
