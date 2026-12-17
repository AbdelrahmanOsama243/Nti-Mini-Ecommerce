# NTI Mini Ecommerce

A full-stack mini e-commerce application with a **Node.js + Express** backend, an **Angular** frontend, and **MongoDB** as the database. Includes JWT authentication, product catalog, cart, orders, addresses, phone numbers, reviews, and admin statistics.

## Project Structure

```
Nti-Mini-Ecommerce/
├── Backend/                 # Node.js + Express API
│   ├── config/              # Database connection
│   ├── Controllers/         # Route controllers
│   ├── middlewares/         # Auth, CORS, rate-limit, error handling
│   ├── Models/              # Mongoose schemas
│   ├── Repos/               # Data access layer
│   ├── Routes/              # API routes
│   ├── Utilities/           # Token generation, validations
│   ├── uploads/             # Product images & videos (served statically)
│   ├── seed.js              # Database seeder (demo data)
│   ├── app.js               # Express app setup
│   ├── server.js            # Entry point
│   ├── .env.example         # Environment variables template
│   ├── .env                 # Local environment variables (create from example)
│   ├── package.json
│   └── package-lock.json
└── Frontend/
    └── mini-Ecommerce/      # Angular 22 application
        ├── src/
        ├── angular.json
        └── package.json
```

## Tech Stack

- **Backend:** Node.js, Express 5, MongoDB (Mongoose), JWT, bcrypt, Joi, Zod, Multer, Winston, Helmet, CORS, express-rate-limit
- **Frontend:** Angular 22, TypeScript, RxJS, jwt-decode
- **Database:** MongoDB

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer recommended)
- [npm](https://www.npmjs.com/) (comes with Node.js)
- [MongoDB](https://www.mongodb.com/) running locally (default port `27017`)

## Backend Setup

1. Navigate to the backend folder:

```bash
cd Backend
```

2. Install dependencies:

```bash
npm install
```

3. Create the environment file from the example:

```bash
copy .env.example .env
```

4. Edit `.env` if needed. Default values:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/ecommerce
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:4200

ADMIN_NAME=Store Owner
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin@123456
```

5. Start the development server:

```bash
npm run dev
```

The API will run at `http://localhost:5000`.

Available npm scripts:

| Script | Description |
|--------|-------------|
| `npm start` | Start production server |
| `npm run dev` | Start with nodemon (auto-restart) |
| `npm run seed` | Seed the database with demo data |
| `npm run init-admin` | Initialize admin user |

## Frontend Setup

1. Open a new terminal and navigate to the frontend folder:

```bash
cd Frontend\mini-Ecommerce
```

2. Install dependencies:

```bash
npm install
```

3. Start the Angular development server:

```bash
npm start
```

The app will run at `http://localhost:4200` and connect to `http://localhost:5000/api` (configured in `src/environments/environment.ts`).

## Seed Demo Data

The backend includes a seeder that populates the database with categories, products, users, addresses, phone numbers, carts, orders, and reviews.

1. Make sure MongoDB is running.
2. Make sure the backend `.env` is configured.
3. Run the seeder from the `Backend` folder:

```bash
node seed.js
```

The seeder is idempotent (safe to run multiple times). Product media files are already present under `Backend/uploads/products/`.

## Demo Accounts

After seeding, you can log in with these accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | Admin@123456 |
| Customer | ahmed@customer.com | Password123! |
| Customer | sara@customer.com | Password123! |
| Customer | omar@customer.com | Password123! |

## API Endpoints

All API routes are prefixed with `/api`.

### Authentication
- `POST /api/auth/register` – Register a customer
- `POST /api/auth/login` – Login (returns JWT)
- `POST /api/auth/logout` – Logout
- `GET /api/auth/me` – Get current user (requires auth)

### Users
- `GET /api/users` – List users
- `GET /api/users/:id` – Get user by ID

### Addresses
- `GET /api/addresses`
- `POST /api/addresses`
- `PUT /api/addresses/:id`
- `DELETE /api/addresses/:id`

### Phone Numbers
- `GET /api/phone-numbers`
- `POST /api/phone-numbers`
- `PUT /api/phone-numbers/:id`
- `DELETE /api/phone-numbers/:id`

### Categories
- `GET /api/main-categories`
- `POST /api/main-categories`
- `GET /api/sub-categories`
- `POST /api/sub-categories`

### Products
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`

### Cart
- `GET /api/cart`
- `POST /api/cart`
- `PUT /api/cart`
- `DELETE /api/cart`

### Orders
- `GET /api/orders`
- `POST /api/orders`
- `GET /api/orders/:id`

### Reviews
- `GET /api/reviews`
- `POST /api/reviews`

### Admin
- `GET /api/admin/stats`

## Running the Demo (Quick Steps)

1. Start MongoDB locally.
2. Backend:

```bash
cd Backend
copy .env.example .env
npm install
npm run dev
```

3. Seed the database:

```bash
node seed.js
```

4. Frontend (new terminal):

```bash
cd Frontend\mini-Ecommerce
npm install
npm start
```

5. Open `http://localhost:4200` in your browser and log in with a demo account.

## Notes

- `Backend/uploads/` and `Backend/node_modules/` are gitignored.
- `Backend/.env` is gitignored; create it from `.env.example`.
- Product images/videos are served statically from `http://localhost:5000/uploads/...`.

## License

ISC