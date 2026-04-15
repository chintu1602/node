# 3-Tier Node.js Microservices Application

A production-ready 3-tier architecture with a Web Frontend, two microservices, and MongoDB.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 Tier 1: Frontend (3000)                  │
│   Serves Web UI + Proxies API calls to microservices    │
│   Dashboard · User Management · Order Management        │
└──────────┬──────────────────────────┬───────────────────┘
           │                          │
┌──────────▼──────────┐  ┌───────────▼───────────────────┐
│  Tier 2: User       │  │  Tier 2: Order                │
│  Service (3001)     │  │  Service (3002)               │
│                     │  │                               │
│  • User CRUD        │◄─┤  • Order CRUD                 │
│  • Password hashing │  │  • User validation (via HTTP) │
│  • Pagination       │  │  • Status lifecycle           │
└──────────┬──────────┘  └───────────┬───────────────────┘
           │                          │
┌──────────▼──────────────────────────▼───────────────────┐
│                  Tier 3: MongoDB (27017)                 │
│              userdb          │         orderdb           │
└─────────────────────────────────────────────────────────┘
```

## Quick Start

### With Docker Compose (Recommended)

```bash
docker-compose up --build
```

Open **http://localhost:3000** in your browser.

### Without Docker (Local Development)

1. **Start MongoDB** locally on port 27017

2. **Install dependencies** for each service:
```bash
cd frontend && npm install
cd ../user-service && npm install
cd ../order-service && npm install
```

3. **Start each service** (in separate terminals):
```bash
# Terminal 1 - User Service
cd user-service && npm run dev

# Terminal 2 - Order Service
cd order-service && npm run dev

# Terminal 3 - Frontend
cd frontend && npm run dev
```

4. Open **http://localhost:3000**

## Features

### Frontend Dashboard
- **Stats overview** – Total users, orders, pending orders, revenue
- **User management** – Create, edit, delete users with role assignment
- **Order management** – Place orders, update status, cancel orders
- **Real-time search** – Filter table rows instantly
- **Toast notifications** – Success/error feedback
- **Responsive design** – Works on desktop and mobile
- **Dark theme** – Premium glassmorphism UI

### Microservices
- **Inter-service communication** – Order Service validates users via User Service
- **Input validation** – Joi schemas on all endpoints
- **Password hashing** – bcrypt with salt rounds
- **Pagination & filtering** – On all list endpoints
- **Order lifecycle** – Status guards prevent invalid transitions
- **Health checks** – Database connectivity monitoring

## API Endpoints

### Users (`/api/users`)

| Method | Endpoint          | Description        |
|--------|-------------------|--------------------|
| GET    | `/api/users`      | List all users     |
| GET    | `/api/users/:id`  | Get user by ID     |
| POST   | `/api/users`      | Create a new user  |
| PUT    | `/api/users/:id`  | Update a user      |
| DELETE | `/api/users/:id`  | Delete a user      |

### Orders (`/api/orders`)

| Method | Endpoint                   | Description              |
|--------|----------------------------|--------------------------|
| GET    | `/api/orders`              | List all orders          |
| GET    | `/api/orders/:id`          | Get order by ID          |
| POST   | `/api/orders`              | Create a new order       |
| PATCH  | `/api/orders/:id/status`   | Update order status      |
| DELETE | `/api/orders/:id`          | Cancel an order          |
| GET    | `/api/orders/user/:userId` | Get orders by user       |

## Project Structure

```
node-app/
├── docker-compose.yml
├── frontend/                   # Tier 1 - Web Frontend
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   └── server.js           # Express + API proxy
│   └── public/
│       ├── index.html
│       ├── css/styles.css
│       └── js/app.js
├── user-service/               # Tier 2 - User Microservice
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── server.js
│       ├── config/database.js
│       ├── models/User.js
│       ├── routes/userRoutes.js
│       └── middleware/validation.js
├── order-service/              # Tier 2 - Order Microservice
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── server.js
│       ├── config/database.js
│       ├── models/Order.js
│       ├── routes/orderRoutes.js
│       ├── middleware/validation.js
│       └── services/userClient.js
└── README.md
```
