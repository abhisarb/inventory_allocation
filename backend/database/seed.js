const db = require('./connection');

const sampleProducts = [
    { name: 'Laptop', stock: 10 },
    { name: 'Mouse', stock: 5 },
    { name: 'Keyboard', stock: 8 },
    { name: 'Monitor', stock: 3 },
    { name: 'Headphones', stock: 15 }
];

async function seed() {
    try {
        console.log('Seeding database...');

        for (const product of sampleProducts) {
            await db.run(
                'INSERT INTO products (name, stock) VALUES (?, ?)',
                [product.name, product.stock]
            );
            console.log(`Added product: ${product.name} with stock: ${product.stock}`);
        }

        console.log('Database seeded successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error.message);
        process.exit(1);
    }
}

seed();
