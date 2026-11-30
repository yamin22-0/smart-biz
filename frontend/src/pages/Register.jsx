import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Moon, Sun, Store, Warehouse, UserPlus } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const { theme, toggle } = useTheme();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", business_name: "", email: "", password: "", role: "retailer" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-visual">
        <div className="auth-visual-overlay" />
        <img
          src="https://images.unsplash.com/photo-1607082350899-7e105aa886ae?auto=format&fit=crop&w=1200&q=80"
          alt="Wholesale warehouse with stacked goods"
        />
        <div className="auth-visual-copy">
          <span className="marketing-logo-mark" aria-hidden="true" />
          <h2>Set up in minutes, not a Sunday afternoon.</h2>
          <p>Add your products, opening stock, and starting balances — then let the dashboard do the arithmetic.</p>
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
          <h1>Set up your business</h1>
          <p className="text-muted">Takes under two minutes — no card required.</p>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {error && <div className="form-banner form-banner-error">{error}</div>}

            <div className="role-choice">
              <label className={`role-option ${form.role === "retailer" ? "selected" : ""}`}>
                <input type="radio" name="role" checked={form.role === "retailer"} onChange={() => set("role", "retailer")} />
                <Store size={18} /> Retailer
              </label>
              <label className={`role-option ${form.role === "wholesaler" ? "selected" : ""}`}>
                <input type="radio" name="role" checked={form.role === "wholesaler"} onChange={() => set("role", "wholesaler")} />
                <Warehouse size={18} /> Wholesaler
              </label>
            </div>

            <div className="field">
              <label htmlFor="name">Your name</label>
              <input id="name" required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Aisha Njoroge" />
            </div>
            <div className="field">
              <label htmlFor="business_name">Business name</label>
              <input id="business_name" required value={form.business_name} onChange={(e) => set("business_name", e.target.value)} placeholder="Aisha's Duka" />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@business.co.ke" />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" required minLength={6} value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="At least 6 characters" />
              <span className="field-hint">Use at least 6 characters.</span>
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: "100%" }}>
              <UserPlus size={16} /> {submitting ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="auth-foot">Already have an account? <Link to="/login">Log in</Link></p>
        </div>
      </div>
    </div>
  );
}
