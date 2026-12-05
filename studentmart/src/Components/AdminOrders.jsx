import { useEffect, useState } from "react";
import api from "../api.js";
import "./AdminOrders.css";

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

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

      setSelectedInvoice((previous) =>
        previous?._id === orderId
          ? { ...previous, status: data.order?.status || status }
          : previous,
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

  function getOrderId(order) {
    return `ORD-${order._id.slice(-12).toUpperCase()}`;
  }

  function getInvoiceNumber(order) {
    return `INV-${order._id.slice(-8).toUpperCase()}`;
  }

  function getItemPrice(item) {
    return Number(item.price || item.product?.price || 0);
  }

  function getItemName(item) {
    return item.name || item.product?.name || "Product";
  }

  function getItemQuantity(item) {
    return Number(item.quantity || 0);
  }

  function printInvoice() {
    window.print();
  }

  return (
    <div className="orders-layout">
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
            ↻ {loading ? "Refreshing..." : "Refresh"}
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
                    <h3>{getOrderId(order)}</h3>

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
                      {getItemName(item)} (×{getItemQuantity(item)})
                      {index < order.items.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>

                <button
                  type="button"
                  className="view-invoice-btn"
                  onClick={() => setSelectedInvoice(order)}
                >
                  🧾 View Invoice
                </button>
              </article>
            ))
          )}
        </section>

        {selectedInvoice && (
          <div className="invoice-overlay">
            <div className="invoice-modal">
              <div className="invoice-actions">
                <button
                  type="button"
                  className="invoice-print-btn"
                  onClick={printInvoice}
                >
                  ⬇ Print / Save PDF
                </button>

                <button
                  type="button"
                  className="invoice-close-btn"
                  onClick={() => setSelectedInvoice(null)}
                >
                  ✕ Close
                </button>
              </div>

              <div className="invoice-paper">
                <div className="invoice-brand">
                  <h1>StudentMart</h1>
                  <p>STUDENT SHOPPING STORE</p>
                </div>

                <div className="invoice-title">
                  <h2>INVOICE</h2>
                  <p>{getInvoiceNumber(selectedInvoice)}</p>
                </div>

                <div className="invoice-details">
                  <div>
                    <h3>Bill To</h3>
                    <p>{selectedInvoice.student?.name || "Student"}</p>
                    <p>
                      {selectedInvoice.student?.phone || "Phone unavailable"}
                    </p>
                    <p>{getAddress(selectedInvoice.deliveryAddress)}</p>
                  </div>

                  <div>
                    <h3>Order Details</h3>
                    <p>
                      <strong>Order ID:</strong> {getOrderId(selectedInvoice)}
                    </p>
                    <p>
                      <strong>Invoice No:</strong>{" "}
                      {getInvoiceNumber(selectedInvoice)}
                    </p>
                    <p>
                      <strong>Date:</strong>{" "}
                      {formatDate(selectedInvoice.createdAt)}
                    </p>
                    <p>
                      <strong>Time:</strong>{" "}
                      {formatTime(selectedInvoice.createdAt)}
                    </p>
                  </div>
                </div>

                <table className="invoice-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Qty</th>
                      <th>Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedInvoice.items?.map((item, index) => (
                      <tr key={index}>
                        <td>{getItemName(item)}</td>
                        <td>₹{getItemPrice(item).toFixed(2)}</td>
                        <td>{getItemQuantity(item)}</td>
                        <td>
                          ₹
                          {(getItemPrice(item) * getItemQuantity(item)).toFixed(
                            2,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="invoice-total">
                  <p>
                    <strong>Total Amount</strong>
                    <strong>
                      ₹{Number(selectedInvoice.totalAmount || 0).toFixed(2)}
                    </strong>
                  </p>
                </div>

                <div className="invoice-status">
                  <p>
                    <strong>Order Status:</strong>{" "}
                    {selectedInvoice.status || "Placed"}
                  </p>
                  <p>
                    <strong>Payment Status:</strong>{" "}
                    {selectedInvoice.paymentStatus ||
                      selectedInvoice.payment?.status ||
                      "Not provided"}
                  </p>
                </div>

                <div className="invoice-footer">
                  <h3>Thank you for shopping with StudentMart!</h3>
                  <p>We appreciate your order.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <style>{`
        .view-invoice-btn {
          margin-top: 15px;
          padding: 10px 18px;
          border: none;
          border-radius: 7px;
          background: #263b64;
          color: white;
          cursor: pointer;
          font-weight: 600;
        }

        .invoice-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(0, 0, 0, 0.65);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          overflow-y: auto;
        }

        .invoice-modal {
          width: 100%;
          max-width: 850px;
          max-height: 95vh;
          overflow-y: auto;
          background: white;
          border-radius: 12px;
          padding: 20px;
        }

        .invoice-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-bottom: 15px;
        }

        .invoice-actions button {
          padding: 10px 16px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 600;
        }

        .invoice-print-btn {
          background: #263b64;
          color: white;
        }

        .invoice-close-btn {
          background: #eeeeee;
          color: #333333;
        }

        .invoice-paper {
          color: #222;
          padding: 35px;
          border: 1px solid #dddddd;
          background: white;
        }

        .invoice-brand {
          text-align: center;
          padding-bottom: 18px;
          border-bottom: 2px solid #263b64;
        }

        .invoice-brand h1 {
          color: #263b64;
          margin: 0;
          font-size: 30px;
        }

        .invoice-brand p {
          margin: 5px 0;
          letter-spacing: 2px;
          font-size: 11px;
        }

        .invoice-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 25px 0;
        }

        .invoice-title h2 {
          margin: 0;
          font-size: 25px;
        }

        .invoice-title p {
          font-weight: 700;
        }

        .invoice-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 25px;
          margin-bottom: 30px;
        }

        .invoice-details h3 {
          color: #263b64;
          margin-bottom: 10px;
        }

        .invoice-details p {
          margin: 6px 0;
          overflow-wrap: anywhere;
        }

        .invoice-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }

        .invoice-table th,
        .invoice-table td {
          padding: 12px 8px;
          border-bottom: 1px solid #dddddd;
          text-align: left;
        }

        .invoice-table th {
          background: #f1f3f7;
          color: #263b64;
        }

        .invoice-total {
          display: flex;
          justify-content: flex-end;
        }

        .invoice-total p {
          width: 260px;
          display: flex;
          justify-content: space-between;
          border-top: 2px solid #263b64;
          padding-top: 15px;
          font-size: 18px;
        }

        .invoice-status {
          margin-top: 25px;
          padding: 15px;
          background: #f5f6f8;
        }

        .invoice-footer {
          text-align: center;
          margin-top: 40px;
          border-top: 1px solid #dddddd;
          padding-top: 20px;
        }

        .invoice-footer h3 {
          color: #263b64;
        }

        @media print {
          body * {
            visibility: hidden !important;
          }

          .invoice-overlay,
          .invoice-overlay * {
            visibility: visible !important;
          }

          .invoice-overlay {
            position: absolute;
            inset: 0;
            display: block;
            padding: 0;
            background: white;
            overflow: visible;
          }

          .invoice-modal {
            max-width: none;
            max-height: none;
            overflow: visible;
            padding: 0;
            border-radius: 0;
          }

          .invoice-actions {
            display: none !important;
          }

          .invoice-paper {
            border: none;
            padding: 15mm;
          }

          @page {
            size: A4;
            margin: 10mm;
          }
        }

        @media (max-width: 600px) {
          .invoice-paper {
            padding: 15px;
          }

          .invoice-details {
            grid-template-columns: 1fr;
          }

          .invoice-table th,
          .invoice-table td {
            padding: 8px 4px;
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  );
}
