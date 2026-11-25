import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, API_URL } from "../api.js";
import Logout from "./Logout.jsx";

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

// Convert image path into complete backend URL
function getProductImage(imageUrl) {
  if (!imageUrl) return "";

  const savedImage = String(imageUrl).trim();

  if (/^https?:\/\//i.test(savedImage)) {
    return savedImage;
  }

  return `${BACKEND_URL}${savedImage.startsWith("/") ? "" : "/"}${savedImage}`;
}

export default function ProductDetails() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);

  const [cartCount, setCartCount] = useState(() => {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");

      return Array.isArray(cart)
        ? cart.reduce((total, item) => total + Number(item.quantity || 1), 0)
        : 0;
    } catch {
      return 0;
    }
  });

  const student = (() => {
    try {
      return JSON.parse(localStorage.getItem("student") || "null");
    } catch {
      return null;
    }
  })();

  // UPDATE CART COUNT
  useEffect(() => {
    function updateCartCount() {
      try {
        const cart = JSON.parse(localStorage.getItem("cart") || "[]");

        setCartCount(
          Array.isArray(cart)
            ? cart.reduce(
                (total, item) => total + Number(item.quantity || 1),
                0,
              )
            : 0,
        );
      } catch {
        setCartCount(0);
      }
    }

    window.addEventListener("storage", updateCartCount);
    window.addEventListener("cartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, []);

  // FETCH PRODUCT DETAILS
  useEffect(() => {
    let active = true;

    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");
        setProduct(null);
        setImageFailed(false);

        const data = await api(`/products/${id}`);

        if (active) {
          setProduct(data.product || data);
        }
      } catch (err) {
        if (active) {
          setProduct(null);
          setError(err.message || "Unable to load product details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchProduct();

    return () => {
      active = false;
    };
  }, [id]);

  // ADD TO CART
  function addToCart() {
    if (!product || Number(product.stock) <= 0) {
      return;
    }

    try {
      const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
      const cart = Array.isArray(savedCart) ? savedCart : [];

      const existing = cart.find((item) => item._id === product._id);

      const productImage =
        getProductImage(product.imageUrl) || getFallbackImage(product.name);

      if (existing) {
        if (Number(existing.quantity || 1) >= Number(product.stock)) {
          setError("Maximum available stock reached.");
          setMessage("");
          return;
        }

        existing.quantity = Number(existing.quantity || 1) + 1;
        existing.imageUrl = productImage;
        existing.price = Number(product.price);
        existing.stock = Number(product.stock);
      } else {
        cart.push({
          _id: product._id,
          name: product.name,
          price: Number(product.price),
          quantity: 1,
          stock: Number(product.stock),
          imageUrl: productImage,
        });
      }

      localStorage.setItem("cart", JSON.stringify(cart));

      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new Event("cartUpdated"));

      setCartCount(
        cart.reduce((total, item) => total + Number(item.quantity || 1), 0),
      );

      setError("");
      setMessage("Product added to cart successfully!");
    } catch {
      setError("Unable to add product to cart.");
      setMessage("");
    }
  }

  // PRODUCT IMAGE
  const imageUrl = product
    ? getProductImage(product.imageUrl) || getFallbackImage(product.name)
    : "";

  // Handle broken image and try backup
  function handleImageError(event) {
    const image = event.currentTarget;
    const fallback = getFallbackImage(product?.name);

    if (
      fallback &&
      image.src !== fallback &&
      !image.dataset.fallbackAttempted
    ) {
      image.dataset.fallbackAttempted = "true";
      image.src = fallback;
      return;
    }

    setImageFailed(true);
  }

  return (
    <div className="workspace">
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

          <Link to="/products" className="active">
            📦 Available Products
          </Link>

          <Link to="/add-product">➕ Add Product</Link>

          <Link to="/cart">🛒 Shopping Cart ({cartCount})</Link>

          <Link to="/my-orders">📋 My Orders</Link>
        </nav>

        <div className="sidebar-logout">
          <Logout />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="workspace-content">
        <div className="topbar">
          <div>
            <h1>Product Details</h1>
            <p>View complete product information.</p>
          </div>

          {student?.usn && <span className="usn-badge">{student.usn}</span>}
        </div>

        {message && <div className="alert alert-success">{message}</div>}

        {error && <div className="alert alert-error">{error}</div>}

        <section className="workspace-card">
          {loading ? (
            <p>Loading product details...</p>
          ) : !product ? (
            <div className="empty-state">
              <h3>Product not found</h3>
              <p>This product may have been removed or is unavailable.</p>
            </div>
          ) : (
            <div className="product-info">
              {/* PRODUCT IMAGE */}
              {imageUrl && !imageFailed ? (
                <img
                  src={imageUrl}
                  alt={product.name}
                  className="product-image"
                  onError={handleImageError}
                />
              ) : (
                <div className="product-image-placeholder">
                  📦
                  <p>No Image Available</p>
                </div>
              )}

              <h2>{product.name}</h2>

              <p className="product-price">
                ₹{(Number(product.price) || 0).toFixed(2)}
              </p>

              <p>
                <strong>Category:</strong> {product.category || "Not specified"}
              </p>

              <p>
                <strong>Description:</strong>{" "}
                {product.description || "No description available."}
              </p>

              <p className="product-stock">
                {Number(product.stock) > 0
                  ? `Available Stock: ${product.stock}`
                  : "Out of Stock"}
              </p>

              <button
                type="button"
                className="btn-workspace"
                disabled={Number(product.stock) <= 0}
                onClick={addToCart}
              >
                {Number(product.stock) > 0 ? "Add to Cart" : "Out of Stock"}
              </button>
            </div>
          )}

          <div style={{ marginTop: "20px" }}>
            <Link to="/products">← Back to Products</Link>
          </div>
        </section>
      </main>
    </div>
  );
}
