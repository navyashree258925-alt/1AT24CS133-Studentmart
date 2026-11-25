import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./Components/login.jsx";
import Register from "./Components/register.jsx";
import Dashboard from "./Components/dashboard.jsx";
import Profile from "./Components/profile.jsx";
import Products from "./Components/products.jsx";
import ProductForm from "./Components/ProductForm.jsx";
import ProductDetails from "./Components/ProductDetails.jsx";
import Cart from "./Components/Cart.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";

// NEW ORDER PAGES
import Checkout from "./Components/Checkout.jsx";
import MyOrders from "./Components/MyOrders.jsx";
import AdminOrders from "./Components/AdminOrders.jsx";

function isLoggedIn() {
  return Boolean(localStorage.getItem("token"));
}

function getUserRole() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user.role || localStorage.getItem("role") || "";
  } catch {
    return localStorage.getItem("role") || "";
  }
}

function ProtectedRoute({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  if (isLoggedIn()) {
    return (
      <Navigate
        to={getUserRole() === "admin" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  return children;
}

function AdminRoute({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/" replace />;
  }

  if (getUserRole() !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <Products />
          </ProtectedRoute>
        }
      />

      <Route
        path="/add-product"
        element={
          <AdminRoute>
            <ProductForm />
          </AdminRoute>
        }
      />

      <Route
        path="/products/:id"
        element={
          <ProtectedRoute>
            <ProductDetails />
          </ProtectedRoute>
        }
      />

      <Route
        path="/cart"
        element={
          <ProtectedRoute>
            <Cart />
          </ProtectedRoute>
        }
      />

      {/* NEW: CHECKOUT */}
      <Route
        path="/checkout"
        element={
          <ProtectedRoute>
            <Checkout />
          </ProtectedRoute>
        }
      />

      {/* NEW: STUDENT ORDERS */}
      <Route
        path="/my-orders"
        element={
          <ProtectedRoute>
            <MyOrders />
          </ProtectedRoute>
        }
      />

      {/* ADMIN DASHBOARD */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        }
      />

      {/* NEW: ADMIN ORDER MANAGEMENT */}
      <Route
        path="/admin/orders"
        element={
          <AdminRoute>
            <AdminOrders />
          </AdminRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
