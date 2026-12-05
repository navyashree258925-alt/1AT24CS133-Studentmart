import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import "./StudentLayout.css";

function getCartCount() {
  try {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");

    if (!Array.isArray(cart)) return 0;

    return cart.reduce((total, item) => total + Number(item.quantity || 1), 0);
  } catch {
    return 0;
  }
}

function getUserRole() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const role = localStorage.getItem("role") || user.role || "";

    if (role) {
      return role.trim().toLowerCase();
    }

    if (localStorage.getItem("admin")) {
      return "admin";
    }

    if (localStorage.getItem("student")) {
      return "student";
    }

    return "student";
  } catch {
    return "student";
  }
}

export default function StudentLayout() {
  const navigate = useNavigate();

  const [cartCount, setCartCount] = useState(getCartCount);

  const isAdmin = getUserRole() === "admin";

  useEffect(() => {
    const updateCartCount = () => {
      setCartCount(getCartCount());
    };

    window.addEventListener("cartUpdated", updateCartCount);
    window.addEventListener("storage", updateCartCount);

    return () => {
      window.removeEventListener("cartUpdated", updateCartCount);
      window.removeEventListener("storage", updateCartCount);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    localStorage.removeItem("user");
    localStorage.removeItem("admin");
    localStorage.removeItem("role");

    navigate("/signin");
  };

  const menuItems = [
    { name: "Dashboard", path: "/dashboard", icon: "🏠" },
    { name: "My Profile", path: "/profile", icon: "👤" },
    { name: "Available Products", path: "/products", icon: "🛍️" },

    ...(isAdmin
      ? [{ name: "Add Product", path: "/add-product", icon: "➕" }]
      : []),

    { name: "Shopping Cart", path: "/cart", icon: "🛒" },
    { name: "My Orders", path: "/my-orders", icon: "📦" },
  ];

  return (
    <div className="student-layout">
      <aside className="student-sidebar">
        <div className="student-sidebar-brand">
          <h2>StudentMart</h2>
          <p>Campus Shopping</p>
        </div>

        <nav className="student-sidebar-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? "student-menu-link active" : "student-menu-link"
              }
            >
              <span>{item.icon}</span>

              {item.name}

              {item.name === "Shopping Cart" && (
                <span
                  style={{
                    marginLeft: "auto",
                    background: "#ffffff",
                    color: "#064c50",
                    borderRadius: "20px",
                    padding: "3px 9px",
                    fontSize: "12px",
                    fontWeight: "bold",
                  }}
                >
                  {cartCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <button className="student-logout" onClick={handleLogout}>
          <span>🚪</span> Logout
        </button>
      </aside>

      <main className="student-main-content">
        <Outlet />
      </main>
    </div>
  );
}
