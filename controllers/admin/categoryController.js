const { validationResult } = require('express-validator');
const { CreateCategoryDto, UpdateCategoryDto } = require('../../dtos/category.dto');
const db = require('../../models');

// Fetch all product categories
const getAllCategories = async (req, res, next) => {
  try {
    const categories = await db.Category.findAll();
    res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve a single category by identifier
const getCategoryById = async (req, res, next) => {
  try {
    const category = await db.Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    res.status(200).json({
      success: true,
      message: "Category fetched successfully",
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// Create a new category
const createCategory = [
  ...CreateCategoryDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { name, description } = req.body;

    try {
      const existingCategory = await db.Category.findOne({ where: { name } });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: 'Category already exists'
        });
      }

      const category = await db.Category.create({ name, description });
      res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: category
      });
    } catch (error) {
      next(error);
    }
  }
];

// Update category details
const updateCategory = [
  ...UpdateCategoryDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { name, description } = req.body;

    try {
      const category = await db.Category.findByPk(req.params.id);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      if (name) {
        const existingCategory = await db.Category.findOne({ where: { name, id: { [db.Sequelize.Op.ne]: req.params.id } } });
        if (existingCategory) {
          return res.status(400).json({
            success: false,
            message: 'Category name already exists'
          });
        }
        category.name = name;
      }

      if (description !== undefined) {
        category.description = description;
      }

      await category.save();
      res.status(200).json({
        success: true,
        message: "Category updated successfully",
        data: category
      });
    } catch (error) {
      next(error);
    }
  }
];

// Remove a category
const deleteCategory = async (req, res, next) => {
  try {
    const category = await db.Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const productCount = await db.Product.count({ where: { categoryId: req.params.id } });
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category with existing products'
      });
    }

    await category.destroy();
    res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};