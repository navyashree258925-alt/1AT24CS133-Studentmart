import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api.js";

function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("cart") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export default function Checkout() {
  const navigate = useNavigate();

  const [cart] = useState(getCart);

  const [address, setAddress] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    pincode: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0,
  );

  function updateField(e) {
    setAddress((old) => ({
      ...old,
      [e.target.name]: e.target.value,
    }));
  }

  function useLiveAddress() {
    if (!navigator.geolocation) {
      setMessage("Location is not supported by this browser.");
      return;
    }

    setLocationLoading(true);
    setMessage("Requesting your current location...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        try {
          setMessage("Finding your complete delivery address...");

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            {
              headers: {
                "Accept-Language": "en",
              },
            },
          );

          if (!response.ok) {
            throw new Error("Unable to convert your location into an address.");
          }

          const data = await response.json();
          const place = data.address || {};

          const completeAddress = data.display_name || "";

          const city =
            place.city ||
            place.town ||
            place.village ||
            place.municipality ||
            place.county ||
            "";

          setAddress((old) => ({
            ...old,
            address: completeAddress || old.address,
            city: city || old.city,
            pincode: place.postcode || old.pincode,
            latitude,
            longitude,
          }));

          setMessage(
            "Your complete address was detected. Please verify the details before placing your order.",
          );
        } catch (error) {
          setAddress((old) => ({
            ...old,
            latitude,
            longitude,
          }));

          setMessage(
            error.message ||
              "Location detected, but the address could not be retrieved. Please enter it manually.",
          );
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        let errorMessage =
          "Unable to get your location. Please enter your address manually.";

        if (error.code === 1) {
          errorMessage =
            "Location permission was denied. Allow location access in your browser settings and try again.";
        } else if (error.code === 2) {
          errorMessage =
            "Your current location could not be detected. Please try again.";
        } else if (error.code === 3) {
          errorMessage = "Location request timed out. Please try again.";
        }

        setMessage(errorMessage);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }

  async function placeOrder(e) {
    e.preventDefault();

    if (cart.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const items = cart.map((item) => ({
        productId: item._id,
        quantity: Number(item.quantity || 1),
      }));

      const result = await api("/orders", {
        method: "POST",
        body: JSON.stringify({
          items,
          deliveryAddress: address,
        }),
      });

      localStorage.removeItem("cart");

      setMessage(result.message || "Order placed successfully!");

      navigate("/my-orders");
    } catch (error) {
      setMessage(error.message || "Unable to place your order.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1>Checkout</h1>

        <p>Enter your delivery details to place your order.</p>

        <button
          type="button"
          style={{
            ...styles.location,
            opacity: locationLoading ? 0.7 : 1,
          }}
          onClick={useLiveAddress}
          disabled={locationLoading}
        >
          {locationLoading ? "Detecting Location..." : "📍 Use Live Address"}
        </button>

        {message && <p style={styles.message}>{message}</p>}

        <form onSubmit={placeOrder}>
          {["name", "phone", "address", "city", "pincode"].map((field) => (
            <input
              key={field}
              style={styles.input}
              name={field}
              placeholder={
                field === "name"
                  ? "Full Name"
                  : field === "phone"
                    ? "Phone Number"
                    : field === "address"
                      ? "Complete Delivery Address"
                      : field === "city"
                        ? "City"
                        : "Pincode"
              }
              value={address[field]}
              onChange={updateField}
              required
            />
          ))}

          <h3>Total: ₹{total.toFixed(2)}</h3>

          <button
            type="submit"
            style={{
              ...styles.submit,
              opacity: loading || cart.length === 0 ? 0.6 : 1,
            }}
            disabled={loading || cart.length === 0}
          >
            {loading ? "Placing Order..." : "Place Order"}
          </button>
        </form>

        <Link to="/cart">Back to Cart</Link>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f1f5f9",
    padding: "35px 15px",
  },

  card: {
    maxWidth: "550px",
    margin: "auto",
    background: "white",
    padding: "30px",
    borderRadius: "14px",
    boxShadow: "0 4px 15px #0001",
  },

  input: {
    width: "100%",
    padding: "13px",
    margin: "9px 0",
    border: "1px solid #ccc",
    borderRadius: "7px",
    boxSizing: "border-box",
  },

  location: {
    background: "#16a34a",
    color: "white",
    padding: "12px 18px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    marginBottom: "12px",
  },

  message: {
    fontSize: "13px",
    color: "#334155",
    lineHeight: 1.5,
  },

  submit: {
    width: "100%",
    padding: "14px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    marginBottom: "15px",
  },
};
