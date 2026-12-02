import { Link } from "react-router-dom";
import "./Home.css";

export default function Home() {
  return (
    <div className="home-page">
      {/* NAVBAR */}
      <nav className="home-navbar">
        <Link to="/" className="home-logo">
          <span className="logo-icon">🛍️</span>
          Student<span>Mart</span>
        </Link>

        <div className="home-nav-links">
          <Link to="/about">About</Link>
          <Link to="/contact">Contact Us</Link>
          <Link to="/signin">Sign In</Link>
          <Link to="/register" className="signup-link">
            Sign Up
          </Link>
        </div>
      </nav>

      {/* HERO SECTION */}
      <main className="home-hero">
        <div className="home-hero-text">
          <p className="home-tagline">YOUR CAMPUS SHOPPING DESTINATION</p>

          <h1>
            Welcome to
            <span>StudentMart</span>
          </h1>

          <p className="home-description">
            Everything students need, all in one place. Discover stationery,
            books, calculators and other essential products for your campus
            life.
          </p>

          <div className="home-buttons">
            <Link to="/signin" className="home-primary-btn">
              🛒 Start Shopping →
            </Link>

            <Link to="/about" className="home-secondary-btn">
              Explore More
            </Link>
          </div>
        </div>

        {/* REALISTIC STATIONERY IMAGE */}
        <div className="home-stationery">
          <img
            src="/studentmart-study-desk.png"
            alt="StudentMart stationery and study desk"
          />
        </div>
      </main>

      {/* FEATURES SECTION */}
      <section className="home-features">
        <div className="home-feature">
          <span>🚚</span>
          <div>
            <h3>Fast Delivery</h3>
            <p>Across Campus</p>
          </div>
        </div>

        <div className="home-feature">
          <span>🛡️</span>
          <div>
            <h3>Secure Shopping</h3>
            <p>Your Data Safe</p>
          </div>
        </div>

        <div className="home-feature">
          <span>🎧</span>
          <div>
            <h3>24/7 Support</h3>
            <p>Always Here</p>
          </div>
        </div>

        <div className="home-feature">
          <span>🎁</span>
          <div>
            <h3>Best Offers</h3>
            <p>Save More</p>
          </div>
        </div>
      </section>
    </div>
  );
}
