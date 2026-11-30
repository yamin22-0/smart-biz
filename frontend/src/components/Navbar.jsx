import { Link, NavLink } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";

export default function Navbar() {
  const { theme, toggle } = useTheme();
  return (
    <header className="marketing-nav">
      <div className="wrap marketing-nav-inner">
        <Link to="/" className="marketing-logo">
          <span className="marketing-logo-mark" aria-hidden="true" />
          Smart Biz
        </Link>
        <nav className="marketing-nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
            Home
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => (isActive ? "active" : "")}>
            About
          </NavLink>
          <NavLink to="/services" className={({ isActive }) => (isActive ? "active" : "")}>
            Services
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => (isActive ? "active" : "")}>
            Contact
          </NavLink>
        </nav>
        <div className="marketing-nav-actions">
          <button className="btn btn-ghost btn-sm" onClick={toggle} aria-label="Toggle color theme">
            {theme === "light" ? "🌙" : "☀️"}
          </button>
          <Link to="/login" className="btn btn-secondary btn-sm">
            Log in
          </Link>
          <Link to="/register" className="btn btn-primary btn-sm">
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
