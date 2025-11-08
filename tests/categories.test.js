const request = require('supertest');
const app = require('../src/app');
const db = require('../models');

describe('Categories', () => {
  let adminToken;
  let customerToken;
  let categoryId;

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
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe('GET /api/categories', () => {
    it('should get all categories without authentication', async () => {
      const response = await request(app).get('/api/categories');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('POST /api/categories', () => {
    it('should create category as admin', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Electronics',
          description: 'Electronic products',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Electronics');
      categoryId = response.body.data.id;
    });

    it('should not create category without authentication', async () => {
      const response = await request(app)
        .post('/api/categories')
        .send({
          name: 'Clothing',
          description: 'Clothing products',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should not create category as customer (403 Forbidden)', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Clothing',
          description: 'Clothing products',
        });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('should not create category with duplicate name', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Electronics',
          description: 'Duplicate category',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should not create category without required fields', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          description: 'Missing name',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/categories/:id', () => {
    it('should get category by id', async () => {
      const response = await request(app).get(`/api/categories/${categoryId}`);
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(categoryId);
    });

    it('should return 404 for non-existent category', async () => {
      const response = await request(app).get('/api/categories/9999');
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/categories/:id', () => {
    it('should update category as admin', async () => {
      const response = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Electronics & Gadgets',
          description: 'Updated description',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Electronics & Gadgets');
    });

    it('should not update category without authentication', async () => {
      const response = await request(app)
        .put(`/api/categories/${categoryId}`)
        .send({
          name: 'New Name',
        });

      expect(response.status).toBe(401);
    });

    it('should not update category as customer (403 Forbidden)', async () => {
      const response = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'New Name',
        });

      expect(response.status).toBe(403);
    });

    it('should return 404 when updating non-existent category', async () => {
      const response = await request(app)
        .put('/api/categories/9999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Non-existent',
        });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/categories/:id', () => {
    let deleteCategoryId;

    beforeEach(async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `DeleteMe-${Date.now()}`,
          description: 'To be deleted',
        });
      deleteCategoryId = response.body.data.id;
    });

    it('should delete category as admin', async () => {
      const response = await request(app)
        .delete(`/api/categories/${deleteCategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should not delete category without authentication', async () => {
      const response = await request(app).delete(`/api/categories/${deleteCategoryId}`);

      expect(response.status).toBe(401);
    });

    it('should not delete category as customer (403 Forbidden)', async () => {
      const response = await request(app)
        .delete(`/api/categories/${deleteCategoryId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
    });

    it('should return 404 when deleting non-existent category', async () => {
      const response = await request(app)
        .delete('/api/categories/9999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });
  });
});
