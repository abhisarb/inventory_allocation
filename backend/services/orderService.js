const db = require('../database/connection');
const productRepository = require('../repositories/productRepository');
const orderRepository = require('../repositories/orderRepository');
const Order = require('../models/order');

class OrderService {
    async createOrder(orderData) {
        Order.validate(orderData);

        try {
            await db.beginTransaction();

            const product = await productRepository.findByIdWithLock(orderData.productId);

            if (!product) {
                await db.rollback();
                return {
                    success: false,
                    message: 'Product not found',
                    orderId: null
                };
            }

            if (product.stock < orderData.quantity) {
                const failedOrderId = await orderRepository.create({
                    productId: orderData.productId,
                    quantity: orderData.quantity,
                    status: Order.STATUS.FAILED
                });

                await db.commit();

                return {
                    success: false,
                    message: `Insufficient stock. Available: ${product.stock}, Requested: ${orderData.quantity}`,
                    orderId: failedOrderId
                };
            }

            const newStock = product.stock - orderData.quantity;

            if (newStock < 0) {
                await db.rollback();
                return {
                    success: false,
                    message: 'Cannot have negative stock',
                    orderId: null
                };
            }

            await productRepository.updateStock(product.id, newStock);

            const orderId = await orderRepository.create({
                productId: orderData.productId,
                quantity: orderData.quantity,
                status: Order.STATUS.SUCCESS
            });

            await db.commit();

            return {
                success: true,
                message: 'Order created successfully',
                orderId: orderId,
                remainingStock: newStock
            };

        } catch (error) {
            await db.rollback();

            throw new Error(`Order creation failed: ${error.message}`);
        }
    }
}

module.exports = new OrderService();
