import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api.js";
import "./AdminOrders.css";

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  async function fetchOrders() {
    try {
      setLoading(true);
      setError("");

      const data = await api("/orders");
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await api("/orders");

        if (active) {
          setOrders(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load orders");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  async function updateStatus(orderId, status) {
    try {
      setUpdating(orderId);
      setError("");

      const data = await api(`/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId
            ? {
                ...order,
                status: data.order?.status || status,
              }
            : order,
        ),
      );
    } catch (err) {
      setError(err.message || "Unable to update status");
      await fetchOrders();
    } finally {
      setUpdating("");
    }
  }

  function getStatusClass(status) {
    if (status === "Placed") return "placed";
    if (status === "Packed") return "packed";
    if (status === "Delivered") return "delivered";
    return "";
  }

  function formatDate(date) {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN");
  }

  function formatTime(date) {
    if (!date) return "-";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }

  function getAddress(address) {
    if (!address) return "Address unavailable";

    if (typeof address === "string") return address;

    return (
      [address.address, address.city, address.pincode, address.country]
        .filter(Boolean)
        .join(", ") || "Address unavailable"
    );
  }

  return (
    <div className="orders-layout">
      <aside className="orders-sidebar">
        <div className="sidebar-brand">
          <h2>StudentMart</h2>
        </div>

        <nav className="sidebar-menu">
          <Link to="/add-product" className="sidebar-link">
            📦 Manage Products
          </Link>

          <Link to="/admin/orders" className="sidebar-link active">
            📋 Manage Orders
            <span className="sidebar-count">{orders.length}</span>
          </Link>

          <Link to="/admin/users" className="sidebar-link">
            👥 Manage Users
          </Link>
        </nav>
      </aside>

      <main className="orders-main">
        <header className="orders-header">
          <div>
            <h1>Manage Orders</h1>
            <p>StudentMart Admin Control Center</p>
          </div>

          <button
            className="refresh-orders"
            onClick={fetchOrders}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </header>

        <section className="customer-orders">
          <h2>📋 Customer Orders ({orders.length})</h2>

          {error && <p className="orders-error">{error}</p>}

          {loading ? (
            <p className="orders-message">Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="orders-message">No orders available.</p>
          ) : (
            orders.map((order) => (
              <article className="order-card" key={order._id}>
                <div className="order-top">
                  <div className="order-heading">
                    <h3>ORD-{order._id.slice(-12).toUpperCase()}</h3>

                    <div className="order-date">
                      {formatDate(order.createdAt)} |{" "}
                      {formatTime(order.createdAt)}
                    </div>
                  </div>

                  <div className="order-right">
                    <strong className="order-price">
                      ₹{Number(order.totalAmount || 0).toFixed(2)}
                    </strong>

                    <select
                      className={`status-select ${getStatusClass(
                        order.status,
                      )}`}
                      value={order.status || "Placed"}
                      disabled={updating === order._id}
                      onChange={(e) => updateStatus(order._id, e.target.value)}
                    >
                      <option value="Placed">Placed</option>
                      <option value="Packed">Packed</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </div>
                </div>

                {updating === order._id && (
                  <p className="updating-text">Updating status...</p>
                )}

                <div className="order-customer">
                  <p>
                    <strong>Placed By:</strong>{" "}
                    {order.student?.name || "Student"}
                    {" · "}
                    {order.student?.phone || "Phone unavailable"}
                  </p>

                  <p>
                    <strong>Delivery Address:</strong>{" "}
                    {getAddress(order.deliveryAddress)}
                  </p>
                </div>

                <p className="order-items">
                  <strong>Items:</strong>{" "}
                  {order.items?.map((item, index) => (
                    <span key={index}>
                      {item.name} (×{item.quantity})
                      {index < order.items.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
