import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api.js";
import "./MyOrders.css";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchOrders() {
      try {
        const data = await api("/orders/my-orders");

        if (active) {
          setOrders(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load your orders");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchOrders();

    return () => {
      active = false;
    };
  }, []);

  function getStatusClass(status) {
    if (status === "Placed") return "placed";
    if (status === "Packed") return "packed";
    if (status === "Delivered") return "delivered";
    return "";
  }

  function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  }

  function getDeliveryAddress(address) {
    if (!address) return "Delivery address unavailable";

    if (typeof address === "string") return address;

    return [address.address, address.city, address.pincode, address.country]
      .filter(Boolean)
      .join(", ");
  }

  return (
    <div className="my-orders-page">
      <main className="my-orders-container">
        <header className="my-orders-header">
          <div>
            <h1>My Orders 📦</h1>
            <p>Track your placed orders and live status</p>
          </div>

          <Link to="/products" className="back-products-button">
            ← Back to Products
          </Link>
        </header>

        {loading && <p className="my-orders-message">Loading your orders...</p>}

        {error && <p className="my-orders-error">{error}</p>}

        {!loading && !error && orders.length === 0 && (
          <section className="empty-orders">
            <h3>No orders yet</h3>
            <p>Your placed orders will appear here.</p>

            <Link to="/products" className="explore-products-button">
              Explore Products
            </Link>
          </section>
        )}

        {!loading && !error && orders.length > 0 && (
          <section className="my-orders-list">
            {orders.map((order) => (
              <article className="student-order-card" key={order._id}>
                <div className="student-order-top">
                  <div className="student-order-heading">
                    <h3>ORD-{order._id.slice(-12).toUpperCase()}</h3>

                    <span className="student-order-date">
                      {formatDate(order.createdAt)}
                    </span>
                  </div>

                  <div className="student-order-right">
                    <span
                      className={`student-status ${getStatusClass(
                        order.status,
                      )}`}
                    >
                      {order.status || "Placed"}
                    </span>

                    <strong className="student-order-price">
                      ₹{Number(order.totalAmount || 0).toFixed(0)}
                    </strong>
                  </div>
                </div>

                <div className="student-delivery-details">
                  <strong>Deliver To:</strong>{" "}
                  {order.deliveryAddress?.name || "Student"}
                  {" · "}
                  {getDeliveryAddress(order.deliveryAddress)}
                </div>

                <p className="student-order-items">
                  <strong>Items:</strong>{" "}
                  {order.items?.map((item, index) => (
                    <span key={index}>
                      {item.name} (×{item.quantity})
                      {index < order.items.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
