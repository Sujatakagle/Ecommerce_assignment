const request = require('supertest');
const app = require('../src/app');
const db = require('../models');

describe('Products', () => {
  let adminToken;
  let categoryId;

  beforeAll(async () => {
    await db.sequelize.sync({ force: true });

    // Create admin user via signup
    await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'admin@example.com',
        password: 'password123',
        role: 'admin',
      });

    // Login as admin
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'password123',
      });
    adminToken = loginResponse.body.token;

    // Create category
    const categoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Electronics',
        description: 'Electronic products',
      });
    categoryId = categoryResponse.body.data.id;
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  it('should get all products', async () => {
    const response = await request(app).get('/api/products');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.products)).toBe(true);
  });

  it('should create a product (admin)', async () => {
    const response = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Test Product')
      .field('price', 99.99)
      .field('stock', 10)
      .field('categoryId', categoryId);

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe('Test Product');
  });

  it('should not create product without auth', async () => {
    const response = await request(app)
      .post('/api/products')
      .send({
        name: 'Test Product',
        price: 99.99,
        stock: 10,
        categoryId,
      });

    expect(response.status).toBe(401);
  });
});