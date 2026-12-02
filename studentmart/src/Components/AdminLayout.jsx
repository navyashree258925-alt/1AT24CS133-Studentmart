import { NavLink, Outlet, useNavigate } from "react-router-dom";
import "./AdminLayout.css";

export default function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    localStorage.removeItem("admin");
    navigate("/signin");
  };

  const menuItems = [
    { name: "Dashboard", path: "/admin", icon: "🏠", end: true },
    { name: "Admin Dashboard", path: "/admin/users", icon: "👥" },
    { name: "Add Product", path: "/admin/add-product", icon: "➕" },
    { name: "Manage Products", path: "/admin/products", icon: "📦" },
    { name: "Manage Orders", path: "/admin/orders", icon: "🛒" },
  ];

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <h2>StudentMart</h2>
          <p>ADMIN PANEL</p>
        </div>

        <nav className="admin-sidebar-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "admin-menu-link active" : "admin-menu-link"
              }
            >
              <span>{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          <span>🚪</span> Logout
        </button>
      </aside>

      <main className="admin-main-content">
        <Outlet />
      </main>
    </div>
  );
}
