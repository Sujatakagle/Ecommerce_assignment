const request = require('supertest');
const app = require('../src/app');
const db = require('../models');

describe('Shopping Cart', () => {
  let userToken;
  let categoryId;
  let productId;
  let cartItemId;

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

  describe('GET /api/cart', () => {
    it('should get empty cart for new user', async () => {
      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(0);
    });

    it('should not get cart without authentication', async () => {
      const response = await request(app).get('/api/cart');

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/cart', () => {
    it('should add item to cart', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 2,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.productId).toBe(productId);
      expect(response.body.data.quantity).toBe(2);
      cartItemId = response.body.data.id;
    });

    it('should add item with default quantity 1', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
        });

      expect(response.status).toBe(200);
      expect(response.body.data.quantity).toBe(3);
    });

    it('should not add item without authentication', async () => {
      const response = await request(app)
        .post('/api/cart')
        .send({
          productId,
          quantity: 1,
        });

      expect(response.status).toBe(401);
    });

    it('should not add non-existent product', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId: 9999,
          quantity: 1,
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should not add more than available stock', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 200,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/cart/:id', () => {
    it('should update cart item quantity', async () => {
      const response = await request(app)
        .put(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          quantity: 5,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.quantity).toBe(5);
    });

    it('should remove item from cart when quantity is 0', async () => {
      const response = await request(app)
        .put(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          quantity: 0,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Item removed from cart');
    });

    it('should not update without authentication', async () => {
      const newAddResponse = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 1,
        });
      const newCartItemId = newAddResponse.body.data.id;

      const response = await request(app)
        .put(`/api/cart/${newCartItemId}`)
        .send({
          quantity: 2,
        });

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent cart item', async () => {
      const response = await request(app)
        .put('/api/cart/9999')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          quantity: 2,
        });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/cart/:id', () => {
    it('should remove item from cart', async () => {
      const addResponse = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 1,
        });
      const itemId = addResponse.body.data.id;

      const response = await request(app)
        .delete(`/api/cart/${itemId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should not remove without authentication', async () => {
      const addResponse = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 1,
        });
      const itemId = addResponse.body.data.id;

      const response = await request(app).delete(`/api/cart/${itemId}`);

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent cart item', async () => {
      const response = await request(app)
        .delete('/api/cart/9999')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/cart (clear cart)', () => {
    it('should clear entire cart', async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId,
          quantity: 2,
        });

      const response = await request(app)
        .delete('/api/cart')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      const cartResponse = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`);
      expect(cartResponse.body.data.length).toBe(0);
    });

    it('should not clear cart without authentication', async () => {
      const response = await request(app).delete('/api/cart');

      expect(response.status).toBe(401);
    });
  });
});
