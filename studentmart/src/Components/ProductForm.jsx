import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function ProductForm() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isEditing = Boolean(id);
  const isAdminPage = location.pathname.startsWith("/admin");

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [description, setDescription] = useState("");

  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditing);

  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");

  const student = (() => {
    try {
      return JSON.parse(localStorage.getItem("student") || "null");
    } catch {
      return null;
    }
  })();

  // LOAD PRODUCT FOR EDITING
  useEffect(() => {
    if (!isEditing) return;

    let active = true;

    async function loadProduct() {
      try {
        const data = await api(`/products/${id}`);
        const product = data.product || data;

        if (!active) return;

        setName(product.name || "");
        setPrice(String(product.price ?? ""));
        setCategory(product.category || "");
        setStock(String(product.stock ?? ""));
        setDescription(product.description || "");

        const existingImage =
          product.imageUrl || product.image || product.imagePath || "";

        setImageUrl(existingImage);
        setImagePreview(existingImage);
        setError("");
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load product.");
        }
      } finally {
        if (active) setFetching(false);
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [id, isEditing]);

  // CLEAN UP IMAGE PREVIEW
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  // IMAGE URL CHANGE
  function handleUrlChange(e) {
    const url = e.target.value;

    setImageUrl(url);
    setImageFile(null);
    setImagePreview(url);
    setError("");

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // IMAGE FILE UPLOAD
  function handleImageChange(e) {
    const file = e.target.files?.[0];

    setError("");

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    if (!file) {
      setImageFile(null);
      setImagePreview(imageUrl);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, WEBP or GIF image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    const preview = URL.createObjectURL(file);
    previewUrlRef.current = preview;

    setImageFile(file);
    setImageUrl("");
    setImagePreview(preview);
  }

  // SAVE PRODUCT
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const numericPrice = Number(price);
    const numericStock = Number(stock);

    if (!name.trim() || !category.trim() || !description.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    if (
      stock.trim() === "" ||
      !Number.isInteger(numericStock) ||
      numericStock < 0
    ) {
      setError("Stock must be a non-negative whole number.");
      return;
    }

    if (!isEditing && !imageFile && !imageUrl.trim()) {
      setError("Please paste an image URL or select an image file.");
      return;
    }

    if (imageUrl.trim()) {
      try {
        const parsedUrl = new URL(imageUrl.trim());

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error();
        }
      } catch {
        setError("Please enter a valid image URL.");
        return;
      }
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("price", String(numericPrice));
      formData.append("category", category.trim());
      formData.append("stock", String(numericStock));
      formData.append("description", description.trim());

      if (imageFile) {
        formData.append("image", imageFile);
      } else if (imageUrl.trim()) {
        formData.append("imageUrl", imageUrl.trim());
      }

      const data = await api(isEditing ? `/products/${id}` : "/products", {
        method: isEditing ? "PUT" : "POST",
        body: formData,
      });

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }

      // RETURN TO THE CORRECT PRODUCTS PAGE
      const destination = isAdminPage ? "/admin/products" : "/products";

      navigate(destination, {
        state: {
          message:
            data.message ||
            (isEditing
              ? "Product updated successfully!"
              : "Product added successfully!"),
        },
      });
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setLoading(false);
    }
  }

  if (fetching) {
    return <div className="workspace-content">Loading product...</div>;
  }

  return (
    <main className="workspace-content">
      <div className="topbar">
        <h1>{isEditing ? "Edit Product" : "Add New Product"}</h1>

        {!isAdminPage && student?.usn && (
          <span className="usn-badge">{student.usn}</span>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="workspace-card" style={{ maxWidth: "700px" }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Product Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter product name"
              required
            />
          </div>

          <div className="form-group">
            <label>Price (₹) *</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              min="0.01"
              step="0.01"
              placeholder="Enter price"
              required
            />
          </div>

          <div className="form-group">
            <label>Category *</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Example: books, stationery"
              required
            />
          </div>

          <div className="form-group">
            <label>Stock Available *</label>
            <input
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              min="0"
              step="1"
              placeholder="Enter available quantity"
              required
            />
          </div>

          <div className="form-group">
            <label>Product Image URL</label>
            <input
              type="url"
              value={imageUrl}
              onChange={handleUrlChange}
              placeholder="https://example.com/product-image.jpg"
            />
            <small style={{ color: "#64748b" }}>
              Paste a direct link to an image, or select an image below.
            </small>
          </div>

          <div style={{ textAlign: "center", margin: "12px 0" }}>
            <strong>OR</strong>
          </div>

          <div className="form-group">
            <label>Choose Image From Computer</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageChange}
            />
            <small style={{ color: "#64748b" }}>
              JPG, PNG, WEBP or GIF. Maximum 5 MB.
            </small>
          </div>

          {imagePreview && (
            <div style={{ margin: "15px 0" }}>
              <p>Image Preview:</p>
              <img
                src={imagePreview}
                alt="Product preview"
                onError={() =>
                  setError(
                    "This image cannot be displayed. Check the image link.",
                  )
                }
                style={{
                  width: "180px",
                  height: "150px",
                  objectFit: "contain",
                  border: "1px solid #ddd",
                  borderRadius: "8px",
                  padding: "8px",
                }}
              />
            </div>
          )}

          <div className="form-group">
            <label>Description *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your product"
              rows="3"
              required
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ padding: "10px 24px" }}
          >
            {loading
              ? "Saving..."
              : isEditing
                ? "Update Product"
                : "Add Product"}
          </button>
        </form>
      </div>
    </main>
  );
}
