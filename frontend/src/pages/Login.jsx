import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { theme, toggle } = useTheme();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(role) {
    if (role === "retailer") {
      setEmail("aisha@dukastore.co.ke");
      setPassword("pass123");
    } else {
      setEmail("james@wholesalehub.co.ke");
      setPassword("pass123");
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-visual">
        <div className="auth-visual-overlay" />
        <img
          src="https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1200&q=80"
          alt="Shop owner reviewing stock in a small store"
        />
        <div className="auth-visual-copy">
          <span className="marketing-logo-mark" aria-hidden="true" />
          <h2>Run your business without the guesswork.</h2>
          <p>Ledger, stock, and orders — the paperwork your shop used to carry, now carrying itself.</p>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-panel-head">
          <Link to="/" className="marketing-logo">
            <span className="marketing-logo-mark" aria-hidden="true" />
            Smart Biz
          </Link>
          <button className="btn btn-ghost btn-sm icon-btn" onClick={toggle} aria-label="Toggle color theme">
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>

        <div className="auth-card">
          <h1>Welcome back</h1>
          <p className="text-muted">Log in to manage your ledger, stock, and orders.</p>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {error && <div className="form-banner form-banner-error">{error}</div>}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.ke" />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: "100%" }}>
              <LogIn size={16} /> {submitting ? "Logging in…" : "Log in"}
            </button>
          </form>

          <div className="demo-note">
            <strong>Try it instantly</strong>
            <div className="demo-note-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo("retailer")}>Fill retailer demo</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo("wholesaler")}>Fill wholesaler demo</button>
            </div>
          </div>

          <p className="auth-foot">Don't have an account? <Link to="/register">Register your business</Link></p>
        </div>
      </div>
    </div>
  );
}
