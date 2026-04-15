const express = require('express');
const Order = require('../models/Order');
const { createOrderSchema, updateOrderStatusSchema, validate } = require('../middleware/validation');
const { verifyUser } = require('../services/userClient');

const router = express.Router();

// ---------------------------------------------------------------------------
// GET /api/orders - List all orders
// ---------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, userId } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (userId) filter.userId = userId;

    const orders = await Order.find(filter)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Order.countDocuments(filter);

    res.json({
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(`[GET /orders] ${error.message}`);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/orders/:id - Get order by ID
// ---------------------------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ data: order });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID format' });
    }
    console.error(`[GET /orders/:id] ${error.message}`);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/orders - Create a new order (validates user via User Service)
// ---------------------------------------------------------------------------
router.post('/', validate(createOrderSchema), async (req, res) => {
  try {
    // Cross-service call: verify user exists
    const user = await verifyUser(req.validatedBody.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found. Cannot create order for non-existent user.' });
    }

    const order = await Order.create(req.validatedBody);
    res.status(201).json({ data: order, message: 'Order created successfully' });
  } catch (error) {
    if (error.message.includes('User service unavailable')) {
      return res.status(503).json({ error: 'User verification failed. Please try again later.' });
    }
    console.error(`[POST /orders] ${error.message}`);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// ---------------------------------------------------------------------------
// PATCH /api/orders/:id/status - Update order status
// ---------------------------------------------------------------------------
router.patch('/:id/status', validate(updateOrderStatusSchema), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Prevent updating cancelled or delivered orders
    if (['cancelled', 'delivered'].includes(order.status)) {
      return res.status(400).json({
        error: `Cannot update order with status '${order.status}'`,
      });
    }

    order.status = req.validatedBody.status;
    await order.save();

    res.json({ data: order, message: 'Order status updated successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID format' });
    }
    console.error(`[PATCH /orders/:id/status] ${error.message}`);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/orders/:id - Cancel an order
// ---------------------------------------------------------------------------
router.delete('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (['shipped', 'delivered'].includes(order.status)) {
      return res.status(400).json({
        error: `Cannot cancel order that is already '${order.status}'`,
      });
    }

    order.status = 'cancelled';
    await order.save();

    res.json({ data: order, message: 'Order cancelled successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID format' });
    }
    console.error(`[DELETE /orders/:id] ${error.message}`);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/orders/user/:userId - Get all orders for a specific user
// ---------------------------------------------------------------------------
router.get('/user/:userId', async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json({ data: orders, total: orders.length });
  } catch (error) {
    console.error(`[GET /orders/user/:userId] ${error.message}`);
    res.status(500).json({ error: 'Failed to fetch user orders' });
  }
});

module.exports = router;
