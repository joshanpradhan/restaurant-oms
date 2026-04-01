# 🍽️ Restaurant Order Management System

A production-ready REST API built with **NestJS**, **TypeScript**, **PostgreSQL**, and **TypeORM** for managing restaurant operations end-to-end: staff, tables, menus, and order lifecycle.

---

## 🏗️ Architecture

```
src/
├── common/
│   ├── decorators/          # @Roles(), @CurrentUser()
│   ├── dto/                 # PaginationDto, PaginatedResult
│   ├── filters/             # GlobalExceptionFilter
│   ├── guards/              # JwtAuthGuard, RolesGuard
│   ├── interceptors/        # TransformInterceptor (response wrapper)
│   └── interfaces/          # ApiResponse<T>
├── config/
│   ├── app.config.ts        # Typed env config
│   └── database.config.ts   # TypeORM factory
├── database/
│   └── seed.ts              # Full seed script (users, tables, menu)
└── modules/
    ├── auth/                # JWT registration & login
    ├── users/               # Staff CRUD
    ├── tables/              # Table management & availability
    ├── menu/                # Categories & menu items
    └── orders/              # Full order lifecycle + payments
```

### Layer Responsibilities

| Layer | Responsibility |
|-------|----------------|
| **Controller** | HTTP request/response only — no logic |
| **Service** | Business logic, validations, transactions |
| **Repository** | TypeORM entity access via `DataSource` & repos |

---

## 🚀 Getting Started

### 1. Prerequisites

- Node.js ≥ 18
- PostgreSQL ≥ 14

### 2. Install

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your DB credentials and JWT secret
```

### 4. Start (development)

```bash
npm run start:dev
```

The API will be available at `http://localhost:3000/api/v1`

### 5. Seed the database

```bash
npx ts-node src/database/seed.ts
```

---

## 🔐 Authentication

All endpoints (except `POST /auth/register` and `POST /auth/login`) require a Bearer token.

```
Authorization: Bearer <token>
```

### Roles & Permissions

| Role | Capabilities |
|------|-------------|
| `admin` | Full access to everything |
| `manager` | Everything except deleting users |
| `waiter` | Create & manage orders, view tables/menu |
| `kitchen` | View kitchen queue, update item statuses |

---

## 📡 API Reference

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | ❌ | Register new user |
| POST | `/auth/login` | ❌ | Login, receive JWT |

### Users

| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/users` | admin | List all users (paginated) |
| GET | `/users/:id` | admin, manager | Get user by ID |
| POST | `/users` | admin | Create user |
| PATCH | `/users/:id` | admin | Update user |
| DELETE | `/users/:id` | admin | Delete user |

### Tables

| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/tables` | all | List tables (paginated) |
| GET | `/tables/available` | all | List available tables |
| GET | `/tables/:id` | all | Get table by ID |
| POST | `/tables` | admin, manager | Create table |
| PATCH | `/tables/:id` | admin, manager | Update table |
| DELETE | `/tables/:id` | admin | Delete table |

### Menu

| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/menu/categories` | all | List all active categories with items |
| GET | `/menu/categories/:id` | all | Get category |
| POST | `/menu/categories` | admin, manager | Create category |
| PATCH | `/menu/categories/:id` | admin, manager | Update category |
| DELETE | `/menu/categories/:id` | admin | Delete category |
| GET | `/menu/items?categoryId=` | all | List items (paginated, filter by category) |
| GET | `/menu/items/available` | all | List only available items |
| GET | `/menu/items/:id` | all | Get menu item |
| POST | `/menu/items` | admin, manager | Create menu item |
| PATCH | `/menu/items/:id` | admin, manager | Update menu item |
| DELETE | `/menu/items/:id` | admin, manager | Delete menu item |

### Orders

| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/orders?status=` | all | List orders, optional status filter |
| GET | `/orders/kitchen-queue` | kitchen, manager, admin | Active orders for kitchen |
| GET | `/orders/table/:tableId` | all | Active orders for a table |
| GET | `/orders/:id` | all | Get order with full details |
| POST | `/orders` | waiter, manager, admin | Create new order |
| POST | `/orders/:id/items` | waiter, manager, admin | Add items to existing order |
| PATCH | `/orders/:id/status` | waiter, kitchen, manager, admin | Advance order status |
| PATCH | `/orders/:id/items/:itemId/status` | kitchen, waiter, manager, admin | Update individual item status |
| PATCH | `/orders/:id/items/:itemId/cancel` | waiter, manager, admin | Cancel a single item |
| POST | `/orders/:id/payment` | waiter, manager, admin | Process payment |
| PATCH | `/orders/:id/cancel` | manager, admin | Cancel entire order |

---

## 🔄 Order Lifecycle

```
PENDING → CONFIRMED → PREPARING → READY → SERVED → COMPLETED
   └─────────────────────────────────────────────────→ CANCELLED
```

- Creating an order automatically sets the table to **OCCUPIED**
- Processing payment sets the table to **CLEANING**
- Cancelling an order frees the table back to **AVAILABLE**
- Item statuses sync automatically: when all items are `READY`, the order advances to `READY`

### Order Item Statuses

```
PENDING → PREPARING → READY → SERVED
                └──────────────────→ CANCELLED
```

---

## 📦 Response Format

All responses follow a consistent envelope:

```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

Errors:

```json
{
  "success": false,
  "data": null,
  "error": "Descriptive error message"
}
```

### Pagination

Paginated endpoints accept `?page=1&limit=20` and return:

```json
{
  "success": true,
  "data": {
    "items": [...],
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5
  },
  "error": null
}
```

---

## 🧪 Tests

```bash
npm test              # Run all unit tests
npm run test:cov      # With coverage report
```

Test coverage includes:
- `AuthService` — register, login, credential validation
- `OrdersService` — create, status transitions, payment, edge cases
- `MenuService` — category & item CRUD, validation

---

## 🗄️ Database Schema

```
users          → id, name, email, password, role, isActive
tables         → id, number, capacity, status, location
menu_categories → id, name, description, sortOrder, isActive
menu_items     → id, name, description, price, categoryId, isAvailable, isFeatured, allergens, prepTimeMinutes
orders         → id, orderNumber, tableId, waiterId, status, paymentStatus, subtotal, taxRate, taxAmount, discountAmount, totalAmount, guestCount, notes, paidAt
order_items    → id, orderId, menuItemId, quantity, unitPrice, subtotal, status, specialInstructions
```

---

## 🌱 Default Seed Credentials

| Email | Password | Role |
|-------|----------|------|
| admin@restaurant.com | password123 | admin |
| manager@restaurant.com | password123 | manager |
| waiter@restaurant.com | password123 | waiter |
| kitchen@restaurant.com | password123 | kitchen |
