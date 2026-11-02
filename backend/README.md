# Bellaby – Backend

## About

Bellaby is a Baby Essentials E-commerce application developed using the MERN Stack. The backend is built with Node.js, Express.js, and MongoDB. It provides REST APIs for authentication, product management, cart operations, wishlist management, order processing, user profiles, and admin functionalities.

## Technologies Used

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT (JSON Web Token)
- bcrypt
- Joi
- Multer
- Cloudinary
- Streamifier
- dotenv
- CORS

## Features

### 1. Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected routes using authentication middleware.
- Role-based access control for admin operations.
- Request validation using Joi.

### 2. Product Management
- Get all products.
- Get a single product by ID.
- Create new products (Admin).
- Update existing products (Admin).
- Delete products (Admin).
- Backend filtering and sorting support.

### 3. Cart Management
- Add products to cart.
- View cart items.
- Update product quantities.
- Remove products from cart.
- Protected cart operations for authenticated users.

### 4. Wishlist Management
- Add products to wishlist.
- View wishlist products.
- Remove products from wishlist.
- Protected wishlist operations.

### 5. Order Management
- Place customer orders.
- View personal order history.
- Admin access to all customer orders.
- Update order status.
- View revenue information.
- View order analytics.

### 6. User Profile Management
- View personal profile.
- Update personal profile details.
- Get user details by ID.
- Retrieve user information.

### 7. Profile Image Upload
- Upload profile images using Multer.
- Store images in Cloudinary.
- Generate optimized profile image thumbnails.
- Save original and thumbnail image URLs in MongoDB.

## Project Structure

```text
backend/
│
├── config/
│   └── cloudinary.js
│
├── controllers/
│
├── middlewares/
│
├── models/
│
├── routes/
│   ├── authRoutes.js
│   ├── productRoutes.js
│   ├── cartRoutes.js
│   ├── orderRoutes.js
│   ├── userRoutes.js
│   ├── wishlistRoutes.js
│   └── profileRoutes.js
│
├── validations/
│
├── utils/
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
└── server.js
```

## API Base URL

**Live Backend:**

https://baby-store-5oel.onrender.com

**API Base URL:**

https://baby-store-5oel.onrender.com/api

## API Documentation

All API endpoints use the `/api` base path.

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/profile` | Get authenticated user details |
| GET | `/api/auth/admin-test` | Admin-only test route |

### Product APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Get all products |
| GET | `/api/products/:id` | Get a single product |
| POST | `/api/products` | Create a product (Admin) |
| PUT | `/api/products/:id` | Update a product (Admin) |
| DELETE | `/api/products/:id` | Delete a product (Admin) |

### Cart APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/cart` | Add a product to cart |
| GET | `/api/cart` | Get cart details |
| PUT | `/api/cart/:productId` | Update product quantity |
| DELETE | `/api/cart/:productId` | Remove a product from cart |

### Wishlist APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/wishlist` | Get wishlist |
| POST | `/api/wishlist` | Add product to wishlist |
| DELETE | `/api/wishlist/:productId` | Remove product from wishlist |

### Order APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/orders` | Place an order |
| GET | `/api/orders` | Get logged-in user's orders |
| GET | `/api/orders/admin/all` | Get all orders (Admin) |
| GET | `/api/orders/revenue` | Get revenue information (Admin) |
| GET | `/api/orders/analytics` | Get order analytics (Admin) |
| PUT | `/api/orders/:id/status` | Update order status (Admin) |

### User APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/me` | Get logged-in user's profile |
| PATCH | `/api/users/me` | Update logged-in user's profile |
| GET | `/api/users` | Get all users |
| GET | `/api/users/:id` | Get a user by ID |

### Profile Image API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/profile/upload` | Upload profile image |

The profile image upload endpoint requires authentication and uses `profileImage` as the multipart form-data field name.

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/rukiyanusha123-collab/Baby-store.git
```

### 2. Navigate to Backend

```bash
cd Baby-store/backend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend folder.

Add the following required variables:

```env
PORT=4000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Cloudinary credentials must also be configured according to the variable names used in `config/cloudinary.js`.

**Important:** Replace the example values with your own credentials. Never upload or share your actual `.env` file or secret keys.

### 5. Run the Development Server

```bash
npm run dev
```

### 6. Run the Production Server

```bash
npm start
```

The server uses the configured `PORT` value. If no port is provided, it defaults to port `4000`.

## Database

Bellaby uses MongoDB Atlas as its database.

Mongoose is used to:
- Define database schemas and models.
- Create and manage database records.
- Connect the backend application to MongoDB.
- Perform database operations.

The application checks for `MONGO_URI` and `JWT_SECRET` before starting the server.

## Security and Middleware

- **CORS:** Allows requests from configured frontend origins.
- **Authentication Middleware:** Protects routes that require a logged-in user.
- **Role Middleware:** Restricts admin-only operations.
- **Validation Middleware:** Validates request data using Joi schemas.
- **Error Middleware:** Handles application errors.
- **bcrypt:** Hashes user passwords.
- **JWT:** Supports token-based authentication.

## Deployment

**Live Backend URL:**

https://baby-store-5oel.onrender.com

**API Base URL:**

https://baby-store-5oel.onrender.com/api

## GitHub Repository

https://github.com/rukiyanusha123-collab/Baby-store

## Developer

Developed as part of a Full Stack MERN Stack E-commerce Project.