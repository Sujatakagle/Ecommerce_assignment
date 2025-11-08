const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { SignupDto, LoginDto } = require('../dtos/auth.dto');
const db = require('../models');

// Register a new user account
const signup = [
  ...SignupDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { email, password, role = 'customer' } = req.body;

    try {
      const existingUser = await db.User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User already exists'
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await db.User.create({ email, password: hashedPassword, role });

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: '24h',
      });

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        token,
        data: { id: user.id, email: user.email, role: user.role }
      });
    } catch (error) {
      next(error);
    }
  }
];

// Authenticate user credentials
const login = [
  ...LoginDto,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    try {
      const user = await db.User.findOne({ where: { email } });
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: '24h',
      });

      res.json({ message: 'Login successful', token, user: { id: user.id, email: user.email, role: user.role } });
    } catch (error) {
      next(error);
    }
  }
];

module.exports = { signup, login };