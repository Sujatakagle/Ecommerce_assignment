# E-Commerce REST API

A Node.js REST API for an e-commerce platform with user authentication, product management, shopping cart, and order processing.

## Features

- **User Authentication**: JWT-based authentication with role-based access (Admin/Customer)
- **Product Management**: CRUD operations for products with Cloudinary image upload
- **Category Management**: CRUD operations for product categories
- **Product Filtering**: Filter products by price range, category, and search
- **Shopping Cart**: Add, update, remove items with persistent pricing
- **Order Management**: Place orders, view history, admin order management
- **API Documentation**: Swagger UI documentation
- **Security**: Helmet, CORS, input validation
- **Testing**: Jest and Supertest for automated testing

## Tech Stack

- **Backend**: Node.js with Express.js
- **Database**: PostgreSQL with Sequelize ORM
- **Authentication**: JWT
- **File Upload**: Multer + Cloudinary
- **Validation**: express-validator
- **Documentation**: Swagger
- **Testing**: Jest + Supertest

## Installation

1. Extract the project files
2. Install dependencies:
   ```bash
   npm install
   ```

3. **PostgreSQL Setup** (ensure PostgreSQL is installed and running):
   - **Windows**: Download from https://www.postgresql.org/download/windows/
   - **macOS**: `brew install postgresql && brew services start postgresql`
   - **Linux**: `sudo apt-get install postgresql postgresql-contrib && sudo service postgresql start`

4. Create the database automatically:
   ```bash
   node setup-database.js
   ```
   (Or manually: `psql -U postgres` then `CREATE DATABASE ecommerce_db;`)

5. Set up environment variables:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your actual values:
   - Database credentials (default: user `postgres`, password `Postgres`)
   - Cloudinary keys (get from https://cloudinary.com)
   - JWT secret (generate a secure random string)

6. Verify everything works by running tests:
   ```bash
   npm test
   ```

## Quick Start

After installation (see steps above):

```bash
# Terminal 1: Make sure PostgreSQL is running
node setup-database.js  # Create database if needed

# Terminal 2: Start the server
npm run dev

# Terminal 3 (Optional): Run tests
npm test
```

Access the API at: `http://localhost:5000`  
Access Swagger docs at: `http://localhost:5000/api-docs`

## Usage

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Testing
```bash
npm test
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user

### Categories (Admin)
- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Products
- `GET /api/products` - Get products with filters
- `POST /api/products` - Create product (Admin)
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Cart
- `GET /api/cart` - Get user's cart
- `POST /api/cart` - Add item to cart
- `PUT /api/cart/:id` - Update cart item
- `DELETE /api/cart/:id` - Remove item from cart
- `DELETE /api/cart` - Clear cart

### Orders (Customer)
- `GET /api/orders` - Get order history
- `POST /api/orders` - Place order
- `GET /api/orders/:id` - Get order details

### Orders (Admin)
- `GET /api/admin/orders` - Get all orders (Admin)
- `PUT /api/admin/orders/:id/status` - Update order status (Admin)

### Documentation
- `GET /api-docs` - Swagger API documentation

## Project Structure

```
├── src/
│   ├── app.js          # Express app setup
│   └── server.js       # Server startup
├── models/             # Sequelize models
├── routes/
│   ├── auth.js         # Authentication routes
│   ├── admin/          # Admin-only routes
│   │   ├── categories.js
│   │   ├── products.js
│   │   └── orders.js
│   └── customer/       # Customer routes
│       ├── cart.js
│       └── orders.js
├── controllers/
│   ├── authController.js    # Authentication
│   ├── admin/               # Admin controllers
│   │   ├── categoryController.js
│   │   ├── productController.js
│   │   └── orderController.js
│   └── customer/            # Customer controllers
│       ├── cartController.js
│       └── orderController.js
├── middleware/         # Custom middleware
├── config/             # Configuration files
├── tests/              # Test files
├── swagger.js          # Swagger setup
├── .env                # Environment variables
├── package.json
└── README.md
```

## Testing

### Prerequisites for Running Tests

Before running tests, ensure PostgreSQL is installed and running:

**On Windows:**
1. Install PostgreSQL from https://www.postgresql.org/download/windows/
2. Start PostgreSQL service (should run automatically after installation)
3. Create the test database:
   ```bash
   psql -U postgres
   CREATE DATABASE ecommerce_db;
   \q
   ```

**On macOS:**
```bash
brew install postgresql
brew services start postgresql
createdb ecommerce_db
```

**On Linux (Ubuntu/Debian):**
```bash
sudo apt-get install postgresql postgresql-contrib
sudo service postgresql start
sudo -u postgres createdb ecommerce_db
```

### Running Tests

Run the complete test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm test -- --watch
```

Run specific test file:
```bash
npm test -- categories.test.js
```

### Test Coverage

The test suite includes comprehensive coverage for:

**Authentication Tests** (`auth.test.js`)
- User signup and registration
- User login with correct/incorrect credentials
- JWT token generation

**Category Tests** (`categories.test.js`)
- Get all categories (public endpoint)
- Create category (admin-only) with authorization checks
- Get category by ID
- Update category (admin-only) with 401/403 error handling
- Delete category (admin-only) with 401/403 error handling
- Error handling for duplicate categories and non-existent categories

**Product Tests** (`products.test.js`)
- Create products with image upload capability
- Admin authorization enforcement
- Product retrieval

**Cart Tests** (`cart.test.js`)
- Get user's cart
- Add items to cart with stock validation
- Update cart item quantities
- Remove items from cart
- Clear entire cart
- Persistent pricing validation
- User isolation (can't access other users' carts)

**Order Tests** (`orders.test.js`)
- Place orders from cart with persistent pricing
- View order history
- Get order details with ownership validation
- Prevent orders from empty cart
- Verify stock is decreased after order placement
- User isolation (can't view other users' orders)

**Admin Order Tests** (`admin-orders.test.js`)
- Get all orders (admin-only) with authorization
- Update order status with valid status enum
- User data inclusion in order responses
- Prevent non-admin access with 403 errors

**Product Filter Tests** (`filters.test.js`)
- Pagination with configurable limits and pages
- Filter by category
- Filter by price range (minPrice/maxPrice)
- Search by product name (case-insensitive)
- Combined filters (category + price + search)
- Response structure validation
- Sorting by creation date

## API Documentation

Access the Swagger documentation at `http://localhost:3000/api-docs` when the server is running.

## Security Features

- JWT authentication for protected routes
- Role-based access control (Admin/Customer)
- Password hashing with bcrypt
- Input validation with express-validator
- Helmet for security headers
- CORS configuration
- Environment variable management

## Persistent Cart Pricing

When a product price changes after being added to the cart, the original price at the time of adding is maintained in the order to ensure fair pricing for customers.