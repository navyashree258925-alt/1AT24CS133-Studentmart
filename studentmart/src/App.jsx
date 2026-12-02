import { Routes, Route, Navigate } from "react-router-dom";

// PUBLIC PAGES
import Home from "./components/Home.jsx";
import About from "./components/About.jsx";
import Contact from "./components/Contact.jsx";
import SignIn from "./components/SignIn.jsx";

// AUTHENTICATION
import Login from "./components/login.jsx";
import Register from "./components/register.jsx";

// STUDENT LAYOUT AND PAGES
import StudentLayout from "./components/StudentLayout.jsx";
import Dashboard from "./components/dashboard.jsx";
import Profile from "./components/profile.jsx";
import Products from "./components/products.jsx";
import ProductForm from "./components/ProductForm.jsx";
import ProductDetails from "./components/ProductDetails.jsx";
import Cart from "./components/Cart.jsx";
import Checkout from "./components/Checkout.jsx";
import MyOrders from "./components/MyOrders.jsx";

// ADMIN LAYOUT AND PAGES
import AdminLayout from "./components/AdminLayout.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import AdminOrders from "./components/AdminOrders.jsx";
import AdminUsers from "./components/AdminUsers.jsx";
import AdminProducts from "./components/AdminProducts.jsx";

// CHECK LOGIN
function isLoggedIn() {
  return Boolean(localStorage.getItem("token"));
}

// GET USER ROLE
function getUserRole() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const student = JSON.parse(localStorage.getItem("student") || "{}");
    const admin = JSON.parse(localStorage.getItem("admin") || "{}");

    const role =
      localStorage.getItem("role") ||
      user.role ||
      student.role ||
      admin.role ||
      "";

    return String(role).toLowerCase();
  } catch {
    return String(localStorage.getItem("role") || "").toLowerCase();
  }
}

// STUDENT-ONLY ROUTE
function ProtectedRoute({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/signin" replace />;
  }

  if (getUserRole() === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

// PUBLIC ROUTE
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

// ADMIN-ONLY ROUTE
function AdminRoute({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/signin" replace />;
  }

  if (getUserRole() !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      {/* PUBLIC PAGES */}
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />

      {/* SIGN IN */}
      <Route
        path="/signin"
        element={
          <PublicRoute>
            <SignIn />
          </PublicRoute>
        }
      />

      {/* STUDENT LOGIN */}
      <Route
        path="/student-login"
        element={
          <PublicRoute>
            <Login defaultLoginType="student" />
          </PublicRoute>
        }
      />

      {/* ADMIN LOGIN */}
      <Route
        path="/admin-login"
        element={
          <PublicRoute>
            <Login defaultLoginType="admin" />
          </PublicRoute>
        }
      />

      {/* REGISTRATION */}
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* STUDENT PAGES */}
      <Route
        element={
          <ProtectedRoute>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/add-product" element={<ProductForm />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/my-orders" element={<MyOrders />} />
      </Route>

      {/* ADMIN PAGES */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        {/* ADMIN OVERVIEW - FIRST PAGE AFTER ADMIN LOGIN */}
        <Route index element={<AdminDashboard />} />

        {/* OLD DASHBOARD URL REDIRECT */}
        <Route path="dashboard" element={<Navigate to="/admin" replace />} />

        {/* MANAGE AVAILABLE PRODUCTS */}
        <Route path="products" element={<AdminProducts />} />

        {/* ADD PRODUCT */}
        <Route path="add-product" element={<ProductForm />} />

        {/* EDIT PRODUCT */}
        <Route path="products/:id/edit" element={<ProductForm />} />

        {/* MANAGE USERS */}
        <Route path="users" element={<AdminUsers />} />

        {/* MANAGE ORDERS */}
        <Route path="orders" element={<AdminOrders />} />
      </Route>

      {/* UNKNOWN PAGE */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
