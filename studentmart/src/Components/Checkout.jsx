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

function getCity(place) {
  return (
    place.city ||
    place.town ||
    place.village ||
    place.municipality ||
    place.city_district ||
    ""
  );
}

function getCompleteAddress(place) {
  const parts = [
    place.house_number,
    place.road,
    place.neighbourhood,
    place.suburb,
    place.village,
    place.town,
    place.city,
    place.state_district,
    place.state,
    place.postcode,
    place.country,
  ];

  return [...new Set(parts.filter(Boolean))].join(", ");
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
    latitude: "",
    longitude: "",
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
      setMessage(
        "Your browser does not support location detection. Please enter your address manually.",
      );
      return;
    }

    setLocationLoading(true);
    setMessage("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const accuracy = position.coords.accuracy;

        if (accuracy > 1000) {
          setMessage(
            `Location accuracy is approximately ${Math.round(
              accuracy,
            )} metres. This is not accurate enough to fill your delivery address. Please enter your address manually or try your mobile phone.`,
          );

          setLocationLoading(false);
          return;
        }

        try {
          setMessage("Finding your address...");

          const url = new URL("https://nominatim.openstreetmap.org/reverse");

          url.searchParams.set("format", "jsonv2");
          url.searchParams.set("lat", latitude);
          url.searchParams.set("lon", longitude);
          url.searchParams.set("zoom", "18");
          url.searchParams.set("addressdetails", "1");

          const response = await fetch(url.toString(), {
            headers: {
              "Accept-Language": "en",
            },
          });

          if (!response.ok) {
            throw new Error(
              "Address service is unavailable. Please enter your address manually.",
            );
          }

          const data = await response.json();
          const place = data.address || {};

          if (place.country_code?.toLowerCase() !== "in") {
            throw new Error(
              "The detected location is not in India. Please enter your address manually.",
            );
          }

          const city = getCity(place);
          const completeAddress = getCompleteAddress(place);

          if (!completeAddress || !city) {
            throw new Error(
              "Complete address could not be detected. Please enter it manually.",
            );
          }

          setAddress((old) => ({
            ...old,
            address: completeAddress,
            city,
            pincode: place.postcode || "",
            latitude,
            longitude,
          }));

          setMessage(
            `Location detected with approximately ${Math.round(
              accuracy,
            )} metres accuracy. Please verify the address before ordering.`,
          );
        } catch (error) {
          setMessage(error.message || "Unable to detect your address.");
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        let errorMessage =
          "Unable to detect location. Please enter your address manually.";

        if (error.code === 1) {
          errorMessage =
            "Location permission denied. Please allow location access.";
        } else if (error.code === 2) {
          errorMessage =
            "Your device could not determine your location. Please enter your address manually.";
        } else if (error.code === 3) {
          errorMessage = "Location request timed out. Please try again.";
        }

        setMessage(errorMessage);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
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

    if (
      !address.name.trim() ||
      !address.phone.trim() ||
      !address.address.trim() ||
      !address.city.trim() ||
      !address.pincode.trim()
    ) {
      setMessage("Please fill in all delivery details.");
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
      window.dispatchEvent(new Event("cartUpdated"));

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
          style={styles.location}
          onClick={useLiveAddress}
          disabled={locationLoading}
        >
          {locationLoading ? "Detecting Location..." : "📍 Use Live Address"}
        </button>

        {message && <p style={styles.message}>{message}</p>}

        <form onSubmit={placeOrder}>
          <label style={styles.label}>Full Name</label>
          <input
            style={styles.input}
            name="name"
            placeholder="Enter your full name"
            value={address.name}
            onChange={updateField}
            required
          />

          <label style={styles.label}>Phone Number</label>
          <input
            style={styles.input}
            name="phone"
            type="tel"
            placeholder="Enter phone number"
            value={address.phone}
            onChange={updateField}
            required
          />

          <label style={styles.label}>Complete Delivery Address</label>
          <textarea
            style={styles.textarea}
            name="address"
            placeholder="House number, street, locality, state and country"
            value={address.address}
            onChange={updateField}
            required
          />

          <label style={styles.label}>City / Town</label>
          <input
            style={styles.input}
            name="city"
            placeholder="Enter city"
            value={address.city}
            onChange={updateField}
            required
          />

          <label style={styles.label}>PIN Code</label>
          <input
            style={styles.input}
            name="pincode"
            placeholder="Enter PIN code"
            value={address.pincode}
            onChange={updateField}
            required
          />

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
    boxSizing: "border-box",
  },

  card: {
    maxWidth: "550px",
    margin: "auto",
    background: "white",
    padding: "30px",
    borderRadius: "14px",
    boxShadow: "0 4px 15px #0001",
  },

  label: {
    display: "block",
    marginTop: "12px",
    fontWeight: "600",
    color: "#334155",
  },

  input: {
    width: "100%",
    padding: "13px",
    margin: "7px 0",
    border: "1px solid #ccc",
    borderRadius: "7px",
    boxSizing: "border-box",
  },

  textarea: {
    width: "100%",
    minHeight: "90px",
    padding: "13px",
    margin: "7px 0",
    border: "1px solid #ccc",
    borderRadius: "7px",
    boxSizing: "border-box",
    resize: "vertical",
    fontFamily: "Arial, sans-serif",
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
    lineHeight: 1.6,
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
