import { Link } from "react-router-dom";

export default function SignIn() {
  const loginButtonStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    textDecoration: "none",
    padding: "0",
    minHeight: "60px",
    boxSizing: "border-box",
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 style={{ textAlign: "center", color: "#09615c" }}>StudentMart</h2>

        <h2 style={{ textAlign: "center" }}>Choose Your Login</h2>

        <p style={{ textAlign: "center" }}>
          Select your account type to continue.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "15px",
            marginTop: "30px",
          }}
        >
          <Link
            to="/student-login"
            className="btn-primary"
            style={loginButtonStyle}
          >
            Student Login
          </Link>

          <Link
            to="/admin-login"
            className="btn-primary"
            style={loginButtonStyle}
          >
            Admin Login
          </Link>
        </div>

        <p className="auth-footer">
          New student? <Link to="/register">Create Account</Link>
        </p>

        <p style={{ textAlign: "center", marginTop: "20px" }}>
          <Link to="/">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}
