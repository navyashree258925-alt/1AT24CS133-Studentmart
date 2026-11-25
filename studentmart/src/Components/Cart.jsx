import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../api.js";
import Logout from "./Logout.jsx";
import "./Cart.css";

const BACKEND_URL = API_URL.replace(/\/api\/?$/, "");

// Backup images for products
function getFallbackImage(name) {
  const productName = String(name || "").toLowerCase();

  if (productName.includes("scientific calculator")) {
    return "https://ik.imagekit.io/fepy/cdn/catalog/product/7/0/70707-pcs-1.jpg";
  }

  if (productName.includes("calculator")) {
    return "https://i5-images.massmart.co.za/asr/e0505684-d4c1-40b1-949b-3b18b3c82034.282513c7e5f8f6440689aa0c2b341cb0.jpeg?odnBg=FFFFFF&odnHeight=636&odnWidth=694";
  }

  if (
    productName.includes("graph book") ||
    productName.includes("notebook") ||
    productName.includes("study book")
  ) {
    return "https://s.alicdn.com/@sc04/kf/He5c22793e6d242ba96dedaf2e5bbf4ad3/China-Stationery-Cheap-Bulk-Wholesale-Custom-School-Student-Classmate-Notebooks.jpg";
  }

  return "";
}

// Convert image path into complete URL
function getCartImage(imageUrl, productName) {
  if (imageUrl) {
    const image = String(imageUrl).trim();

    if (/^https?:\/\//i.test(image)) {
      return image;
    }

    if (image) {
      const imagePath = image.startsWith("/") ? image : `/${image}`;
      return `${BACKEND_URL}${imagePath}`;
    }
  }

  return getFallbackImage(productName);
}

export default function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(() => {
    try {
      const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
      return Array.isArray(savedCart) ? savedCart : [];
    } catch {
      return [];
    }
  });

  const student = (() => {
    try {
      return JSON.parse(localStorage.getItem("student") || "null");
    } catch {
      return null;
    }
  })();

  // Save cart
  function saveCart(updatedCart) {
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));

    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new Event("cartUpdated"));
  }

  // Update quantity
  function updateQty(id, delta) {
    const updated = cart.map((item) => {
      if (item._id !== id) return item;

      const currentQty = Number(item.quantity) || 1;
      const availableStock = Number(item.stock);
      const newQty = currentQty + delta;

      if (newQty < 1) return item;

      if (Number.isFinite(availableStock) && newQty > availableStock) {
        return item;
      }

      return {
        ...item,
        quantity: newQty,
      };
    });

    saveCart(updated);
  }

  // Remove product
  function removeItem(id) {
    const updated = cart.filter((item) => item._id !== id);
    saveCart(updated);
  }

  // Handle broken image and try backup image
  function handleImageError(event, item) {
    const image = event.currentTarget;

    if (!image.dataset.fallbackAttempted) {
      image.dataset.fallbackAttempted = "true";

      const fallback = getFallbackImage(item.name);

      if (fallback && image.src !== fallback) {
        image.src = fallback;
        return;
      }
    }

    image.style.display = "none";

    const placeholder = image.parentElement?.querySelector(
      ".cart-img-placeholder",
    );

    if (placeholder) {
      placeholder.style.display = "flex";
    }
  }

  // Cart count
  const cartCount = cart.reduce(
    (total, item) => total + (Number(item.quantity) || 1),
    0,
  );

  // Total price
  const total = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * (Number(item.quantity) || 1),
    0,
  );

  return (
    <div className="workspace cart-workspace">
      {/* SIDEBAR */}
      <aside className="sidebar">
        {/* STUDENTMART BRAND - TEXT ONLY */}
        <div
          className="sidebar-brand-box"
          style={{
            background: "transparent",
            boxShadow: "none",
            padding: "10px 6px",
          }}
        >
          <h2
            className="sidebar-brand"
            style={{
              color: "#ffffff",
              background: "transparent",
              boxShadow: "none",
              fontSize: "24px",
              fontWeight: "bold",
              margin: 0,
            }}
          >
            StudentMart
          </h2>
        </div>

        <p className="sidebar-heading">STUDENT WORKSPACE</p>

        <nav className="sidebar-nav">
          <Link to="/dashboard">📊 Dashboard</Link>

          <Link to="/profile">👤 My Profile</Link>

          <Link to="/products">📦 View Products</Link>

          <Link to="/add-product">➕ Add Product</Link>

          <Link to="/cart" className="active">
            🛒 Shopping Cart ({cartCount})
          </Link>

          <Link to="/my-orders">📋 My Orders</Link>
        </nav>

        <div className="sidebar-logout">
          <Logout />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="workspace-content cart-content">
        <div className="topbar">
          <div>
            <span className="cart-eyebrow">STUDENT MARKETPLACE</span>

            <h1>Shopping Cart</h1>

            <p>Review your selected products.</p>
          </div>

          {student?.usn && <span className="usn-badge">{student.usn}</span>}
        </div>

        <div className="workspace-card cart-card">
          <h2 className="cart-section-title">Your Shopping Cart</h2>

          {cart.length === 0 ? (
            <div className="cart-empty">
              <div className="cart-empty-icon">🛒</div>

              <h3>Your cart is empty</h3>

              <p>Explore products and add your favourite items.</p>

              <Link to="/products" className="btn-banner">
                Browse Products
              </Link>
            </div>
          ) : (
            <>
              {/* CART ITEMS */}
              <div className="cart-items">
                {cart.map((item) => {
                  const quantity = Number(item.quantity) || 1;
                  const price = Number(item.price) || 0;
                  const stock = Number(item.stock);
                  const imageUrl = getCartImage(item.imageUrl, item.name);

                  return (
                    <div className="cart-row" key={item._id}>
                      <div className="cart-item-info">
                        {/* PRODUCT IMAGE */}
                        <div className="cart-image-box">
                          {imageUrl && (
                            <img
                              src={imageUrl}
                              alt={item.name}
                              className="cart-img"
                              onError={(event) => handleImageError(event, item)}
                            />
                          )}

                          <div
                            className="cart-img-placeholder"
                            style={{
                              display: imageUrl ? "none" : "flex",
                            }}
                          >
                            📦
                          </div>
                        </div>

                        {/* PRODUCT DETAILS */}
                        <div className="cart-product-details">
                          <h3>{item.name}</h3>

                          <p className="cart-unit-price">
                            ₹{price.toFixed(2)} × {quantity}
                          </p>

                          <p className="cart-subtotal">
                            Subtotal: ₹{(price * quantity).toFixed(2)}
                          </p>
                        </div>
                      </div>

                      {/* QUANTITY AND REMOVE */}
                      <div className="cart-item-actions">
                        <div className="qty-controls">
                          <button
                            type="button"
                            onClick={() => updateQty(item._id, -1)}
                            disabled={quantity <= 1}
                          >
                            -
                          </button>

                          <span>{quantity}</span>

                          <button
                            type="button"
                            onClick={() => updateQty(item._id, 1)}
                            disabled={
                              Number.isFinite(stock) && quantity >= stock
                            }
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item._id)}
                          className="cart-remove-button"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* TOTAL */}
              <div className="cart-total">
                <span>Total Price:</span>

                <strong>₹{total.toFixed(2)}</strong>
              </div>

              <p className="cart-total-items">Total items: {cartCount}</p>

              {/* CHECKOUT BUTTON */}
              <div style={styles.checkoutBox}>
                <button
                  type="button"
                  style={styles.checkoutButton}
                  onClick={() => navigate("/checkout")}
                >
                  Proceed to Checkout →
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

const styles = {
  checkoutBox: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: "25px",
  },

  checkoutButton: {
    background: "#15803d",
    color: "white",
    border: "none",
    padding: "15px 28px",
    borderRadius: "9px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },
};
