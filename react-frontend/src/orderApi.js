import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000';

export const createOrder = async (productId, quantity) => {
    try {
        const response = await axios.post(`${API_BASE_URL}/order`, {
            productId,
            quantity
        });
        return response.data;
    } catch (error) {
        if (error.response) {
            return error.response.data;
        }
        throw new Error('Network error. Please ensure the backend server is running.');
    }
};
