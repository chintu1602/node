const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Service URLs
// ---------------------------------------------------------------------------
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'http://localhost:3002';

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors());
app.use(morgan('dev'));

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// ---------------------------------------------------------------------------
// API Proxy Routes (forward to microservices)
// ---------------------------------------------------------------------------
app.use(
  '/api/users',
  createProxyMiddleware({
    target: USER_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: { '^/api/users': '/api/users' },
    onError: (err, req, res) => {
      console.error(`[User Service Proxy Error] ${err.message}`);
      res.status(503).json({ error: 'User service is unavailable' });
    },
  })
);

app.use(
  '/api/orders',
  createProxyMiddleware({
    target: ORDER_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: { '^/api/orders': '/api/orders' },
    onError: (err, req, res) => {
      console.error(`[Order Service Proxy Error] ${err.message}`);
      res.status(503).json({ error: 'Order service is unavailable' });
    },
  })
);

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'frontend',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`🌐 Frontend running on port ${PORT}`);
  console.log(`   → User Service:  ${USER_SERVICE_URL}`);
  console.log(`   → Order Service: ${ORDER_SERVICE_URL}`);
});
