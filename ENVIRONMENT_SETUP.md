# Bellaby – Environment Setup Guide

This guide explains how to set up and run the Bellaby Baby Essentials E-commerce application on a local development environment.

## 1. Prerequisites

Install the following tools before starting:

- Node.js
- npm (comes with Node.js)
- MongoDB Atlas account
- Git
- Visual Studio Code (recommended)

## 2. Clone the Repository

Open a terminal and run:

```bash
git clone https://github.com/rukiyanusha123-collab/Baby-store.git
```

Navigate into the project folder:

```bash
cd Baby-store
```

## 3. Backend Setup

Open a terminal inside the backend folder:

```bash
cd backend
```

Install backend dependencies:

```bash
npm install
```

### Configure Backend Environment Variables

Create a `.env` file inside the `backend` folder.

Add the required variables:

```env
PORT=4000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Configure the Cloudinary credentials using the environment variable names required by `backend/config/cloudinary.js`.

Replace the example values with your own credentials.

### Start the Backend Server

For development:

```bash
npm run dev
```

For production:

```bash
npm start
```

The backend uses port `4000` by default if no `PORT` value is configured.

Backend URL:

https://baby-store-5oel.onrender.com

## 4. Frontend Setup

Open a new terminal and navigate to the frontend folder:

```bash
cd Baby-store/frontend
```

Install frontend dependencies:

```bash
npm install
```

### Configure Frontend Environment

Check the frontend API configuration file and make sure the API base URL points to the correct backend.

The deployed backend API URL is:

```text
https://baby-store-5oel.onrender.com/api
```

### Start the Frontend Development Server

```bash
npm run dev
```

Vite will display the local frontend URL in the terminal. Open that URL in your browser.

## 5. Database Configuration

Bellaby uses MongoDB Atlas.

1. Create or sign in to a MongoDB Atlas account.
2. Create a database cluster.
3. Configure database access credentials.
4. Allow your development IP address in Network Access.
5. Copy the MongoDB connection string.
6. Add the connection string to `MONGO_URI` in the backend `.env` file.

## 6. Cloudinary Configuration

Bellaby uses Cloudinary for profile image uploads.

1. Create a Cloudinary account.
2. Open the Cloudinary Dashboard.
3. Get the required Cloudinary credentials.
4. Add them to the backend environment variables using the names configured in `config/cloudinary.js`.

Keep all credentials private.

## 7. Running the Application

To run the complete application locally:

**Terminal 1 – Backend**

```bash
cd backend
npm run dev
```

**Terminal 2 – Frontend**

```bash
cd frontend
npm run dev
```

Open the local frontend URL displayed by Vite in your browser.

## 8. Important Notes

- Keep `.env` files private.
- Never commit database passwords, JWT secrets, or Cloudinary credentials to GitHub.
- Make sure MongoDB Atlas is accessible from your development environment.
- Ensure the frontend API URL points to the correct backend.
- Make sure the backend server is running before testing frontend API operations.

## 9. Live Application

**Backend:**

https://baby-store-5oel.onrender.com

**API Base URL:**

https://baby-store-5oel.onrender.com/api

## 10. GitHub Repository

https://github.com/rukiyanusha123-collab/Baby-store