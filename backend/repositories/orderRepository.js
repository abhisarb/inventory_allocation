const db = require('../database/connection');
const Order = require('../models/order');

class OrderRepository {
    async create(orderData) {
        Order.validate(orderData);

        const sql = 'INSERT INTO orders (productId, quantity, status) VALUES (?, ?, ?)';
        const result = await db.run(sql, [
            orderData.productId,
            orderData.quantity,
            orderData.status
        ]);

        return result.lastID;
    }

    async findById(id) {
        const sql = 'SELECT * FROM orders WHERE id = ?';
        const row = await db.get(sql, [id]);

        if (!row) {
            return null;
        }

        return new Order(row.id, row.productId, row.quantity, row.status);
    }

    async getAll() {
        const sql = 'SELECT * FROM orders ORDER BY createdAt DESC';
        const rows = await db.all(sql);

        return rows.map(row => new Order(row.id, row.productId, row.quantity, row.status));
    }
}

module.exports = new OrderRepository();
