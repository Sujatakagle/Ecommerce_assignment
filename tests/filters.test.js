const request = require('supertest');
const app = require('../src/app');
const db = require('../models');

describe('Product Filtering and Pagination', () => {
  let adminToken;
  let category1Id;
  let category2Id;
  let product1Id;
  let product2Id;
  let product3Id;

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

    const cat1Response = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Electronics',
        description: 'Electronic products',
      });
    category1Id = cat1Response.body.data.id;

    const cat2Response = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Books',
        description: 'Book products',
      });
    category2Id = cat2Response.body.data.id;

    const prod1Response = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Laptop')
      .field('description', 'High performance laptop')
      .field('price', 999.99)
      .field('stock', 10)
      .field('categoryId', category1Id);
    product1Id = prod1Response.body.data.id;

    const prod2Response = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Mouse')
      .field('description', 'Wireless mouse')
      .field('price', 29.99)
      .field('stock', 50)
      .field('categoryId', category1Id);
    product2Id = prod2Response.body.data.id;

    const prod3Response = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'JavaScript Guide')
      .field('description', 'Learn JavaScript')
      .field('price', 45.99)
      .field('stock', 20)
      .field('categoryId', category2Id);
    product3Id = prod3Response.body.data.id;
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe('Pagination', () => {
    it('should get products with default limit', async () => {
      const response = await request(app).get('/api/products');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.products.length).toBeGreaterThan(0);
      expect(response.body.data.totalPages).toBeDefined();
      expect(response.body.data.currentPage).toBe(1);
    });

    it('should get products with custom limit', async () => {
      const response = await request(app).get('/api/products?limit=2');

      expect(response.status).toBe(200);
      expect(response.body.data.products.length).toBeLessThanOrEqual(2);
    });

    it('should get products from specific page', async () => {
      const response = await request(app).get('/api/products?page=1&limit=2');

      expect(response.status).toBe(200);
      expect(response.body.data.currentPage).toBe(1);
    });

    it('should return correct total pages count', async () => {
      const response = await request(app).get('/api/products?limit=2');

      const totalPages = response.body.data.totalPages;
      const totalProducts = response.body.data.totalProducts;
      expect(totalPages).toBe(Math.ceil(totalProducts / 2));
    });
  });

  describe('Category Filter', () => {
    it('should filter products by category', async () => {
      const response = await request(app).get(`/api/products?category=${category1Id}`);

      expect(response.status).toBe(200);
      expect(response.body.data.products.length).toBeGreaterThan(0);
      response.body.data.products.forEach((product) => {
        expect(product.categoryId).toBe(category1Id);
      });
    });

    it('should return empty array for category with no products', async () => {
      const emptyCategory = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Empty Category',
        });

      const response = await request(app).get(
        `/api/products?category=${emptyCategory.body.data.id}`
      );

      expect(response.status).toBe(200);
      expect(response.body.data.products.length).toBe(0);
    });

    it('should filter by multiple categories (one at a time)', async () => {
      const response1 = await request(app).get(`/api/products?category=${category1Id}`);
      const response2 = await request(app).get(`/api/products?category=${category2Id}`);

      const cat1Products = response1.body.data.products;
      const cat2Products = response2.body.data.products;

      expect(cat1Products.some((p) => p.id === product1Id)).toBe(true);
      expect(cat1Products.some((p) => p.id === product2Id)).toBe(true);
      expect(cat2Products.some((p) => p.id === product3Id)).toBe(true);
    });
  });

  describe('Price Range Filter', () => {
    it('should filter products by minimum price', async () => {
      const response = await request(app).get('/api/products?minPrice=50');

      expect(response.status).toBe(200);
      response.body.data.products.forEach((product) => {
        expect(product.price).toBeGreaterThanOrEqual(50);
      });
    });

    it('should filter products by maximum price', async () => {
      const response = await request(app).get('/api/products?maxPrice=50');

      expect(response.status).toBe(200);
      response.body.data.products.forEach((product) => {
        expect(product.price).toBeLessThanOrEqual(50);
      });
    });

    it('should filter products by price range', async () => {
      const response = await request(app).get('/api/products?minPrice=20&maxPrice=100');

      expect(response.status).toBe(200);
      response.body.data.products.forEach((product) => {
        expect(product.price).toBeGreaterThanOrEqual(20);
        expect(product.price).toBeLessThanOrEqual(100);
      });
    });

    it('should return products in specific price range', async () => {
      const response = await request(app).get('/api/products?minPrice=25&maxPrice=50');

      const hasProduct2 = response.body.data.products.some((p) => p.id === product2Id);
      const hasProduct3 = response.body.data.products.some((p) => p.id === product3Id);

      expect(hasProduct2 || hasProduct3).toBe(true);
    });
  });

  describe('Search Filter', () => {
    it('should search products by name', async () => {
      const response = await request(app).get('/api/products?search=Laptop');

      expect(response.status).toBe(200);
      expect(response.body.data.products.length).toBeGreaterThan(0);
      expect(response.body.data.products[0].name).toContain('Laptop');
    });

    it('should search products case-insensitive', async () => {
      const response1 = await request(app).get('/api/products?search=laptop');
      const response2 = await request(app).get('/api/products?search=LAPTOP');

      expect(response1.body.data.products.length).toBe(response2.body.data.products.length);
    });

    it('should search products with partial name match', async () => {
      const response = await request(app).get('/api/products?search=Script');

      expect(response.status).toBe(200);
      const hasJavaScriptGuide = response.body.data.products.some((p) => p.id === product3Id);
      expect(hasJavaScriptGuide).toBe(true);
    });

    it('should return empty array for non-matching search', async () => {
      const response = await request(app).get('/api/products?search=NonExistentProduct');

      expect(response.status).toBe(200);
      expect(response.body.data.products.length).toBe(0);
    });
  });

  describe('Combined Filters', () => {
    it('should filter by category and price range', async () => {
      const response = await request(app).get(
        `/api/products?category=${category1Id}&minPrice=25&maxPrice=100`
      );

      expect(response.status).toBe(200);
      response.body.data.products.forEach((product) => {
        expect(product.categoryId).toBe(category1Id);
        expect(product.price).toBeGreaterThanOrEqual(25);
        expect(product.price).toBeLessThanOrEqual(100);
      });
    });

    it('should filter by category and search', async () => {
      const response = await request(app).get(`/api/products?category=${category1Id}&search=Mouse`);

      expect(response.status).toBe(200);
      response.body.data.products.forEach((product) => {
        expect(product.categoryId).toBe(category1Id);
        expect(product.name.toLowerCase()).toContain('mouse');
      });
    });

    it('should filter by price range and search', async () => {
      const response = await request(app).get('/api/products?minPrice=25&maxPrice=50&search=JavaScript');

      expect(response.status).toBe(200);
      response.body.data.products.forEach((product) => {
        expect(product.price).toBeGreaterThanOrEqual(25);
        expect(product.price).toBeLessThanOrEqual(50);
      });
    });

    it('should apply pagination with filters', async () => {
      const response = await request(app).get(
        `/api/products?category=${category1Id}&page=1&limit=1`
      );

      expect(response.status).toBe(200);
      expect(response.body.data.products.length).toBeLessThanOrEqual(1);
      expect(response.body.data.currentPage).toBe(1);
    });
  });

  describe('Response Structure', () => {
    it('should include pagination metadata', async () => {
      const response = await request(app).get('/api/products');

      expect(response.body.data.totalPages).toBeDefined();
      expect(response.body.data.currentPage).toBeDefined();
      expect(response.body.data.totalProducts).toBeDefined();
      expect(response.body.data.products).toBeDefined();
    });

    it('should include category information in products', async () => {
      const response = await request(app).get('/api/products');

      expect(response.body.data.products[0].Category).toBeDefined();
      expect(response.body.data.products[0].Category.name).toBeDefined();
    });

    it('should return products sorted by newest first', async () => {
      const response = await request(app).get('/api/products');

      const products = response.body.data.products;
      for (let i = 1; i < products.length; i++) {
        const prevDate = new Date(products[i - 1].createdAt);
        const currDate = new Date(products[i].createdAt);
        expect(prevDate.getTime()).toBeGreaterThanOrEqual(currDate.getTime());
      }
    });
  });
});
