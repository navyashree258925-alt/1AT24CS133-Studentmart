import "./Contact.css";

export default function Contact() {
  const handleSubmit = (e) => {
    e.preventDefault();

    const form = e.target;
    const name = form.name.value;
    const email = form.email.value;
    const message = form.message.value;

    const subject = encodeURIComponent("StudentMart Contact Enquiry");
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    );

    window.location.href = `mailto:studentmart@example.com?subject=${subject}&body=${body}`;

    form.reset();
  };

  return (
    <div className="contact-page">
      <h1 className="contact-title">Contact Us</h1>

      <div className="contact-container">
        {/* LEFT SIDE - CONTACT FORM */}
        <div className="contact-form-section">
          <form onSubmit={handleSubmit}>
            <div className="contact-input-group">
              <label htmlFor="name">Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                placeholder="Enter your name"
                required
              />
            </div>

            <div className="contact-input-group">
              <label htmlFor="email">E-mail</label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="contact-input-group">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                name="message"
                placeholder="Write your message..."
                rows="3"
                required
              />
            </div>

            <button type="submit" className="contact-submit-btn">
              Contact Us
            </button>
          </form>
        </div>

        {/* RIGHT SIDE - CONTACT INFORMATION */}
        <div className="contact-info-section">
          <div className="contact-info-item">
            <div className="contact-icon">✉</div>
            <div>
              <h3>Email Us</h3>
              <p>studentmart@example.com</p>
            </div>
          </div>

          <div className="contact-info-item">
            <div className="contact-icon">☎</div>
            <div>
              <h3>Contact Us</h3>
              <p>1234567890</p>
            </div>
          </div>

          <div className="contact-info-item">
            <div className="contact-icon">📍</div>
            <div>
              <h3>Our Location</h3>
              <p>StudentMart Online Support</p>
            </div>
          </div>

          <div className="contact-info-item">
            <div className="contact-icon">◷</div>
            <div>
              <h3>Support Hours</h3>
              <p>Mon – Sat: 9:00 AM – 5:00 PM</p>
            </div>
          </div>

          {/* SOCIAL MEDIA */}
          <div className="contact-socials">
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noreferrer"
            >
              f
            </a>
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
            >
              ◎
            </a>
            <a href="https://twitter.com/" target="_blank" rel="noreferrer">
              ♥
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
