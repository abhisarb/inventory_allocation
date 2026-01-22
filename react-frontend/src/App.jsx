import { useState } from 'react';
import { createOrder } from './orderApi';

function App() {
    const [productId, setProductId] = useState('');
    const [quantity, setQuantity] = useState('');
    const [message, setMessage] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);
        setLoading(true);

        try {
            const result = await createOrder(Number(productId), Number(quantity));

            if (result.success) {
                setMessage({
                    type: 'success',
                    text: `${result.message} (Order ID: ${result.orderId}, Remaining Stock: ${result.remainingStock})`
                });
                setProductId('');
                setQuantity('');
            } else {
                setMessage({
                    type: 'error',
                    text: result.message
                });
            }
        } catch (error) {
            setMessage({
                type: 'error',
                text: error.message
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container">
            <h1>📦 Inventory Allocation System</h1>

            <div className="product-info">
                <h3>Available Products:</h3>
                <div className="product-list">
                    <p>1: Laptop (Stock: 10)</p>
                    <p>2: Mouse (Stock: 5)</p>
                    <p>3: Keyboard (Stock: 8)</p>
                    <p>4: Monitor (Stock: 3)</p>
                    <p>5: Headphones (Stock: 15)</p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="productId">Product ID:</label>
                    <input
                        id="productId"
                        type="number"
                        value={productId}
                        onChange={(e) => setProductId(e.target.value)}
                        placeholder="Enter product ID (1-5)"
                        required
                        min="1"
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="quantity">Quantity:</label>
                    <input
                        id="quantity"
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="Enter quantity"
                        required
                        min="1"
                    />
                </div>

                <button type="submit" disabled={loading}>
                    {loading ? 'Placing Order...' : 'Place Order'}
                </button>
            </form>

            {message && (
                <div className={`message ${message.type}`}>
                    {message.text}
                </div>
            )}
        </div>
    );
}

export default App;
