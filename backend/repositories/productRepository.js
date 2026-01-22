const db = require('../database/connection');
const Product = require('../models/product');

class ProductRepository {
    async findById(id) {
        const sql = 'SELECT * FROM products WHERE id = ?';
        const row = await db.get(sql, [id]);

        if (!row) {
            return null;
        }

        return new Product(row.id, row.name, row.stock);
    }

    async findByIdWithLock(id) {
        const sql = 'SELECT * FROM products WHERE id = ?';
        const row = await db.get(sql, [id]);

        if (!row) {
            return null;
        }

        return new Product(row.id, row.name, row.stock);
    }

    async updateStock(id, newStock) {
        const sql = 'UPDATE products SET stock = ? WHERE id = ?';
        const result = await db.run(sql, [newStock, id]);

        return result.changes > 0;
    }

    async create(productData) {
        Product.validate(productData);

        const sql = 'INSERT INTO products (name, stock) VALUES (?, ?)';
        const result = await db.run(sql, [productData.name, productData.stock]);

        return result.lastID;
    }

    async getAll() {
        const sql = 'SELECT * FROM products';
        const rows = await db.all(sql);

        return rows.map(row => new Product(row.id, row.name, row.stock));
    }
}

module.exports = new ProductRepository();
