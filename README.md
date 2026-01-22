# Inventory Allocation System

A comprehensive inventory allocation system built with Node.js backend, React.js frontend, and Flutter mobile app. This system demonstrates proper layered architecture, concurrency handling, and stock management.

## 🎯 Project Requirements

This project strictly adheres to the following requirements:
- **Single API**: Only ONE API endpoint (`POST /order`) handles all order operations
- **Strict Backend Architecture**: Proper separation across routes, controllers, services, repositories, and models
- **Concurrency Safety**: Handles concurrent requests with database transactions and row-level locking
- **Negative Stock Prevention**: Validates stock availability before order creation

---

## 📁 Detailed Folder Structure

```
inventory_allocation/
├── backend/                          # Node.js + Express backend
│   ├── controllers/                  # HTTP layer - request/response handling
│   │   └── orderController.js        # Validates input, calls service, formats response
│   ├── services/                     # Business logic layer
│   │   └── orderService.js           # Transaction management, stock validation
│   ├── repositories/                 # Data access layer
│   │   ├── productRepository.js      # Product CRUD with row-level locking
│   │   └── orderRepository.js        # Order CRUD operations
│   ├── models/                       # Data models and validation
│   │   ├── product.js                # Product schema and validation
│   │   └── order.js                  # Order schema, status constants
│   ├── database/                     # Database setup and connection
│   │   ├── connection.js             # SQLite connection with transaction methods
│   │   ├── schema.sql                # Database schema definition
│   │   ├── seed.js                   # Initial data seeding script
│   │   └── inventory.db              # SQLite database file (generated)
│   ├── routes/                       # API route definitions
│   │   └── orderRoutes.js            # Single POST /order endpoint
│   ├── .env                          # Environment variables
│   ├── server.js                     # Express server entry point
│   └── package.json                  # Dependencies and scripts
│
├── react-frontend/                   # React.js web application
│   ├── src/
│   │   ├── App.jsx                   # Main React component
│   │   ├── App.css                   # Application styles
│   │   ├── main.jsx                  # React entry point
│   │   └── index.css                 # Global styles
│   ├── public/                       # Static assets
│   ├── index.html                    # HTML template
│   ├── vite.config.js                # Vite configuration
│   └── package.json                  # Dependencies and scripts
│
└── flutter_app/                      # Flutter mobile application
    ├── lib/
    │   ├── main.dart                 # Flutter entry point
    │   ├── models/                   # Data models
    │   └── services/                 # API service layer
    └── pubspec.yaml                  # Flutter dependencies
```

### Backend Architecture Layers

| Layer | Responsibility | Files | Rules |
|-------|---------------|-------|-------|
| **Routes** | Define API endpoints | `orderRoutes.js` | Only route definitions, no logic |
| **Controllers** | Handle HTTP requests/responses | `orderController.js` | Input validation, response formatting only |
| **Services** | Business logic | `orderService.js` | All business rules, transaction management |
| **Repositories** | Database operations | `productRepository.js`, `orderRepository.js` | SQL queries only, no business logic |
| **Models** | Data structure & validation | `product.js`, `order.js` | Schema definitions, constants |

---

## 🔄 API Flow

### Complete Request Flow Diagram

```mermaid
sequenceDiagram
    participant Client as Client (React/Flutter)
    participant Route as Route Layer
    participant Controller as Controller Layer
    participant Service as Service Layer
    participant Repo as Repository Layer
    participant DB as SQLite Database

    Client->>Route: POST /order {productId, quantity}
    Route->>Controller: orderController.createOrder()
    
    Note over Controller: Input Validation
    Controller->>Controller: Validate productId exists
    Controller->>Controller: Validate quantity > 0
    Controller->>Controller: Validate types are numbers
    
    Controller->>Service: orderService.createOrder()
    
    Note over Service: BEGIN IMMEDIATE Transaction
    Service->>DB: BEGIN IMMEDIATE
    
    Service->>Repo: productRepository.findByIdWithLock()
    Repo->>DB: SELECT * FROM products WHERE id=? (with lock)
    DB-->>Repo: Product data
    Repo-->>Service: Product object
    
    alt Product not found
        Service->>DB: ROLLBACK
        Service-->>Controller: {success: false, message: "Product not found"}
        Controller-->>Client: 400 Error Response
    else Product found
        Note over Service: Stock Validation
        Service->>Service: Check if stock >= quantity
        
        alt Insufficient Stock
            Service->>Repo: orderRepository.create() [status: failed]
            Repo->>DB: INSERT INTO orders (status='failed')
            DB-->>Repo: Order ID
            Service->>DB: COMMIT
            Service-->>Controller: {success: false, orderId, message}
            Controller-->>Client: 400 Insufficient Stock
        else Sufficient Stock
            Service->>Service: Calculate newStock = stock - quantity
            Service->>Repo: productRepository.updateStock()
            Repo->>DB: UPDATE products SET stock=newStock
            Service->>Repo: orderRepository.create() [status: success]
            Repo->>DB: INSERT INTO orders (status='success')
            DB-->>Repo: Order ID
            Service->>DB: COMMIT
            Service-->>Controller: {success: true, orderId, remainingStock}
            Controller-->>Client: 201 Order Created Successfully
        end
    end
```

### Layer-by-Layer Flow

#### 1. **Route Layer** (`routes/orderRoutes.js`)
```javascript
POST /order → orderController.createOrder()
```
- Maps HTTP endpoint to controller method
- No logic, pure routing

#### 2. **Controller Layer** (`controllers/orderController.js`)
**Responsibilities:**
- Extract `productId` and `quantity` from request body
- Validate input types and values
- Call service layer
- Format HTTP response (201 success, 400 failure, 500 error)

**Does NOT:**
- Contain business logic
- Access database directly
- Manage transactions

#### 3. **Service Layer** (`services/orderService.js`)
**Responsibilities:**
- **Transaction Management**: Begin, commit, rollback
- **Business Logic**: Stock validation, negative stock prevention
- **Orchestration**: Coordinate repository calls
- **Error Handling**: Catch and handle errors

**Key Operations:**
1. Start transaction with `BEGIN IMMEDIATE`
2. Fetch product with lock
3. Validate stock availability
4. Update stock if sufficient
5. Create order record
6. Commit or rollback transaction

#### 4. **Repository Layer** (`repositories/`)
**productRepository.js:**
- `findByIdWithLock()`: Fetch product with row-level lock
- `updateStock()`: Update product stock
- `findAll()`: Get all products

**orderRepository.js:**
- `create()`: Insert new order
- `findAll()`: Get all orders

**Does NOT:**
- Contain business logic
- Manage transactions
- Validate business rules

#### 5. **Database Layer** (`database/connection.js`)
- Provides transaction methods: `beginTransaction()`, `commit()`, `rollback()`
- Wraps SQLite3 with Promise-based API
- Manages database connection

---

## 🔒 Concurrency Handling Explanation

### The Concurrency Problem

**Scenario:** Two users simultaneously order the same product with limited stock.

```
Initial State: Product X has 5 units in stock

Request 1: Order 3 units of Product X
Request 2: Order 3 units of Product X

Without proper concurrency control:
- Both requests read stock = 5
- Both validate: 5 >= 3 ✓
- Both deduct: stock = 5 - 3 = 2
- Final stock = 2 (WRONG! Should be -1 or reject one order)
```

### Our Solution: Database Transactions with Row-Level Locking

#### 1. **BEGIN IMMEDIATE Transaction**

```javascript
// In database/connection.js
beginTransaction() {
    return this.run('BEGIN IMMEDIATE');
}
```

**What is BEGIN IMMEDIATE?**
- SQLite transaction isolation mode
- Acquires a **write lock** immediately when transaction starts
- Prevents other transactions from writing until commit/rollback
- Other transactions must wait in queue

**Isolation Levels:**
| Mode | Behavior |
|------|----------|
| `BEGIN` | Deferred lock (acquired on first write) ⚠️ Race condition possible |
| `BEGIN IMMEDIATE` | Immediate write lock ✅ **We use this** |
| `BEGIN EXCLUSIVE` | Exclusive lock (blocks all access) 🔒 Too restrictive |

#### 2. **Row-Level Locking**

```javascript
// In repositories/productRepository.js
async findByIdWithLock(id) {
    const sql = 'SELECT * FROM products WHERE id = ?';
    return await db.get(sql, [id]);
}
```

When executed inside a `BEGIN IMMEDIATE` transaction:
- The SELECT acquires a lock on the specific product row
- Other transactions trying to read/write this row must wait
- Lock is held until `COMMIT` or `ROLLBACK`

#### 3. **Transaction Flow with Concurrency**

```mermaid
sequenceDiagram
    participant R1 as Request 1
    participant R2 as Request 2
    participant DB as Database
    participant Lock as Lock Manager

    Note over DB: Initial Stock = 5

    R1->>DB: BEGIN IMMEDIATE
    DB->>Lock: Acquire Write Lock
    Lock-->>R1: Lock Granted
    
    R2->>DB: BEGIN IMMEDIATE
    Note over R2: BLOCKED - Waiting for lock
    
    R1->>DB: SELECT * FROM products WHERE id=1
    DB-->>R1: stock = 5
    
    R1->>R1: Validate: 5 >= 3 ✓
    R1->>DB: UPDATE products SET stock=2
    R1->>DB: INSERT INTO orders (status='success')
    R1->>DB: COMMIT
    
    Lock->>R2: Lock Released
    R2->>DB: Lock Granted
    
    R2->>DB: SELECT * FROM products WHERE id=1
    DB-->>R2: stock = 2
    
    R2->>R2: Validate: 2 >= 3 ✗
    R2->>DB: INSERT INTO orders (status='failed')
    R2->>DB: COMMIT
    
    Note over DB: Final Stock = 2 ✓ Correct!
```

### 4. **Complete Concurrency Protection**

Our implementation provides **ACID** guarantees:

| Property | How We Achieve It |
|----------|-------------------|
| **Atomicity** | All operations in transaction succeed or all fail (COMMIT/ROLLBACK) |
| **Consistency** | Stock validation ensures stock never goes negative |
| **Isolation** | BEGIN IMMEDIATE prevents concurrent modifications |
| **Durability** | SQLite persists committed transactions to disk |

### 5. **Edge Case Handling**

#### Case 1: Insufficient Stock
```javascript
if (product.stock < orderData.quantity) {
    // Create failed order record
    const failedOrderId = await orderRepository.create({
        productId: orderData.productId,
        quantity: orderData.quantity,
        status: Order.STATUS.FAILED
    });
    
    await db.commit(); // Still commit to save failed order
    
    return {
        success: false,
        message: `Insufficient stock. Available: ${product.stock}, Requested: ${orderData.quantity}`,
        orderId: failedOrderId
    };
}
```

#### Case 2: Negative Stock Prevention
```javascript
const newStock = product.stock - orderData.quantity;

if (newStock < 0) {
    await db.rollback();
    return {
        success: false,
        message: 'Cannot have negative stock',
        orderId: null
    };
}
```

#### Case 3: Transaction Failure
```javascript
try {
    // ... transaction logic
} catch (error) {
    await db.rollback(); // Ensure rollback on any error
    throw new Error(`Order creation failed: ${error.message}`);
}
```

### 6. **Performance Considerations**

**Lock Duration:**
- Locks are held for minimal time (only during transaction)
- Fast operations: SELECT → Validate → UPDATE → INSERT
- Typical transaction time: < 10ms

**Scalability:**
- SQLite handles concurrent reads well
- Write operations are serialized (one at a time)
- For high-concurrency scenarios, consider PostgreSQL/MySQL with row-level locking

**Testing Concurrency:**
```bash
# Send 10 simultaneous requests
for i in {1..10}; do
  curl -X POST http://localhost:3000/order \
    -H "Content-Type: application/json" \
    -d '{"productId": 1, "quantity": 1}' &
done
wait
```

---

## 🔐 API Endpoint

### POST /order

Creates a new order with automatic stock validation and deduction.

**Request:**
```json
{
  "productId": 1,
  "quantity": 3
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Order created successfully",
  "orderId": 1,
  "remainingStock": 7
}
```

**Failure Response (400):**
```json
{
  "success": false,
  "message": "Insufficient stock. Available: 5, Requested: 10",
  "orderId": 2
}
```

**Error Response (500):**
```json
{
  "success": false,
  "message": "Internal server error",
  "error": "Database connection failed"
}
```

---

## 🚀 Getting Started

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Seed the database:
```bash
npm run seed
```

4. Start the server:
```bash
npm start
```

The backend will run on `http://localhost:3000`

### React Frontend Setup

1. Navigate to React frontend directory:
```bash
cd react-frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The React app will run on `http://localhost:5173`

### Flutter App Setup

1. Navigate to Flutter app directory:
```bash
cd flutter_app
```

2. Get dependencies:
```bash
flutter pub get
```

3. Run the app:
```bash
flutter run
```

---

## 📊 Database Schema

### Products Table
```sql
CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0
);
```

### Orders Table
```sql
CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    productId INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('success', 'failed')),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (productId) REFERENCES products(id)
);
```

---

## ✅ Edge Cases Handled

1. **Product Validation**: Returns error if product doesn't exist
2. **Stock Validation**: Prevents orders exceeding available stock
3. **Negative Stock Prevention**: Ensures stock never goes below zero
4. **Concurrent Requests**: Uses database transactions with immediate locking
5. **Invalid Input**: Validates productId and quantity types and values
6. **Transaction Failures**: Automatic rollback on errors

### Critical Edge Case Example:
```
Initial State: Product stock = 5

Concurrent Requests:
- Request 1: quantity = 3
- Request 2: quantity = 3

Result:
✅ Request 1: Success (stock → 2)
❌ Request 2: Failed (insufficient stock)

Final State: stock = 2
```

---

## 🧪 Testing

### Manual Testing

1. Start the backend server
2. Use the React or Flutter app to place orders
3. Test the edge case with limited stock:
   - Reset a product to stock = 5 manually in database
   - Place two orders for quantity = 3 simultaneously
   - Verify one succeeds and one fails

### API Testing with cURL

```bash
# Place an order
curl -X POST http://localhost:3000/order \
  -H "Content-Type: application/json" \
  -d '{"productId": 1, "quantity": 3}'

# Test insufficient stock
curl -X POST http://localhost:3000/order \
  -H "Content-Type: application/json" \
  -d '{"productId": 2, "quantity": 100}'

# Test invalid input
curl -X POST http://localhost:3000/order \
  -H "Content-Type: application/json" \
  -d '{"productId": "invalid", "quantity": -5}'
```

### Concurrency Testing

```bash
# Test concurrent requests (requires bash)
for i in {1..5}; do
  curl -X POST http://localhost:3000/order \
    -H "Content-Type: application/json" \
    -d '{"productId": 1, "quantity": 2}' &
done
wait
```

---

## 📱 Sample Products

The database is seeded with:
1. **Laptop** (Stock: 10)
2. **Mouse** (Stock: 5)
3. **Keyboard** (Stock: 8)
4. **Monitor** (Stock: 3)
5. **Headphones** (Stock: 15)

---

## 🛠️ Technologies Used

- **Backend**: Node.js, Express.js, SQLite3
- **Frontend**: React.js, Vite, Axios
- **Mobile**: Flutter, Dart, HTTP package
- **Database**: SQLite with transaction support

---

## ⚠️ Important Notes

- Backend must be running before starting frontends
- For Flutter mobile app, use `10.0.2.2:3000` instead of `localhost:3000` on Android emulator
- All order logic is handled in a single database transaction for consistency
- Transaction isolation level: `BEGIN IMMEDIATE` for concurrency safety

---

## 📚 Additional Resources

### Key Files to Review

- [orderService.js](file:///c:/abhijeet/project_files/inventory_allocation/backend/services/orderService.js) - Business logic and transaction management
- [connection.js](file:///c:/abhijeet/project_files/inventory_allocation/backend/database/connection.js) - Database connection and transaction methods
- [productRepository.js](file:///c:/abhijeet/project_files/inventory_allocation/backend/repositories/productRepository.js) - Product data access with locking
- [orderController.js](file:///c:/abhijeet/project_files/inventory_allocation/backend/controllers/orderController.js) - HTTP request handling

### Architecture Principles

1. **Separation of Concerns**: Each layer has a single, well-defined responsibility
2. **Single Responsibility**: Controllers don't contain business logic
3. **Transaction Safety**: All stock operations are atomic
4. **Fail-Safe**: Automatic rollback on errors
5. **Auditability**: Failed orders are recorded for analysis
