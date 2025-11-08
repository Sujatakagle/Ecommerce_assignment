const request = require('supertest');
const app = require('../src/app');
const db = require('../models');

describe('Customer Orders', () => {
  let userToken;
  let anotherUserToken;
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
    const adminToken = adminSignup.body.token;

    const userSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'user@example.com',
        password: 'password123',
        role: 'customer',
      });
    userToken = userSignup.body.token;

    const anotherUserSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'another@example.com',
        password: 'password123',
        role: 'customer',
      });
    anotherUserToken = anotherUserSignup.body.token;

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
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe('GET /api/orders (order history)', () => {
    it('should get empty order history for new user', async () => {
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should not get order history without authentication', async () => {
      const response = await request(app).get('/api/orders');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/orders (place order)', () => {
    it('should not place order with empty cart', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Cart is empty');
    });

    it('should place order successfully', async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 2,
        });

      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.totalAmount).toBe(199.98);
      expect(response.body.data.status).toBe('pending');
      orderId = response.body.data.id;
    });

    it('should clear cart after placing order', async () => {
      const cartResponse = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`);

      expect(cartResponse.body.data.length).toBe(0);
    });

    it('should not place order without authentication', async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 1,
        });

      const response = await request(app).post('/api/orders');

      expect(response.status).toBe(401);
    });

    it('should maintain persistent pricing in order', async () => {
      const addCartResponse = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          productId,
          quantity: 1,
        });

      const cartPrice = addCartResponse.body.data.price;

      const orderResponse = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(orderResponse.body.data.OrderItems[0].price).toBe(cartPrice);
    });

    it('should decrease product stock after order', async () => {
      await request(app)
        .delete('/api/cart')
        .set('Authorization', `Bearer ${userToken}`);

      const productsBefore = await request(app).get('/api/products');
      const stockBefore = productsBefore.body.data.products.find(
        (p) => p.id === productId
      ).stock;

      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 5,
        });

      await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`);

      const productsAfter = await request(app).get('/api/products');
      const stockAfter = productsAfter.body.data.products.find(
        (p) => p.id === productId
      ).stock;

      expect(stockAfter).toBe(stockBefore - 5);
    });
  });

  describe('GET /api/orders/:id (get order details)', () => {
    it('should get order by id', async () => {
      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(orderId);
      expect(Array.isArray(response.body.data.OrderItems)).toBe(true);
    });

    it('should not allow customer to view another user\'s order', async () => {
      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should not get order without authentication', async () => {
      const response = await request(app).get(`/api/orders/${orderId}`);

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent order', async () => {
      const response = await request(app)
        .get('/api/orders/9999')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Order history filtering', () => {
    it('should only return user\'s own orders', async () => {
      const userOrders = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${userToken}`);

      const otherOrders = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${anotherUserToken}`);

      const userOrderIds = userOrders.body.data.map((o) => o.id);
      const otherOrderIds = otherOrders.body.data.map((o) => o.id);

      userOrderIds.forEach((id) => {
        expect(otherOrderIds).not.toContain(id);
      });
    });

    it('should return orders in descending order by date', async () => {
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${userToken}`);

      const orders = response.body.data;
      for (let i = 1; i < orders.length; i++) {
        const prevDate = new Date(orders[i - 1].createdAt);
        const currDate = new Date(orders[i].createdAt);
        expect(prevDate.getTime()).toBeGreaterThanOrEqual(currDate.getTime());
      }
    });
  });
});
