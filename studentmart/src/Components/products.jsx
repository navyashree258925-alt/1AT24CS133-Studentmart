import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, API_URL } from "../api.js";
import "./Products.css";

const BACKEND_URL = API_URL.replace(/\/api\/?$/, "");

function getFallbackImage(product) {
  const name = String(product.name || "").toLowerCase();

  if (name.includes("scientific calculator")) {
    return "https://ik.imagekit.io/fepy/cdn/catalog/product/7/0/70707-pcs-1.jpg";
  }

  if (name.includes("calculator")) {
    return "https://i5-images.massmart.co.za/asr/e0505684-d4c1-40b1-949b-3b18b3c82034.282513c7e5f8f6440689aa0c2b341cb0.jpeg?odnBg=FFFFFF&odnHeight=636&odnWidth=694";
  }

  if (
    name.includes("graph book") ||
    name.includes("notebook") ||
    name.includes("study book")
  ) {
    return "https://s.alicdn.com/@sc04/kf/He5c22793e6d242ba96dedaf2e5bbf4ad3/China-Stationery-Cheap-Bulk-Wholesale-Custom-School-Student-Classmate-Notebooks.jpg";
  }

  return "";
}

function getProductImage(product) {
  const savedImage = String(product.imageUrl || "").trim();

  if (/^https?:\/\//i.test(savedImage)) {
    return savedImage;
  }

  if (savedImage) {
    const imagePath = savedImage.startsWith("/")
      ? savedImage
      : `/${savedImage}`;

    return `${BACKEND_URL}${imagePath}`;
  }

  return getFallbackImage(product);
}

function getProductPrice(product) {
  const price = Number(product.price);
  return Number.isFinite(price) ? price : 0;
}

function cleanVoiceSearch(text) {
  return text
    .trim()
    .replace(/^(please\s+)?(search\s+for|search|find|show\s+me|show)\s+/i, "")
    .trim();
}

function getSavedWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem("wishlist") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export default function Products() {
  const location = useLocation();
  const recognitionRef = useRef(null);

  const [userRole] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return user.role || localStorage.getItem("role") || "";
    } catch {
      return localStorage.getItem("role") || "";
    }
  });

  const isAdmin = userRole.toLowerCase() === "admin";

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [addingToCartId, setAddingToCartId] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [wishlist, setWishlist] = useState(getSavedWishlist);

  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await api("/products");

        const allProducts = Array.isArray(data)
          ? data
          : Array.isArray(data?.products)
            ? data.products
            : [];

        if (active) {
          setProducts(allProducts);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load products.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [location.key]);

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

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;

        try {
          recognitionRef.current.abort();
        } catch {
          // Recognition may already be stopped.
        }

        recognitionRef.current = null;
      }
    };
  }, []);

  function toggleWishlist(product) {
    try {
      const savedWishlist = getSavedWishlist();

      const alreadySaved = savedWishlist.some(
        (item) => String(item._id) === String(product._id),
      );

      let updatedWishlist;

      if (alreadySaved) {
        updatedWishlist = savedWishlist.filter(
          (item) => String(item._id) !== String(product._id),
        );

        setMessage(`${product.name} removed from Wishlist.`);
      } else {
        const wishlistProduct = {
          _id: product._id,
          name: product.name,
          price: getProductPrice(product),
          stock: Number(product.stock || 0),
          imageUrl: getProductImage(product),
        };

        updatedWishlist = [...savedWishlist, wishlistProduct];

        setMessage(`${product.name} added to Wishlist!`);
      }

      localStorage.setItem("wishlist", JSON.stringify(updatedWishlist));
      setWishlist(updatedWishlist);

      window.dispatchEvent(new Event("wishlistUpdated"));
      window.dispatchEvent(new Event("storage"));

      setTimeout(() => setMessage(""), 2500);
    } catch {
      setMessage("Unable to update Wishlist.");
    }
  }

  const categories = useMemo(() => {
    return [
      "All",
      ...new Set(products.map((product) => product.category).filter(Boolean)),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search.trim()) {
      result = result.filter((product) =>
        String(product.name || "")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      );
    }

    if (category !== "All") {
      result = result.filter((product) => product.category === category);
    }

    if (sort === "low") {
      result.sort((a, b) => getProductPrice(a) - getProductPrice(b));
    } else if (sort === "high") {
      result.sort((a, b) => getProductPrice(b) - getProductPrice(a));
    }

    return result;
  }, [products, search, category, sort]);

  function startVoiceSearch() {
    if (!SpeechRecognition) {
      setMessage(
        "Voice search is not supported in this browser. Please use Google Chrome or Microsoft Edge.",
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = "en-IN";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setMessage("Listening... Speak the product name.");
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const productName = cleanVoiceSearch(transcript);

        if (productName) {
          setSearch(productName);
          setMessage(`Voice search: ${productName}`);
        } else {
          setMessage("No product name detected. Please try again.");
        }
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed") {
          setMessage(
            "Microphone permission denied. Please allow microphone access in your browser.",
          );
        } else if (event.error === "no-speech") {
          setMessage("No speech detected. Please try again.");
        } else {
          setMessage("Voice search failed. Please try again.");
        }

        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setMessage("Unable to start voice search. Please try again.");
    }
  }

  async function addToCart(product) {
    if (addingToCartId) return;

    if (Number(product.stock) <= 0) {
      setMessage("This product is out of stock.");
      return;
    }

    try {
      setAddingToCartId(product._id);
      setError("");
      setMessage("");

      const response = await api(`/products/${product._id}/add-to-cart`, {
        method: "POST",
      });

      const updatedProduct = response.product;

      if (!updatedProduct) {
        throw new Error("Unable to update product stock.");
      }

      const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
      const cart = Array.isArray(savedCart) ? savedCart : [];

      const existingItem = cart.find(
        (item) => String(item._id) === String(product._id),
      );

      const productImage = getProductImage(product);

      if (existingItem) {
        existingItem.quantity = Number(existingItem.quantity || 1) + 1;
        existingItem.price = getProductPrice(updatedProduct);
        existingItem.imageUrl = productImage;
      } else {
        cart.push({
          _id: product._id,
          name: product.name,
          price: getProductPrice(updatedProduct),
          stock: Number(product.stock),
          quantity: 1,
          imageUrl: productImage,
        });
      }

      localStorage.setItem("cart", JSON.stringify(cart));

      setProducts((previousProducts) =>
        previousProducts.map((item) =>
          String(item._id) === String(updatedProduct._id)
            ? updatedProduct
            : item,
        ),
      );

      setMessage(
        `${product.name} added to cart! Remaining stock: ${updatedProduct.stock}`,
      );

      window.dispatchEvent(new Event("cartUpdated"));
      window.dispatchEvent(new Event("storage"));

      setTimeout(() => setMessage(""), 2500);
    } catch (err) {
      setMessage(err.message || "Unable to add product to cart.");
    } finally {
      setAddingToCartId("");
    }
  }

  async function handleDeleteProduct(product) {
    if (!isAdmin) {
      setError("Only Admin users can delete products.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${product.name}?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(product._id);
      setError("");
      setMessage("");

      const data = await api(`/products/${product._id}`, {
        method: "DELETE",
      });

      setProducts((previousProducts) =>
        previousProducts.filter((item) => item._id !== product._id),
      );

      setMessage(data.message || "Product deleted successfully!");
    } catch (err) {
      setError(err.message || "Unable to delete product.");
    } finally {
      setDeletingId("");
    }
  }

  function handleImageError(event, product) {
    const image = event.currentTarget;

    if (!image.dataset.fallbackAttempted) {
      image.dataset.fallbackAttempted = "true";

      const fallback = getFallbackImage(product);

      if (fallback && fallback !== image.src) {
        image.src = fallback;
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

  return (
    <main
      className="workspace-content products-content"
      style={{
        marginLeft: 0,
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      <header className="products-header">
        <div>
          <span className="products-eyebrow">STUDENTMART</span>
          <h1>Available Products</h1>
          <p>Find the stationery and study products you need.</p>
        </div>

        {isAdmin && (
          <Link
            to="/admin/add-product"
            className="product-cart-button"
            style={{
              textDecoration: "none",
              padding: "12px 18px",
              display: "inline-block",
            }}
          >
            + Add Product
          </Link>
        )}
      </header>

      <div className="products-toolbar">
        <div
          className="search-box"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span>⌕</span>

          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
            }}
          />

          <button
            type="button"
            onClick={startVoiceSearch}
            title={
              isListening ? "Stop voice search" : "Search using your voice"
            }
            aria-label={
              isListening ? "Stop voice search" : "Start voice search"
            }
            style={{
              border: "none",
              background: isListening ? "#dc2626" : "#064c50",
              color: "white",
              borderRadius: "8px",
              padding: "9px 12px",
              cursor: "pointer",
              fontSize: "18px",
              flexShrink: 0,
            }}
          >
            {isListening ? "■" : "🎤"}
          </button>
        </div>

        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item === "All" ? "All Categories" : item}
            </option>
          ))}
        </select>

        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="default">Sort by Price</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      {message && <div className="products-alert success-alert">{message}</div>}

      {error && <div className="products-alert error-alert">{error}</div>}

      <div className="products-list-heading">
        <div>
          <h2>Our Products</h2>
          <p>Browse our available products.</p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
            flexWrap: "wrap",
          }}
        >
          <Link
            to="/cart"
            style={{
              color: "#064c50",
              fontWeight: 800,
              textDecoration: "none",
              fontSize: "17px",
            }}
          >
            ♡ Wishlist ({wishlist.length})
          </Link>

          <span>{filteredProducts.length} PRODUCTS</span>
        </div>
      </div>

      {loading ? (
        <p>Loading products...</p>
      ) : error && products.length === 0 ? (
        <p>Unable to display products.</p>
      ) : filteredProducts.length === 0 ? (
        <p>No products found.</p>
      ) : (
        <div className="product-grid">
          {filteredProducts.map((product) => {
            const imageUrl = getProductImage(product);
            const stockCount = Number(product.stock || 0);
            const inStock = stockCount > 0;

            const isWishlisted = wishlist.some(
              (item) => String(item._id) === String(product._id),
            );

            return (
              <article className="product-card" key={product._id}>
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

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    title={
                      isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"
                    }
                    aria-label={
                      isWishlisted
                        ? `Remove ${product.name} from Wishlist`
                        : `Add ${product.name} to Wishlist`
                    }
                    style={{
                      position: "absolute",
                      top: "10px",
                      right: "10px",
                      zIndex: 5,
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      border: "none",
                      background: "#ffffff",
                      color: isWishlisted ? "#e53935" : "#555555",
                      fontSize: "23px",
                      lineHeight: 1,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 2px 7px rgba(0,0,0,0.18)",
                    }}
                  >
                    {isWishlisted ? "♥" : "♡"}
                  </button>

                  {product.category && (
                    <span className="product-category-label">
                      {product.category}
                    </span>
                  )}
                </div>

                <div className="product-card-body">
                  <h3 className="product-name">{product.name}</h3>

                  <div className="product-price">
                    ₹{getProductPrice(product).toFixed(2)}
                  </div>

                  <div className="product-stock-row">
                    {inStock ? (
                      <span className="in-stock">In Stock ({stockCount})</span>
                    ) : (
                      <span className="out-stock">Out of Stock (0)</span>
                    )}
                  </div>

                  <div className="product-actions">
                    <Link
                      to={`/products/${product._id}`}
                      className="product-details-button"
                    >
                      View Details
                    </Link>

                    <button
                      className="product-cart-button"
                      onClick={() => addToCart(product)}
                      disabled={!inStock || addingToCartId === product._id}
                    >
                      {addingToCartId === product._id
                        ? "Adding..."
                        : inStock
                          ? "Add to Cart"
                          : "Out of Stock"}
                    </button>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      className="product-delete-button"
                      onClick={() => handleDeleteProduct(product)}
                      disabled={deletingId === product._id}
                      style={{
                        width: "100%",
                        marginTop: "10px",
                        padding: "10px",
                        backgroundColor: "#c0392b",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                      }}
                    >
                      {deletingId === product._id
                        ? "Deleting..."
                        : "Delete Product"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
