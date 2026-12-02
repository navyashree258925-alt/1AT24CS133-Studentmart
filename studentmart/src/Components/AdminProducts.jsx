import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, API_URL } from "../api.js";
import "./Products.css";

export default function AdminProducts() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const BACKEND_URL = API_URL.replace(/\/api\/?$/, "");

  // SAME PRODUCT IMAGE HANDLING AS STUDENT PAGE
  function getFallbackProductImage(product) {
    const name = (product.name || "").trim().toLowerCase();

    if (name === "calculator") {
      return "https://i5-images.massmart.co.za/asr/e0505684-d4c1-40b1-949b-3b18b3c82034.282513c7e5f8f6440689aa0c2b341cb0.jpeg?odnBg=FFFFFF&odnHeight=636&odnWidth=694";
    }

    if (name === "scientific calculator") {
      return "https://ik.imagekit.io/fepy/cdn/catalog/product/7/0/70707-pcs-1.jpg";
    }

    if (name === "study notebook" || name === "notebook") {
      return "https://s.alicdn.com/@sc04/kf/He5c22793e6d242ba96dedaf2e5bbf4ad3/China-Stationery-Cheap-Bulk-Wholesale-Custom-School-Student-Classmate-Notebooks.jpg";
    }

    if (name === "a4 sheets" || name === "a4 sheet") {
      return "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=500";
    }

    return "";
  }

  function getProductImage(product) {
    const savedImage = (product.imageUrl || "").trim();

    if (savedImage) {
      if (/^https?:\/\//i.test(savedImage)) {
        return savedImage;
      }

      const imagePath = savedImage.startsWith("/")
        ? savedImage
        : `/${savedImage}`;

      return `${BACKEND_URL}${imagePath}`;
    }

    return getFallbackProductImage(product);
  }

  function getProductPrice(product) {
    const name = (product.name || "").trim().toLowerCase();

    if (name === "calculator") return 199;
    if (name === "scientific calculator") return 899;
    if (name === "study notebook" || name === "notebook") return 120;

    return Number(product.price || 0);
  }

  // LOAD PRODUCTS
  async function loadProducts() {
    try {
      setLoading(true);
      setError("");

      const response = await api("/products");

      const productList = Array.isArray(response)
        ? response
        : response?.products || response?.data || response?.items || [];

      if (!Array.isArray(productList)) {
        throw new Error("Invalid products response.");
      }

      setProducts(productList);
    } catch (err) {
      setError(err.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function fetchProducts() {
      try {
        const response = await api("/products");

        const productList = Array.isArray(response)
          ? response
          : response?.products || response?.data || response?.items || [];

        if (!Array.isArray(productList)) {
          throw new Error("Invalid products response.");
        }

        if (isMounted) {
          setProducts(productList);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load products.");
          setProducts([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  // ADD TO CART - SAME LOGIC AS STUDENT PAGE
  function addToCart(product) {
    if (Number(product.stock) <= 0) {
      setMessage("This product is currently out of stock.");
      return;
    }

    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      const existing = cart.find((item) => item._id === product._id);

      if (existing) {
        if (Number(existing.quantity) >= Number(product.stock)) {
          setMessage("Maximum available stock reached.");
          return;
        }

        existing.quantity = Number(existing.quantity || 0) + 1;
        existing.name = product.name;
        existing.price = getProductPrice(product);
        existing.stock = Number(product.stock);
        existing.imageUrl = getProductImage(product);
      } else {
        cart.push({
          _id: product._id,
          name: product.name,
          price: getProductPrice(product),
          stock: Number(product.stock),
          imageUrl: getProductImage(product),
          quantity: 1,
        });
      }

      localStorage.setItem("cart", JSON.stringify(cart));

      setMessage(`${product.name} added to your cart!`);
      setError("");
    } catch {
      setMessage("Unable to add product to cart.");
    }
  }

  // DELETE PRODUCT - ADMIN ONLY
  async function deleteProduct(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${product.name}?`,
    );

    if (!confirmed) return;

    try {
      await api(`/products/${product._id}`, {
        method: "DELETE",
      });

      setProducts((previous) =>
        previous.filter((item) => item._id !== product._id),
      );

      setMessage(`${product.name} deleted successfully.`);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to delete product.");
    }
  }

  // PRODUCT IMAGE ERROR HANDLING
  function handleImageError(event, product) {
    const image = event.currentTarget;

    if (!image.dataset.fallbackAttempted) {
      image.dataset.fallbackAttempted = "true";

      const fallbackImage = getFallbackProductImage(product);

      if (fallbackImage && fallbackImage !== image.src) {
        image.src = fallbackImage;
        return;
      }
    }

    image.style.display = "none";

    const placeholder = image.parentElement?.querySelector(
      ".product-placeholder",
    );

    if (placeholder) {
      placeholder.style.display = "flex";
    }
  }

  // CATEGORIES
  const categories = [
    "All",
    ...new Set(products.map((product) => product.category).filter(Boolean)),
  ];

  // SEARCH, CATEGORY AND SORTING
  const filteredProducts = products
    .filter((product) => {
      const name = (product.name || "").toLowerCase();
      const description = (product.description || "").toLowerCase();
      const searchText = search.toLowerCase();

      const searchMatch =
        name.includes(searchText) || description.includes(searchText);

      const categoryMatch = category === "All" || product.category === category;

      return searchMatch && categoryMatch;
    })
    .sort((a, b) => {
      if (sort === "low") {
        return getProductPrice(a) - getProductPrice(b);
      }

      if (sort === "high") {
        return getProductPrice(b) - getProductPrice(a);
      }

      return 0;
    });

  return (
    <main className="workspace-content products-content admin-products-content">
      {/* HEADER */}
      <header className="products-header">
        <div>
          <span className="products-eyebrow">STUDENT MARKETPLACE</span>
          <h1>Manage Products</h1>
          <p>View and manage all StudentMart products.</p>
        </div>

        <button
          type="button"
          className="products-add-button"
          onClick={() => navigate("/admin/add-product")}
        >
          + Add Product
        </button>
      </header>

      {/* MESSAGES */}
      {message && <div className="products-alert success-alert">{message}</div>}

      {error && <div className="products-alert error-alert">{error}</div>}

      {/* SEARCH AND FILTERS */}
      <section className="products-toolbar">
        <div className="search-box">
          <span>⌕</span>

          <input
            type="text"
            placeholder="Search for products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {categories.map((item) => (
            <option key={item} value={item}>
              {item === "All" ? "All Categories" : item}
            </option>
          ))}
        </select>

        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="default">Default Order</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>

        <button type="button" onClick={loadProducts}>
          Refresh
        </button>
      </section>

      {/* PRODUCT DISPLAY */}
      {loading ? (
        <div className="products-empty">
          <h2>Loading products...</h2>
          <p>Please wait while products are loaded.</p>
        </div>
      ) : error && products.length === 0 ? (
        <div className="products-empty">
          <h2>Unable to load products</h2>
          <p>{error}</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="products-empty">
          <div className="empty-icon">📦</div>
          <h2>No products found</h2>
          <p>Try another search or category.</p>

          <button
            type="button"
            className="products-add-button"
            onClick={() => navigate("/admin/add-product")}
          >
            + Add Product
          </button>
        </div>
      ) : (
        <>
          <div className="products-list-heading">
            <div>
              <h2>Explore Items</h2>
              <p>{filteredProducts.length} products available</p>
            </div>

            <span>STUDENT PICKS ✦</span>
          </div>

          {/* PRODUCT CARDS */}
          <div className="product-grid">
            {filteredProducts.map((product) => {
              const inStock = Number(product.stock) > 0;
              const imageUrl = getProductImage(product);
              const displayPrice = getProductPrice(product);

              return (
                <article className="product-card" key={product._id}>
                  {/* PRODUCT IMAGE */}
                  <div className="product-image-wrapper">
                    <div
                      className="product-placeholder"
                      style={{
                        display: imageUrl ? "none" : "flex",
                      }}
                    >
                      <span>📦</span>
                      <small>Image unavailable</small>
                    </div>

                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        className="product-image"
                        loading="lazy"
                        onError={(event) => handleImageError(event, product)}
                      />
                    )}
                  </div>

                  {/* PRODUCT DETAILS */}
                  <div className="product-card-body">
                    <h3 className="product-name">{product.name}</h3>

                    <div className="product-price">
                      ₹{displayPrice.toLocaleString("en-IN")}
                    </div>

                    <div className="product-stock-row">
                      <span>{product.category || "Other"}</span>

                      <span className={inStock ? "in-stock" : "out-stock"}>
                        {inStock ? `${product.stock} in stock` : "Out of stock"}
                      </span>
                    </div>

                    {/* VIEW DETAILS AND ADD TO CART */}
                    <div className="product-actions">
                      <Link
                        to={`/products/${product._id}`}
                        className="product-details-button"
                      >
                        View Details
                      </Link>

                      <button
                        type="button"
                        className="product-cart-button"
                        disabled={!inStock}
                        onClick={() => addToCart(product)}
                      >
                        {inStock ? "Add to Cart" : "Unavailable"}
                      </button>
                    </div>

                    {/* ADMIN-ONLY DELETE BUTTON */}
                    <button
                      type="button"
                      className="admin-delete-product-button"
                      onClick={() => deleteProduct(product)}
                    >
                      Delete Product
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
