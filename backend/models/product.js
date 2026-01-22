class Product {
    constructor(id, name, stock) {
        this.id = id;
        this.name = name;
        this.stock = stock;
    }

    static validate(data) {
        if (!data.name || typeof data.name !== 'string') {
            throw new Error('Product name is required and must be a string');
        }
        if (typeof data.stock !== 'number' || data.stock < 0) {
            throw new Error('Product stock must be a non-negative number');
        }
        return true;
    }
}

module.exports = Product;
