require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { swaggerUi, specs } = require('../swagger');
const errorHandler = require('../middleware/errorHandler');
const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
const authRoutes = require('../routes/auth');
const adminCategoryRoutes = require('../routes/admin/categories');
const adminProductRoutes = require('../routes/admin/products');
const adminOrderRoutes = require('../routes/admin/orders');
const customerCartRoutes = require('../routes/customer/cart');
const customerOrderRoutes = require('../routes/customer/orders');
app.use('/api/auth', authRoutes);
app.use('/api/categories', adminCategoryRoutes);
app.use('/api/products', adminProductRoutes);
app.use('/api/admin/orders', adminOrderRoutes);
app.use('/api/cart', customerCartRoutes);
app.use('/api/orders', customerOrderRoutes);

app.use(errorHandler);

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Basic route
app.get('/', (req, res) => {
  res.json({ message: 'E-Commerce API is running' });
});

module.exports = app;