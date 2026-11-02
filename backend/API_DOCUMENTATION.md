# Bellaby – API Documentation

## Base URL

**Live Backend URL:**
https://baby-store-5oel.onrender.com

**API Base URL:**
https://baby-store-5oel.onrender.com/api

## Authentication

Protected API endpoints require a valid JWT token.

Add the following header to authenticated requests:

```http
Authorization: Bearer YOUR_TOKEN
```

Admin-only endpoints also require an authenticated user with the admin role.

---

## 1. Authentication APIs

### Register User

- **Method:** POST
- **Endpoint:** `/api/auth/register`
- **Authentication:** Not required

Registers a new user.

**Request Body:** Fields are validated using the registration Joi schema.

### Login User

- **Method:** POST
- **Endpoint:** `/api/auth/login`
- **Authentication:** Not required

Authenticates a user and provides login information.

**Request Body:** Fields are validated using the login Joi schema.

### Get Authenticated User

- **Method:** GET
- **Endpoint:** `/api/auth/profile`
- **Authentication:** Required

Returns the authenticated user's details from the JWT token.

### Admin Test

- **Method:** GET
- **Endpoint:** `/api/auth/admin-test`
- **Authentication:** Admin only

Checks whether the authenticated user has admin access.

---

## 2. Product APIs

### Get All Products

- **Method:** GET
- **Endpoint:** `/api/products`
- **Authentication:** Not required

Retrieves products. Supports backend filtering and sorting.

### Get Single Product

- **Method:** GET
- **Endpoint:** `/api/products/:id`
- **Authentication:** Not required

Retrieves a product using its ID.

### Create Product

- **Method:** POST
- **Endpoint:** `/api/products`
- **Authentication:** Admin only

Creates a new product. Request data is validated using the product Joi schema.

### Update Product

- **Method:** PUT
- **Endpoint:** `/api/products/:id`
- **Authentication:** Admin only

Updates an existing product using its ID.

### Delete Product

- **Method:** DELETE
- **Endpoint:** `/api/products/:id`
- **Authentication:** Admin only

Deletes a product using its ID.

---

## 3. Cart APIs

All cart endpoints require authentication.

### Add Product to Cart

- **Method:** POST
- **Endpoint:** `/api/cart`

Adds a product to the authenticated user's cart.

### Get Cart

- **Method:** GET
- **Endpoint:** `/api/cart`

Retrieves the authenticated user's cart.

### Update Cart Quantity

- **Method:** PUT
- **Endpoint:** `/api/cart/:productId`

Updates the quantity of a cart product.

### Remove Product from Cart

- **Method:** DELETE
- **Endpoint:** `/api/cart/:productId`

Removes a product from the cart.

---

## 4. Wishlist APIs

All wishlist endpoints require authentication.

### Get Wishlist

- **Method:** GET
- **Endpoint:** `/api/wishlist`

Retrieves the authenticated user's wishlist.

### Add to Wishlist

- **Method:** POST
- **Endpoint:** `/api/wishlist`

Adds a product to the wishlist.

### Remove from Wishlist

- **Method:** DELETE
- **Endpoint:** `/api/wishlist/:productId`

Removes a product from the wishlist.

---

## 5. Order APIs

### Place Order

- **Method:** POST
- **Endpoint:** `/api/orders`
- **Authentication:** Required

Creates a new order for the authenticated user.

### Get My Orders

- **Method:** GET
- **Endpoint:** `/api/orders`
- **Authentication:** Required

Retrieves the authenticated user's order history.

### Get All Orders

- **Method:** GET
- **Endpoint:** `/api/orders/admin/all`
- **Authentication:** Admin only

Retrieves all customer orders.

### Get Revenue

- **Method:** GET
- **Endpoint:** `/api/orders/revenue`
- **Authentication:** Admin only

Retrieves order revenue information.

### Get Order Analytics

- **Method:** GET
- **Endpoint:** `/api/orders/analytics`
- **Authentication:** Admin only

Retrieves order analytics.

### Update Order Status

- **Method:** PUT
- **Endpoint:** `/api/orders/:id/status`
- **Authentication:** Admin only

Updates the status of an order.

---

## 6. User APIs

All user endpoints require authentication.

### Get My Profile

- **Method:** GET
- **Endpoint:** `/api/users/me`

Retrieves the authenticated user's profile.

### Update My Profile

- **Method:** PATCH
- **Endpoint:** `/api/users/me`

Updates the authenticated user's profile details.

### Get All Users

- **Method:** GET
- **Endpoint:** `/api/users`

Retrieves user information.

### Get User by ID

- **Method:** GET
- **Endpoint:** `/api/users/:id`

Retrieves a user using their ID.

---

## 7. Profile Image API

### Upload Profile Image

- **Method:** POST
- **Endpoint:** `/api/profile/upload`
- **Authentication:** Required
- **Content-Type:** `multipart/form-data`

Uploads a profile image using Multer and stores it in Cloudinary.

**Form Data:**

| Key | Type | Description |
|---|---|---|
| `profileImage` | File | User profile image |

The API returns the uploaded image URL and thumbnail URL.

---

## Error Handling

The backend uses error-handling middleware to manage API errors.

Common HTTP status codes include:

- `200` – Request successful.
- `201` – Resource created successfully.
- `400` – Invalid request.
- `401` – Authentication required or invalid token.
- `403` – Access denied.
- `404` – Resource not found.
- `500` – Internal server error.

## Technologies

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcrypt
- Joi
- Multer
- Cloudinary

## GitHub Repository

https://github.com/rukiyanusha123-collab/Baby-store