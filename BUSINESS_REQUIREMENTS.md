# Business Requirements Document

## Single-Vendor Fashion E-Commerce Website

> **MEAN Stack — 9 Mongoose Models & Clean Repository Architecture — Graduation Project**
>
> This document is the comprehensive reference for the entire project: from business idea and sales rules, to products, inventory, orders, customers, reviews, and the backend data access layer. It serves as the primary technical and business reference during Backend and Angular Frontend implementation.

---

## Table of Contents

- [1. Business Overview](#1-business-overview)
- [2. System Actors](#2-system-actors)
- [3. Product Management](#3-product-management)
- [4. Seasonal Products](#4-seasonal-products)
- [5. Product Stock Rules](#5-product-stock-rules)
- [6. Product Visibility & Soft Delete](#6-product-visibility--soft-delete)
- [7. Category Management](#7-category-management)
- [8. User Management](#8-user-management)
- [9. Address Model](#9-address-model)
- [10. PhoneNumber Model](#10-phonenumber-model)
- [11. Cart Management](#11-cart-management)
- [12. Product Price Changes](#12-product-price-changes)
- [13. Order Management](#13-order-management)
- [14. Payment & Shipping](#14-payment--shipping)
- [15. Review & Testimonials](#15-review--testimonials)
- [16. Soft Delete — Global Rule](#16-soft-delete--global-rule)
- [17. Security Requirements](#17-security-requirements)
- [18. Current Mongoose Models Specification](#18-current-mongoose-models-specification)
- [19. Model Relationships & Schema Details](#19-model-relationships--schema-details)
- [20. Pending Decisions](#20-pending-decisions)
- [21. Development Roadmap](#21-development-roadmap)
- [22. Repository Layer Architecture (DRY & BaseRepo Inheritance)](#22-repository-layer-architecture-dry--baserepo-inheritance)
- [23. Model Quality & Implementation Audit](#23-model-quality--implementation-audit)
- [24. Centralized Validation Architecture (Joi in Utilities) — Permanent Project Rule](#24-centralized-validation-architecture-joi-in-utilities--permanent-project-rule)

---

## 1. Business Overview

The project is a **Single-Vendor Fashion E-Commerce Website**.

The owner currently has a Facebook Page selling casual clothing, and wants an independent website to manage and display products and receive orders.

| Requirement   | Description                        |
| ------------- | ---------------------------------- |
| Business Type | Single-Vendor E-Commerce           |
| Products      | Casual Clothing                    |
| Target Gender | Men & Women                        |
| Target Age    | 18–21                              |
| Seller        | Single Owner                       |
| Admin         | Owner only                         |
| Order Channel | Website only                       |
| Payment       | Cash on Delivery                   |
| Shipping      | Owner's responsibility             |
| Variants      | No Size / Color Variants in V1     |

> [!IMPORTANT]
> Facebook Page is a marketing and communication channel only. All orders tracked by the system come from the website exclusively.

---

## 2. System Actors

| Actor         | Responsibilities                                               |
| ------------- | -------------------------------------------------------------- |
| Guest         | Browse products, categories, and search                        |
| Customer      | Account, addresses, cart, orders, and reviews                  |
| Admin / Owner | Manage products, categories, inventory, orders, and customers  |

The shipping company is an external party dealt with by the owner — it is **not** a User or Actor within the system.

---

## 3. Product Management

### Product Data

| Field          | Type                     | Description                             |
| -------------- | ------------------------ | --------------------------------------- |
| `name`         | String (max: 120)        | Product name (required, trim)           |
| `description`  | String (max: 3000)       | Product description (required, trim)    |
| `price`        | Number (min: 0)          | Price                                   |
| `stock`        | Number (Integer)         | Available quantity                      |
| `images`       | Array of Strings         | Multiple image URLs/paths               |
| `categories`   | Array of Objects         | MainCategory + SubCategory associations |
| `seasons`      | Array of Enums           | Seasons suitable for the product        |
| `isNew`        | Boolean (default: false) | Is the product New?                     |
| `isBestSeller` | Boolean (default: false) | Is the product a Best Seller?           |
| `isVisible`    | Boolean (default: true)  | Is the product visible to customers?    |
| `isDeleted`    | Boolean (default: false) | Soft delete flag                        |
| `deletedAt`    | Date (default: null)     | Soft delete timestamp                   |

### Product Rules

- **New Products & Best Sellers:** The Admin manually sets these flags. They are **not** determined automatically by creation date or sales volume.
- **Product Images:** Each product can have multiple images.
- **Product Variants:** No size/color management or variant-specific stock in V1.

---

## 4. Seasonal Products

Clothing is displayed based on the appropriate season:

**Allowed Values:**
- `spring`
- `summer`
- `autumn`
- `winter`
- `all_seasons`

**Validation Rule in Schema:**
A product can fit multiple seasons, but if `all_seasons` is selected, no other individual season may be combined with it. Duplicate seasons in the array are also rejected.

---

## 5. Product Stock Rules

| Stock          | Admin                    | Customer        |
| -------------- | ------------------------ | --------------- |
| Greater than 3 | Normal                   | Available       |
| 1–3            | Low Stock Warning        | Available       |
| 0              | Out of Stock             | Cannot Purchase |
| Negative       | Low Stock / Out of Stock | Cannot Purchase |

**Core Rules:**
1. Negative stock values are allowed in storage.
2. Purchase is blocked when `stock <= 0`.
3. A warning is shown to Admin when stock reaches 3 or below.
4. The product remains visible to the customer if `isVisible = true`, even when Out of Stock.
5. Stock status is independent of product visibility.

---

## 6. Product Visibility & Soft Delete

| isVisible | isDeleted | Customer Status  |
| --------- | --------- | ---------------- |
| true      | false     | Product visible  |
| false     | false     | Product hidden   |
| true      | true      | Product deleted  |
| false     | true      | Product deleted  |

**Difference:**
- `isVisible`: Temporarily show/hide a product.
- `isDeleted`: Logical deletion while preserving data.

> [!WARNING]
> Hidden or deleted products cannot be purchased, but historical order data must always be preserved.

---

## 7. Category Management

Categories are dynamic — the Admin can add and modify categories from the Dashboard without code changes.

### Two Types:
- **MainCategory** (e.g., Men, Women)
- **SubCategory** (e.g., T-Shirts, Hoodies, Jeans)

### Category Relationships

- **MainCategory** contains an Array of `SubCategory` ObjectIds.
- **SubCategory** can be reused across multiple MainCategories.
- In `Product`, associations are stored as pairs:
  ```json
  [
    { "mainCategory": "menId", "subCategory": "tshirtsId" },
    { "mainCategory": "womenId", "subCategory": "tshirtsId" }
  ]
  ```
- **Validation Rule in Schema:** Duplicate combinations of the same `mainCategory` and `subCategory` on a single product are rejected.

---

## 8. User Management

The User Model handles both Customers and Admin.

### User Fields

| Field          | Type                        | Description                         |
| -------------- | --------------------------- | ----------------------------------- |
| `name`         | String (max: 80)            | User name (required, trim)          |
| `email`        | String                      | Unique, lowercase, trim             |
| `password`     | String (min: 8)             | Hashed with bcrypt, select: false   |
| `addresses`    | Array of `Address` ObjectIds| User delivery addresses             |
| `phoneNumbers` | Array of `PhoneNumber` IDs  | User contact numbers (unique)       |
| `role`         | Enum: `customer`, `admin`   | Default: `customer`                 |
| `isDeleted`    | Boolean (default: false)    | Soft delete flag                    |
| `deletedAt`    | Date (default: null)        | Soft delete timestamp               |

### Authentication Rules

- Customers can create accounts via public registration.
- Passwords stored using bcrypt.
- Password hash hidden by default in queries (`select: false`).
- Login uses JWT authentication.
- Customers **cannot** create Admin accounts through Public Registration.

---

## 9. Address Model

Address is a **separate Model**, not embedded inside User.

| Field       | Type                     | Description                  |
| ----------- | ------------------------ | ---------------------------- |
| `address`   | String (max: 500)        | Delivery address text        |
| `isDefault` | Boolean (default: false) | Default address flag         |
| `isDeleted` | Boolean (default: false) | Soft delete flag             |
| `deletedAt` | Date (default: null)     | Soft delete timestamp        |

---

## 10. PhoneNumber Model

| Field       | Type                     | Description                  |
| ----------- | ------------------------ | ---------------------------- |
| `number`    | String (max: 20)         | Phone number                 |
| `isDefault` | Boolean (default: false) | Default number flag          |
| `isDeleted` | Boolean (default: false) | Soft delete flag             |
| `deletedAt` | Date (default: null)     | Soft delete timestamp        |

---

## 11. Cart Management

Each Customer has **exactly one** Cart.

### Cart Fields in Codebase

| Field        | Type                         | Description                               |
| ------------ | ---------------------------- | ----------------------------------------- |
| `userId`     | ObjectId (ref: User)         | Customer owner (unique)                   |
| `products`   | Array of CartProduct items   | Item entries                              |
| ↳ `product`  | ObjectId (ref: Product)      | Product reference                         |
| ↳ `quantity` | Number (min: 1, integer)     | Quantity                                  |
| ↳ `price`    | Number (min: 0)              | Current unit price                        |
| ↳ `previousPrice` | Number (min: 0, nullable) | Previous price before change            |
| ↳ `isPriceChanged`| Boolean (default: false)  | Flag indicating price changed             |
| `Totalprice` | Number (default: 0)          | Subtotal of all items (pre-validate hook) |
| `isDeleted`  | Boolean (default: false)     | Soft delete flag                          |
| `deletedAt`  | Date (default: null)         | Soft delete timestamp                     |

**Index:** `{ userId: 1, isDeleted: 1, deletedAt: 1 }`

---

## 12. Product Price Changes

Applies to both Cart and Pending Orders.

- **Price Increased:** Old price crossed out, new price in red.
- **Price Decreased:** Old price crossed out, new price in green.

| Stage         | Price Behavior    |
| ------------- | ----------------- |
| Cart          | Updates auto      |
| Pending Order | Updates auto      |
| Prepared      | Locked/Fixed      |
| Shipped       | Locked/Fixed      |
| Delivered     | Locked/Fixed      |

> [!IMPORTANT]
> Once an Order reaches `prepared` status, product prices within it do NOT change even if the original Product price is modified.

---

## 13. Order Management

### Order Fields in Codebase

| Field             | Type                                     | Description                         |
| ----------------- | ---------------------------------------- | ----------------------------------- |
| `userId`          | ObjectId (ref: User, index: true)        | Customer                            |
| `products`        | Array of OrderProduct items (min: 1)     | Snapshot items                      |
| ↳ `product`       | ObjectId (ref: Product)                  | Product ref                         |
| ↳ `quantity`      | Number (min: 1, integer)                 | Quantity                            |
| ↳ `price`         | Number (min: 0)                          | Frozen price                        |
| ↳ `previousPrice` | Number (min: 0, nullable)                | Previous price if updated in pending|
| ↳ `isPriceChanged`| Boolean (default: false)                 | Price changed flag                  |
| ↳ `isChanged`     | Boolean (default: false)                 | Item modified flag                  |
| `shippingAddress` | ObjectId (ref: Address)                  | Delivery address ref                |
| `phoneNumber`     | ObjectId (ref: PhoneNumber)              | Contact number ref                  |
| `status`          | Enum: `pending`..`refunded`              | Default: `pending`                  |
| `subtotal`        | Number                                   | Items sum                           |
| `shippingFee`     | Number (default: 0)                      | Admin-defined fee                   |
| `total`           | Number (default: 0)                      | `subtotal + shippingFee`            |
| `canceledBy`      | Enum: `admin`, `user`, null              | Cancellation actor                  |
| `rejectedBy`      | Enum: `user`, null                       | Rejection actor                     |
| `isDeleted`       | Boolean (default: false)                 | Soft delete flag                    |
| `deletedAt`       | Date (default: null)                     | Soft delete timestamp               |

**Indexes:** `{ userId: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }`

---

## 14. Payment & Shipping

- **Payment:** Cash on Delivery (COD) only. No online gateway in V1.
- **Shipping:** Owner handles via external courier; shipping fees are managed per order by Admin.

---

## 15. Review & Testimonials

Reviews are store-level testimonials, not individual product ratings.

### Review Fields in Codebase

| Field       | Type                              | Description                      |
| ----------- | --------------------------------- | -------------------------------- |
| `userId`    | ObjectId (ref: User, index: true) | Customer who reviewed            |
| `rating`    | Number (1–5 integer)              | Rating score                     |
| `comment`   | String (max: 1000, required)      | Testimonial text                 |
| `isVisible` | Boolean (default: true)           | Admin display toggle             |
| `isDeleted` | Boolean (default: false)          | Soft delete flag                 |
| `deletedAt` | Date (default: null)              | Soft delete timestamp            |

> [!NOTE]
> Review eligibility requires the user to have at least one completed order with status `delivered`.

---

## 16. Soft Delete — Global Rule

Every Model maintains:
```javascript
{
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null }
}
```

Handled universally via `BaseRepo`:
- `softDelete(id)`: sets `isDeleted: true, deletedAt: new Date()`
- `restore(id)`: sets `isDeleted: false, deletedAt: null`
- `findActive(filter)`: automatically filters `{ ...filter, isDeleted: false }`

---

## 17. Security Requirements

- **Authentication:** bcrypt password hashing with adequate salt rounds, JWT access tokens.
- **Data Protection:** Passwords excluded from query responses (`select: false`).
- **Authorization:** Role-based access control (`admin`, `customer`).
- **Data Integrity:** Pricing, stock validation, and state machine transitions executed exclusively on Backend.

---

## 18. Current Mongoose Models Specification

All 9 models reside in `d:\Nti-Mini-Ecommerce\Backend\Models/`:

| # | Model Name     | File Name                 | Exports As       |
| - | -------------- | ------------------------- | ---------------- |
| 1 | `User`         | `user.model.js`           | Mongoose Model   |
| 2 | `Address`      | `address.model.js`        | Mongoose Model   |
| 3 | `PhoneNumber`  | `phonenumber.model.js`    | Mongoose Model   |
| 4 | `Product`      | `product.model.js`        | Mongoose Model   |
| 5 | `MainCategory` | `maincategory.mode.js`    | Mongoose Model   |
| 6 | `SubCategory`  | `subcategory.mode.js`     | Mongoose Model   |
| 7 | `Cart`         | `cart.model.js`           | Mongoose Model   |
| 8 | `Order`        | `order.model.js`          | Mongoose Model   |
| 9 | `Review`       | `review.mode.js`          | Mongoose Model   |

Barrel export available at `Backend/Models/index.js`.

---

## 19. Model Relationships & Schema Details

```
User (1) ─────── (M) Address
User (1) ─────── (M) PhoneNumber
User (1) ─────── (M) Order
User (1) ─────── (1) Cart
User (1) ─────── (M) Review

MainCategory (1) ─── [ObjectIds] ─── (M) SubCategory
Product (1) ──────── [{ mainCategory, subCategory }] ─── Category Pairs
Order (1) ────────── [{ product, quantity, price, ... }] ─── Product Snapshots
```

---

## 20. Pending Decisions

| Area            | Pending Decision                                                        |
| --------------- | ----------------------------------------------------------------------- |
| Guest Checkout  | Can a Guest complete an order or must they register/login?              |
| Reviews Count   | Does each Customer write only one Review, or can they write multiple?   |
| Restock Workflow| Automated restock UI after inspecting rejected shipments                |
| Main Image      | Designating a specific cover image vs. relying on images[0]             |

---

## 21. Development Roadmap

1. **Mongoose Models** — Completed & audited.
2. **Repository Layer** — Completed (BaseRepo + 9 domain repos with DRY architecture).
3. **Backend Foundation** — Express, Helmet, CORS, Error Handling middleware.
4. **Authentication & Authorization** — Auth routes, JWT verification, role guard.
5. **Services Layer** — Business logic orchestration.
6. **Controllers & Routes** — API endpoints.
7. **Angular Frontend** — Customer storefront and Admin dashboard.

---

## 22. Repository Layer Architecture (DRY & BaseRepo Inheritance)

To eliminate code duplication across the 9 entities, the project implements a **Clean Repository Pattern** where common database queries and global soft-delete rules are centralized in `BaseRepo`.

### 1. BaseRepo (`Backend/Repos/Base.repo.js`)
Provides universal methods for all models:
- `getById(id)`
- `getAll(filter, options)`
- `create(data)`
- `update(id, data)`
- `delete(id)` (hard delete)
- `softDelete(id)` (sets `isDeleted: true`, `deletedAt: new Date()`)
- `restore(id)` (sets `isDeleted: false`, `deletedAt: null`)
- `findActive(filter, options)` (queries with `{ ...filter, isDeleted: false }`)
- `findActiveById(id)`
- `findOne(filter)`
- `countDocuments(filter)`
- `findWithPagination(filter, options)`
- `findActiveWithPagination(filter, options)`

### 2. Domain Repositories (`Backend/Repos/`)
Each child repository extends `BaseRepo` and contains **only entity-specific business logic**:

- **`UserRepo`**: `findByEmail`, `getUserWithPassword`, `verifyPassword`, `updatePassword`, `toggleUserStatus`, `getUsersByRole`, `searchUsers`.
- **`AddressRepo`**: `setDefault(userId, addressId)`, `getUserAddresses(addressIds)`.
- **`PhoneNumberRepo`**: `findByNumber(number)`, `setDefault(userId, phoneId)`, `getUserPhoneNumbers(phoneIds)`.
- **`ProductRepo`**: `findVisibleProducts`, `findByCategory`, `findBySeason`, `getNewArrivals`, `getBestSellers`, `getLowStockProducts`, `updateStock` (atomic `$inc`), `checkStockAvailability`, `toggleVisibility`, `searchProducts`, `findProductsWithPagination`.
- **`MainCategoryRepo`**: `findByName`, `findBySlug`, `findActiveWithSubcategories`, `getWithSubcategories`, `addSubCategory`, `removeSubCategory`.
- **`SubCategoryRepo`**: `findByName`, `findBySlug`.
- **`CartRepo`**: `getCartByUserId`, `getOrCreateCart`, `addItem` (increments existing vs adds new), `updateItemQuantity`, `removeItem`, `clearCart`, `syncProductPrices`.
- **`OrderRepo`**: `createOrder` (computes subtotal & total), `getOrderByIdWithDetails`, `getOrdersByUserId`, `getAllOrders`, `updateOrderStatus` (strict transition validation), `cancelOrder`, `rejectOrder`, `updatePendingOrderItems`, `updateShippingFee`, `syncPendingOrderPrices`, `hasDeliveredOrder`.
- **`ReviewRepo`**: `findByUserId`, `findUserReview`, `getVisibleTestimonials`, `getAllReviews`, `toggleVisibility`.

All repos are exported as singletons from `Backend/Repos/index.js`.

---

## 23. Model Quality & Implementation Audit

Review of current model files shows all business fields are represented. The following code-level fixes should be noted:

1. **File Extension Consistency:**
   `maincategory.mode.js`, `subcategory.mode.js`, and `review.mode.js` use `.mode.js` instead of `.model.js`.
2. **Schema Import Destructuring:**
   Files using `Schema.Types.ObjectId` must ensure `const { Schema } = mongoose;` is destructured or use `mongoose.Schema.Types.ObjectId`.
3. **Mongoose Casing in Address:**
   `address.model.js` imports `const Mongoose = require('mongoose')` and should ensure consistent casing and export `mongoose.model('Address', addressSchema)`.
4. **Bcrypt Salt Rounds:**
   `user.model.js` uses salt rounds `1` in `bcrypt.hash(password, 1)`. Recommended standard is `10` or `12`.

---

## 24. Centralized Validation Architecture (Joi in Utilities) — Permanent Project Rule

> [!IMPORTANT]
> **Mandatory Architecture Standard (Now and to the End of the Project):**
> 
> All request input validations across all Controllers throughout the entire lifecycle of this project **MUST** be defined and centralized in a single file:  
> **`Backend/Utilities/validations.js`** using **Joi**.
> 
> Controllers must **NEVER** write ad-hoc manual validation loops, repetitive regex checks, or inline validation functions.

### 1. Architecture & Design Principles

1. **Single Source of Truth:**
   All input validation schemas for all business modules (Auth, Address, Phone, Product, Category, Cart, Order, Review) reside in `Backend/Utilities/validations.js`.
2. **Centralized Validation Runner:**
   A generic runner function `validate(schema, data)` standardizes the validation call:
   ```javascript
   const { isValid, message, value } = validate(schema, req.body);
   if (!isValid) {
     return res.status(400).json({ success: false, message });
   }
   ```
3. **Data Sanitization & Stripping:**
   `validate` runs with `{ abortEarly: true, stripUnknown: true }`, ensuring unknown or prohibited fields (e.g. client attempting to submit `role: "admin"` during registration) are automatically stripped out.
4. **Consistent Error Messaging:**
   All Joi schemas provide clear, friendly English error messages mapped to standard HTTP `400 Bad Request` responses.

### 2. Available Schemas in `Backend/Utilities/validations.js`

| Module | Schema Name | Validated Fields & Constraints |
|---|---|---|
| **Auth** | `registerSchema` | `name` (3–80 chars, trim), `email` (valid email format), `password` (min 8 chars) |
| **Auth** | `loginSchema` | `email` (valid email format, required), `password` (required) |
| **User / Address** | `addressSchema` | `address` (5–500 chars, required), `isDefault` (boolean) |
| **User / Phone** | `phoneNumberSchema`| `number` (7–20 digits, required), `isDefault` (boolean) |
| **Category** | `mainCategorySchema`| `name` (2–80 chars, required), `subcategories` (array of ObjectIds) |
| **Category** | `subCategorySchema` | `name` (2–80 chars, required) |
| **Product** | `productSchema` | `name` (3–120), `description` (10–3000), `price` (>= 0), `stock` (integer), `images` (array), `categories` (pairs of ObjectIds), `seasons` (array of enum), `isNew`, `isBestSeller`, `isVisible` |
| **Cart** | `addToCartSchema` | `productId` (valid 24-hex ObjectId), `quantity` (min 1 integer) |
| **Cart** | `updateCartQuantitySchema` | `quantity` (min 0 integer; 0 triggers item removal) |
| **Order** | `createOrderSchema` | `shippingAddress` (ObjectId), `phoneNumber` (ObjectId) |
| **Order** | `updateOrderStatusSchema` | `status` (valid transition enum: `pending`, `prepared`, `shipped`, `delivered`, `canceled`, `rejected`, `refunded`) |
| **Review** | `reviewSchema` | `rating` (integer 1–5), `comment` (3–1000 chars) |
| **Common** | `objectId` | Valid 24-character hexadecimal MongoDB ObjectId validator |

### 3. Controller Implementation Pattern (Standard Template)

Every controller in the project must follow this standard pattern:

```javascript
const { validate, productSchema } = require('../Utilities/validations');

const createProduct = async (req, res, next) => {
  try {
    // 1. Centralized Joi validation
    const { isValid, message, value } = validate(productSchema, req.body);
    if (!isValid) {
      return res.status(400).json({ success: false, message });
    }

    // 2. Safe, sanitized data in `value`
    const newProduct = await ProductRepo.createProduct(value);

    // 3. Response
    res.status(201).json({
      success: true,
      data: newProduct,
    });
  } catch (error) {
    next(error);
  }
};
```

