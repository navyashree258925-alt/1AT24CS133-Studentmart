import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [statistics, setStatistics] = useState({
    totalProducts: 0,
    totalStudents: 0,
    totalOrders: 0,
    pendingOrders: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LOAD ADMIN DASHBOARD DATA
  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await api("/admin/dashboard");

      setStatistics({
        totalProducts: data.statistics?.totalProducts ?? 0,
        totalStudents: data.statistics?.totalStudents ?? 0,
        totalOrders: data.statistics?.totalOrders ?? 0,
        pendingOrders: data.statistics?.pendingOrders ?? 0,
      });

      setRecentOrders(data.recentOrders || []);
    } catch (err) {
      setError(err.message || "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  // LOAD DATA WHEN PAGE OPENS
  useEffect(() => {
    let ignore = false;

    const fetchDashboard = async () => {
      try {
        const data = await api("/admin/dashboard");

        if (!ignore) {
          setStatistics({
            totalProducts: data.statistics?.totalProducts ?? 0,
            totalStudents: data.statistics?.totalStudents ?? 0,
            totalOrders: data.statistics?.totalOrders ?? 0,
            pendingOrders: data.statistics?.pendingOrders ?? 0,
          });

          setRecentOrders(data.recentOrders || []);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Unable to load dashboard");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      ignore = true;
    };
  }, []);

  const formatAmount = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount || 0);
  };

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="admin-main">
      {/* DASHBOARD HEADER */}
      <header className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome to your StudentMart overview</p>
        </div>

        <button
          onClick={loadDashboard}
          className="refresh-button"
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </header>

      {/* ERROR MESSAGE */}
      {error && <div className="admin-error">{error}</div>}

      {/* STATISTICS */}
      <section className="admin-stats">
        <div className="admin-stat-card products-stat">
          <div className="stat-icon">📦</div>
          <div>
            <h3>Total Products</h3>
            <p>{loading ? "..." : statistics.totalProducts}</p>
          </div>
        </div>

        <div className="admin-stat-card students-stat">
          <div className="stat-icon">👨‍🎓</div>
          <div>
            <h3>Total Students</h3>
            <p>{loading ? "..." : statistics.totalStudents}</p>
          </div>
        </div>

        <div className="admin-stat-card orders-stat">
          <div className="stat-icon">🛒</div>
          <div>
            <h3>Total Orders</h3>
            <p>{loading ? "..." : statistics.totalOrders}</p>
          </div>
        </div>

        <div className="admin-stat-card pending-stat">
          <div className="stat-icon">⏳</div>
          <div>
            <h3>Pending Orders</h3>
            <p>{loading ? "..." : statistics.pendingOrders}</p>
          </div>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="admin-quick-actions">
        <h2>Quick Actions</h2>

        <div className="quick-actions-grid">
          <Link to="/admin/add-product" className="quick-action-card">
            <span>➕</span>
            <div>
              <h3>Add Product</h3>
              <p>Add a new product to StudentMart</p>
            </div>
          </Link>

          <Link to="/admin/products" className="quick-action-card">
            <span>📦</span>
            <div>
              <h3>Manage Products</h3>
              <p>View and manage available products</p>
            </div>
          </Link>

          <Link to="/admin/users" className="quick-action-card">
            <span>👥</span>
            <div>
              <h3>Manage Students</h3>
              <p>View and manage student accounts</p>
            </div>
          </Link>

          <Link to="/admin/orders" className="quick-action-card">
            <span>🛍️</span>
            <div>
              <h3>Manage Orders</h3>
              <p>View and update customer orders</p>
            </div>
          </Link>
        </div>
      </section>

      {/* RECENT ORDERS */}
      <section className="admin-recent-orders">
        <div className="recent-orders-header">
          <div>
            <h2>Recent Orders</h2>
            <p>Latest five orders placed by students</p>
          </div>

          <Link to="/admin/orders" className="view-all-orders">
            View All
          </Link>
        </div>

        {loading ? (
          <p className="dashboard-message">Loading recent orders...</p>
        ) : recentOrders.length === 0 ? (
          <p className="dashboard-message">No orders found.</p>
        ) : (
          <div className="recent-orders-table-wrapper">
            <table className="recent-orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Student Name</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td title={order._id}>
                      #{order._id.slice(-8).toUpperCase()}
                    </td>

                    <td>{order.student?.name || "Student unavailable"}</td>

                    <td>{formatAmount(order.totalAmount)}</td>

                    <td>{formatDate(order.createdAt)}</td>

                    <td>
                      <span
                        className={`recent-order-status ${String(
                          order.status || "",
                        ).toLowerCase()}`}
                      >
                        {order.status || "Unknown"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminDashboard;
