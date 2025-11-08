const request = require('supertest');
const app = require('../src/app');
const db = require('../models');

describe('Admin Orders', () => {
  let adminToken;
  let customerToken;
  let categoryId;
  let productId;
  let orderId;

  beforeAll(async () => {
    await db.sequelize.sync({ force: true });

    const adminSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'admin@example.com',
        password: 'password123',
        role: 'admin',
      });
    adminToken = adminSignup.body.token;

    const customerSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'customer@example.com',
        password: 'password123',
        role: 'customer',
      });
    customerToken = customerSignup.body.token;

    const categoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Category',
        description: 'For testing',
      });
    categoryId = categoryResponse.body.data.id;

    const productResponse = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Test Product')
      .field('price', 99.99)
      .field('stock', 100)
      .field('categoryId', categoryId);
    productId = productResponse.body.data.id;

    await request(app)
      .post('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productId,
        quantity: 2,
      });

    const orderResponse = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`);
    orderId = orderResponse.body.data.id;
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe('GET /api/admin/orders', () => {
    it('should get all orders as admin', async () => {
      const response = await request(app)
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should include user information in orders', async () => {
      const response = await request(app)
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      const order = response.body.data[0];
      expect(order.User).toBeDefined();
      expect(order.User.email).toBeDefined();
    });

    it('should include order items in orders', async () => {
      const response = await request(app)
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      const order = response.body.data[0];
      expect(Array.isArray(order.OrderItems)).toBe(true);
    });

    it('should not get orders without authentication', async () => {
      const response = await request(app).get('/api/admin/orders');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should not get orders as customer (403 Forbidden)', async () => {
      const response = await request(app)
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('should return orders in descending order by date', async () => {
      const response = await request(app)
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      const orders = response.body.data;
      for (let i = 1; i < orders.length; i++) {
        const prevDate = new Date(orders[i - 1].createdAt);
        const currDate = new Date(orders[i].createdAt);
        expect(prevDate.getTime()).toBeGreaterThanOrEqual(currDate.getTime());
      }
    });
  });

  describe('PUT /api/admin/orders/:id/status', () => {
    it('should update order status as admin', async () => {
      const response = await request(app)
        .put(`/api/admin/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'processing',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('processing');
    });

    it('should accept all valid statuses', async () => {
      const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

      for (const status of validStatuses) {
        const response = await request(app)
          .put(`/api/admin/orders/${orderId}/status`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            status,
          });

        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe(status);
      }
    });

    it('should reject invalid status', async () => {
      const response = await request(app)
        .put(`/api/admin/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'invalid-status',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should not update order without authentication', async () => {
      const response = await request(app)
        .put(`/api/admin/orders/${orderId}/status`)
        .send({
          status: 'shipped',
        });

      expect(response.status).toBe(401);
    });

    it('should not allow customer to update order status', async () => {
      const response = await request(app)
        .put(`/api/admin/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          status: 'shipped',
        });

      expect(response.status).toBe(403);
    });

    it('should return 404 for non-existent order', async () => {
      const response = await request(app)
        .put('/api/admin/orders/9999/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'shipped',
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should require status field', async () => {
      const response = await request(app)
        .put(`/api/admin/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      expect(response.status).toBe(400);
    });
  });
});
