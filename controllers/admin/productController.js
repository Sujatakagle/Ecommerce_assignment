const { validationResult } = require('express-validator');
const multer = require('multer');
const cloudinary = require('../../config/cloudinary');
const { CreateProductDto, UpdateProductDto } = require('../../dtos/product.dto');
const db = require('../../models');

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage });

// List products with filter and pagination support
const getAllProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, category, minPrice, maxPrice, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = {};

    if (category) {
      whereClause.categoryId = category;
    }

    if (minPrice || maxPrice) {
      whereClause.price = {};
      if (minPrice) whereClause.price[db.Sequelize.Op.gte] = parseFloat(minPrice);
      if (maxPrice) whereClause.price[db.Sequelize.Op.lte] = parseFloat(maxPrice);
    }

    if (search) {
      whereClause.name = { [db.Sequelize.Op.iLike]: `%${search}%` };
    }

    const products = await db.Product.findAndCountAll({
      where: whereClause,
      include: [{ model: db.Category, as: 'Category' }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: {
        products: products.rows,
        totalPages: Math.ceil(products.count / limit),
        currentPage: parseInt(page),
        totalProducts: products.count,
      }
    });
  } catch (error) {
    next(error);
  }
};

// Fetch a single product with category details
const getProductById = async (req, res, next) => {
  try {
    const product = await db.Product.findByPk(req.params.id, {
      include: [{ model: db.Category, as: 'Category' }],
    });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: product
    });
  } catch (error) {
    next(error);
  }
};

// Create a new product with optional image upload
const createProduct = [
  upload.single('image'),
  ...CreateProductDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { name, description, price, stock, categoryId } = req.body;

    try {
      const category = await db.Category.findByPk(categoryId);
      if (!category) {
        return res.status(400).json({
          success: false,
          message: 'Invalid category'
        });
      }

      let imageUrl = null;
      if (req.file) {
        const result = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: 'products' },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(req.file.buffer);
        });
        imageUrl = result.secure_url;
      }

      const product = await db.Product.create({
        name,
        description,
        price: parseFloat(price),
        stock: parseInt(stock),
        categoryId: parseInt(categoryId),
        imageUrl,
      });

      res.status(201).json({
        success: true,
        message: "Product created successfully",
        data: product
      });
    } catch (error) {
      next(error);
    }
  }
];

// Update product fields and image data
const updateProduct = [
  upload.single('image'),
  ...UpdateProductDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { name, description, price, stock, categoryId } = req.body;

    try {
      const product = await db.Product.findByPk(req.params.id);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      if (categoryId) {
        const category = await db.Category.findByPk(categoryId);
        if (!category) {
          return res.status(400).json({
            success: false,
            message: 'Invalid category'
          });
        }
        product.categoryId = categoryId;
      }

      if (req.file) {
        const result = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: 'products' },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(req.file.buffer);
        });
        product.imageUrl = result.secure_url;
      }

      if (name) product.name = name;
      if (description !== undefined) product.description = description;
      if (price) product.price = parseFloat(price);
      if (stock !== undefined) product.stock = parseInt(stock);

      await product.save();
      res.status(200).json({
        success: true,
        message: "Product updated successfully",
        data: product
      });
    } catch (error) {
      next(error);
    }
  }
];

// Delete a product by identifier
const deleteProduct = async (req, res, next) => {
  try {
    const product = await db.Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    await product.destroy();
    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};