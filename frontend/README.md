# Bellaby – Baby Essentials E-commerce

## About the Project

Bellaby is a MERN Stack e-commerce application developed for shopping baby essentials. It provides a simple and user-friendly platform where customers can explore baby products, manage their cart and wishlist, place orders, and track their purchases.

The application also includes an admin dashboard for managing products, users, and orders.

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- Tailwind CSS
- React Router DOM
- Axios

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication

## Features

### User Features
- User registration and login
- Browse baby products by category
- Search and filter products
- Sort products by price and name
- View product details
- Add products to cart
- Update cart quantities
- Remove cart items
- Add and remove wishlist products
- Checkout and place orders
- Cash on Delivery option
- Online Payment (Demo) option
- View order history

### Admin Features
- Admin dashboard
- Manage products
- View registered users
- Manage customer orders
- View dashboard analytics

### Payment Options
- Cash on Delivery (COD)
- Online Payment (Demo)

The online payment option is implemented as a simulated demo payment flow for testing purposes. It does not process real transactions or integrate with an actual payment gateway.

## Project Structure

```text
Baby-store/
├── backend/
└── frontend/
    ├── public/
    ├── src/
    │   ├── admin/
    │   ├── api/
    │   ├── assets/
    │   ├── categories/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   └── ...
    ├── .env
    ├── package.json
    └── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/rukiyanusha123-collab/Baby-store.git
```

### 2. Navigate to the Frontend Folder

```bash
cd Baby-store/frontend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the frontend root directory and configure the backend API URL according to your Axios configuration.

### 5. Run the Development Server

```bash
npm run dev
```

The application will run at the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

## Live Application

**Frontend:**  
https://baby-store-beryl.vercel.app/

**Backend:**  
https://baby-store-5oel.onrender.com

**Backend API:**  
https://baby-store-5oel.onrender.com/api

## GitHub Repository

**Project Repository:**  
https://github.com/rukiyanusha123-collab/Baby-store

The repository contains both the frontend and backend folders.

## Developer

MERN Stack E-commerce Project – Bellaby.