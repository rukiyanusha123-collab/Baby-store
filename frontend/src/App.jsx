import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/useAuth.js';

import Register from './pages/Register';
import Login from './pages/Login';
import Home from './pages/Home';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import ProductDetails from './pages/ProductDetails';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';
import UserDetails from './pages/UserDetails';
import PageNotFound from './pages/PageNotFound';

import Toys from './categories/Toys';
import BoysClothing from './categories/BoysClothing';
import GirlsClothing from './categories/GirlsClothing';
import Shoes from './categories/Shoes';
import DiapersWipes from './categories/DiapersWipes';
import BabySkincare from './categories/BabySkincare';
import Feeding from './categories/Feeding';
import BabyBedding from './categories/BabyBedding';
import BabyStrollers from './categories/BabyStrollers';
import BabyAccessories from './categories/BabyAccessories';
import BabyGifts from './categories/BabyGifts';
import DailyWear from './categories/DailyWear';

import AdminLayout from './admin/AdminLayout';
import AdminDashboard from './admin/AdminDashboard';
import AdminProducts from './admin/AdminProducts';
import AdminProductForm from './admin/AdminProductForm';
import AdminUsers from './admin/AdminUsers';
import AdminOrders from './admin/AdminOrders';

function AdminRoute() {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />

      <Route path="/account" element={<UserDetails />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/wishlist" element={<Wishlist />} />

      <Route path="/product/:id" element={<ProductDetails />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/my-orders" element={<MyOrders />} />

      <Route path="/category/toys" element={<Toys />} />
      <Route path="/category/boys-clothing" element={<BoysClothing />} />
      <Route path="/category/girls-clothing" element={<GirlsClothing />} />
      <Route path="/category/shoes" element={<Shoes />} />
      <Route path="/category/diapers-wipes" element={<DiapersWipes />} />
      <Route path="/category/baby-skincare" element={<BabySkincare />} />
      <Route path="/category/feeding" element={<Feeding />} />
      <Route path="/category/baby-bedding" element={<BabyBedding />} />
      <Route path="/category/baby-strollers" element={<BabyStrollers />} />
      <Route path="/category/baby-accessories" element={<BabyAccessories />} />
      <Route path="/category/baby-gifts" element={<BabyGifts />} />
      <Route path="/category/daily-wear" element={<DailyWear />} />

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<AdminProductForm />} />
          <Route path="products/edit/:id" element={<AdminProductForm />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="orders" element={<AdminOrders />} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}

export default App;