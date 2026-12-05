import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../api.js";
import "./Cart.css";

const BACKEND_URL = API_URL.replace(/\/api\/?$/, "");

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

function getSavedWishlist() {
  try {
    const savedWishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");

    return Array.isArray(savedWishlist) ? savedWishlist : [];
  } catch {
    return [];
  }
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

  const [wishlist, setWishlist] = useState(getSavedWishlist);

  const [message, setMessage] = useState("");

  const student = (() => {
    try {
      return JSON.parse(localStorage.getItem("student") || "null");
    } catch {
      return null;
    }
  })();

  // Listen for Wishlist changes made on the Products page.
  useEffect(() => {
    function updateWishlist() {
      setWishlist(getSavedWishlist());
    }

    window.addEventListener("wishlistUpdated", updateWishlist);
    window.addEventListener("storage", updateWishlist);

    return () => {
      window.removeEventListener("wishlistUpdated", updateWishlist);
      window.removeEventListener("storage", updateWishlist);
    };
  }, []);

  // Save cart
  function saveCart(updatedCart) {
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));

    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new Event("cartUpdated"));
  }

  // Save Wishlist
  function saveWishlist(updatedWishlist) {
    setWishlist(updatedWishlist);
    localStorage.setItem("wishlist", JSON.stringify(updatedWishlist));

    window.dispatchEvent(new Event("wishlistUpdated"));
  }

  // Update cart quantity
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

  // Remove product from cart
  function removeItem(id) {
    const updated = cart.filter((item) => item._id !== id);
    saveCart(updated);
  }

  // Remove product from Wishlist
  function removeWishlistItem(id) {
    const updated = wishlist.filter((item) => String(item._id) !== String(id));

    saveWishlist(updated);
    setMessage("Product removed from Wishlist.");

    setTimeout(() => setMessage(""), 2500);
  }

  // Add Wishlist product to cart
  function addWishlistToCart(product) {
    try {
      const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");

      const updatedCart = Array.isArray(savedCart) ? [...savedCart] : [];

      const existingItem = updatedCart.find(
        (item) => String(item._id) === String(product._id),
      );

      const stock = Number(product.stock);
      const currentQuantity = existingItem
        ? Number(existingItem.quantity) || 1
        : 0;

      if (Number.isFinite(stock) && stock <= currentQuantity) {
        setMessage("Available stock limit reached.");
        return;
      }

      if (existingItem) {
        existingItem.quantity = currentQuantity + 1;
        existingItem.stock = stock;
      } else {
        updatedCart.push({
          _id: product._id,
          name: product.name,
          price: Number(product.price) || 0,
          stock: stock,
          quantity: 1,
          imageUrl: product.imageUrl || "",
        });
      }

      saveCart(updatedCart);

      // Remove from Wishlist after adding to cart.
      const updatedWishlist = wishlist.filter(
        (item) => String(item._id) !== String(product._id),
      );

      saveWishlist(updatedWishlist);

      setMessage(`${product.name} added to Shopping Cart!`);

      setTimeout(() => setMessage(""), 2500);
    } catch {
      setMessage("Unable to add product to cart.");
    }
  }

  // Handle broken image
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
    <div className="cart-workspace">
      <main
        className="workspace-content cart-content"
        style={{
          marginLeft: 0,
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
        }}
      >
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
              <div className="cart-items">
                {cart.map((item) => {
                  const quantity = Number(item.quantity) || 1;
                  const price = Number(item.price) || 0;
                  const stock = Number(item.stock);
                  const imageUrl = getCartImage(item.imageUrl, item.name);

                  return (
                    <div className="cart-row" key={item._id}>
                      <div className="cart-item-info">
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

              <div className="cart-total">
                <span>Total Price:</span>
                <strong>₹{total.toFixed(2)}</strong>
              </div>

              <p className="cart-total-items">Total items: {cartCount}</p>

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

          {/* WISHLIST SECTION */}
          <div style={styles.wishlistSection}>
            <div style={styles.wishlistHeading}>
              <div>
                <h2 style={styles.wishlistTitle}>♡ My Wishlist</h2>

                <p style={styles.wishlistSubtitle}>
                  Products you have saved for later.
                </p>
              </div>

              <span style={styles.wishlistCount}>
                {wishlist.length} {wishlist.length === 1 ? "Item" : "Items"}
              </span>
            </div>

            {message && (
              <div className="products-alert success-alert">{message}</div>
            )}

            {wishlist.length === 0 ? (
              <div style={styles.wishlistEmpty}>
                <div style={{ fontSize: "35px" }}>♡</div>

                <h3>Your Wishlist is empty</h3>

                <p>Click the heart on a product to save it here.</p>

                <Link
                  to="/products"
                  className="btn-banner"
                  style={{ display: "inline-block" }}
                >
                  Explore Products
                </Link>
              </div>
            ) : (
              <div style={styles.wishlistItems}>
                {wishlist.map((item) => {
                  const imageUrl = getCartImage(item.imageUrl, item.name);

                  const price = Number(item.price) || 0;
                  const stock = Number(item.stock);
                  const inStock = stock > 0;

                  return (
                    <div key={item._id} style={styles.wishlistRow}>
                      <div style={styles.wishlistProduct}>
                        <div style={styles.wishlistImageBox}>
                          {imageUrl && (
                            <img
                              src={imageUrl}
                              alt={item.name}
                              style={styles.wishlistImage}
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

                        <div style={styles.wishlistDetails}>
                          <h3>{item.name}</h3>

                          <strong>₹{price.toFixed(2)}</strong>

                          <p
                            style={{
                              color: inStock ? "#15803d" : "#dc2626",
                              margin: "5px 0",
                              fontSize: "13px",
                            }}
                          >
                            {inStock ? `In Stock: ${stock}` : "Out of Stock"}
                          </p>
                        </div>
                      </div>

                      <div style={styles.wishlistActions}>
                        <button
                          type="button"
                          style={styles.addWishlistButton}
                          onClick={() => addWishlistToCart(item)}
                          disabled={!inStock}
                        >
                          Add to Cart
                        </button>

                        <button
                          type="button"
                          style={styles.removeWishlistButton}
                          onClick={() => removeWishlistItem(item._id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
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

  wishlistSection: {
    marginTop: "35px",
    paddingTop: "25px",
    borderTop: "1px solid #e5e7eb",
  },

  wishlistHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "20px",
  },

  wishlistTitle: {
    margin: 0,
    fontSize: "22px",
    color: "#064c50",
  },

  wishlistSubtitle: {
    margin: "6px 0 0",
    color: "#777",
    fontSize: "14px",
  },

  wishlistCount: {
    background: "#fce7f3",
    color: "#be185d",
    padding: "7px 13px",
    borderRadius: "20px",
    fontSize: "13px",
    fontWeight: "bold",
  },

  wishlistEmpty: {
    textAlign: "center",
    padding: "30px 15px",
    background: "#fafafa",
    borderRadius: "10px",
  },

  wishlistItems: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },

  wishlistRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    padding: "15px",
    border: "1px solid #e5e7eb",
    borderRadius: "10px",
  },

  wishlistProduct: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    flex: "1 1 220px",
    minWidth: 0,
  },

  wishlistImageBox: {
    width: "85px",
    height: "85px",
    flexShrink: 0,
    borderRadius: "8px",
    overflow: "hidden",
    background: "#f5f5f5",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  wishlistImage: {
    width: "100%",
    height: "100%",
    objectFit: "contain",
  },

  wishlistDetails: {
    minWidth: 0,
  },

  wishlistActions: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },

  addWishlistButton: {
    background: "#064c50",
    color: "#ffffff",
    border: "none",
    padding: "10px 14px",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "bold",
  },

  removeWishlistButton: {
    background: "#ffffff",
    color: "#dc2626",
    border: "1px solid #dc2626",
    padding: "10px 14px",
    borderRadius: "7px",
    cursor: "pointer",
  },
};
