const orderService = require('../services/orderService');

class OrderController {
    async createOrder(req, res) {
        try {
            const { productId, quantity } = req.body;

            if (!productId || !quantity) {
                return res.status(400).json({
                    success: false,
                    message: 'productId and quantity are required'
                });
            }

            if (typeof productId !== 'number' || typeof quantity !== 'number') {
                return res.status(400).json({
                    success: false,
                    message: 'productId and quantity must be numbers'
                });
            }

            if (quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'quantity must be greater than 0'
                });
            }

            const result = await orderService.createOrder({ productId, quantity });

            if (result.success) {
                return res.status(201).json(result);
            } else {
                return res.status(400).json(result);
            }

        } catch (error) {
            console.error('Order creation error:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
}

module.exports = new OrderController();
