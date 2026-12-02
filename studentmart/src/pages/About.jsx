import "./About.css";

export default function About() {
  return (
    <div className="about-page">
      {/* HERO SECTION */}
      <section className="about-hero">
        <div className="about-content">
          <h1>Welcome to StudentMart</h1>
          <h2>Your Campus Shopping Partner</h2>

          <p>
            StudentMart is an online shopping platform designed especially for
            students. We make it easy for students to explore products, find
            what they need, and shop conveniently.
          </p>
        </div>

        <div className="about-image">
          <img
            src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800"
            alt="Students studying together"
          />
        </div>
      </section>

      {/* WHAT WE OFFER */}
      <section className="about-section">
        <h2>What We Offer</h2>

        <div className="about-cards">
          <div className="about-card">
            <h3>🛍️ Easy Shopping</h3>
            <p>Browse and purchase products easily from one platform.</p>
          </div>

          <div className="about-card">
            <h3>📚 Student Essentials</h3>
            <p>Find useful products for your academic and daily needs.</p>
          </div>

          <div className="about-card">
            <h3>🚚 Easy Ordering</h3>
            <p>Enjoy a simple shopping and order management experience.</p>
          </div>
        </div>
      </section>

      {/* OUR MISSION */}
      <section className="about-mission">
        <h2>Our Mission</h2>

        <p>
          Our mission is to make shopping simple, convenient, and accessible for
          every student through a user-friendly online platform.
        </p>
      </section>

      {/* FOOTER */}
      <section className="about-footer">
        <h2>Shop Smart. Learn Better. Live Better.</h2>
        <p>StudentMart – Made for Students, Built for Convenience.</p>
      </section>
    </div>
  );
}
