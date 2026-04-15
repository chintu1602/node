const express = require('express');
const User = require('../models/User');
const { createUserSchema, updateUserSchema, validate } = require('../middleware/validation');

const router = express.Router();

// ---------------------------------------------------------------------------
// GET /api/users - List all users
// ---------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, role, active } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (active !== undefined) filter.isActive = active === 'true';

    const users = await User.find(filter)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(filter);

    res.json({
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(`[GET /users] ${error.message}`);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/users/:id - Get user by ID
// ---------------------------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ data: user });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid user ID format' });
    }
    console.error(`[GET /users/:id] ${error.message}`);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/users - Create a new user
// ---------------------------------------------------------------------------
router.post('/', validate(createUserSchema), async (req, res) => {
  try {
    const existingUser = await User.findOne({ email: req.validatedBody.email });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const user = await User.create(req.validatedBody);
    res.status(201).json({ data: user, message: 'User created successfully' });
  } catch (error) {
    console.error(`[POST /users] ${error.message}`);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/users/:id - Update a user
// ---------------------------------------------------------------------------
router.put('/:id', validate(updateUserSchema), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.validatedBody, {
      new: true,
      runValidators: true,
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ data: user, message: 'User updated successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid user ID format' });
    }
    if (error.code === 11000) {
      return res.status(409).json({ error: 'Email already in use' });
    }
    console.error(`[PUT /users/:id] ${error.message}`);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/users/:id - Delete a user
// ---------------------------------------------------------------------------
router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid user ID format' });
    }
    console.error(`[DELETE /users/:id] ${error.message}`);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

module.exports = router;
