import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer-inner">
        <div>
          <div className="marketing-logo">
            <span className="marketing-logo-mark" aria-hidden="true" />
            Smart Biz
          </div>
          <p className="text-muted" style={{ marginTop: 10, maxWidth: 280 }}>
            Ledger, stock, orders and profit — the paperwork your shop used to carry, now carrying itself.
          </p>
        </div>
        <div>
          <strong>Product</strong>
          <ul>
            <li><Link to="/dashboard">Dashboard</Link></li>
            <li><Link to="/inventory">Inventory</Link></li>
            <li><Link to="/orders">Orders</Link></li>
            <li><Link to="/reports">Reports</Link></li>
          </ul>
        </div>
        <div>
          <strong>Company</strong>
          <ul>
            <li><Link to="/about">About</Link></li>
            <li><Link to="/services">Services</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="wrap">
        <p className="text-muted" style={{ fontSize: 12.5, paddingTop: 20, borderTop: "1px solid var(--border)" }}>
          © 2026 Smart Biz. Built for wholesalers and retailers across Kenya.
        </p>
      </div>
    </footer>
  );
}
