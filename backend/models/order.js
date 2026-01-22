class Order {
    constructor(id, productId, quantity, status) {
        this.id = id;
        this.productId = productId;
        this.quantity = quantity;
        this.status = status;
    }

    static STATUS = {
        SUCCESS: 'success',
        FAILED: 'failed'
    };

    static validate(data) {
        if (!data.productId || typeof data.productId !== 'number') {
            throw new Error('Product ID is required and must be a number');
        }
        if (!data.quantity || typeof data.quantity !== 'number' || data.quantity <= 0) {
            throw new Error('Quantity must be a positive number');
        }
        return true;
    }
}

module.exports = Order;
