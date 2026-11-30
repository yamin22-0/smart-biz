import { Link } from "react-router-dom";
import {
  BookText, PieChart, Boxes, ArrowLeftRight, ReceiptText, LayoutDashboard,
  Building2, Bell, CheckCircle2,
} from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const CORE_SERVICES = [
  { title: "Ledger & invoicing", body: "Record every sale, purchase and payment against a running balance per customer or supplier, and generate invoices in one tap.", Icon: BookText },
  { title: "Stock management", body: "Track quantity, cost and margin per product, with low-stock alerts and a full restock and price-change history.", Icon: Boxes },
  { title: "Order management", body: "Retailers order directly from a wholesaler's live catalog; the wholesaler accepts, dispatches and delivers, and the retailer confirms receipt.", Icon: ArrowLeftRight },
  { title: "Profit & loss reporting", body: "Cost and sale price meet automatically to show real margin — daily, weekly, or monthly — without a spreadsheet.", Icon: PieChart },
];

const PLANS = [
  { name: "Starter", price: "Free", tagline: "For a single shop finding its feet", features: ["Up to 50 products", "Ledger & invoicing", "1 branch"] },
  { name: "Growth", price: "KES 1,500/mo", tagline: "For a business trading with suppliers", features: ["Unlimited products", "Wholesaler ↔ retailer ordering", "Multi-branch support", "Priority support"], featured: true },
  { name: "Enterprise", price: "Talk to us", tagline: "For multi-branch operations at scale", features: ["Everything in Growth", "Custom roles & permissions", "Dedicated onboarding"] },
];

const STEPS = [
  { n: "1", title: "Pick a plan", body: "Start free, upgrade when you're ready to trade with suppliers." },
  { n: "2", title: "Set up your catalog", body: "Add products, opening stock and starting balances." },
  { n: "3", title: "Connect with trading partners", body: "Retailers find wholesalers in the directory and start ordering." },
];

const ADDONS = [
  { title: "Multi-branch support", body: "Run more than one shop or warehouse under a single business account.", Icon: Building2 },
  { title: "Notifications", body: "Get alerted on low stock, overdue debt, and order status changes.", Icon: Bell },
  { title: "Audit-ready history", body: "Every restock and price change is logged, so past reports stay accurate.", Icon: CheckCircle2 },
];

export default function Services() {
  return (
    <>
      <Navbar />

      <section className="section services-hero">
        <div className="wrap">
          <span className="eyebrow">what we offer</span>
          <h1 className="hero-title" style={{ marginTop: 14 }}>One platform, the whole trade cycle.</h1>
          <p className="hero-sub">
            From the first sale recorded on the till to the delivery truck pulling up at a retailer's door — Smart Biz
            covers the parts of running a business that used to live in separate notebooks.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <h2 className="section-heading">Core services</h2>
          <div className="feature-grid">
            {CORE_SERVICES.map((s) => (
              <div className="feature-card" key={s.title}>
                <span className="feature-icon" aria-hidden="true"><s.Icon size={18} strokeWidth={2} /></span>
                <h3>{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="section-heading">How you get started</h2>
          <div className="steps-row">
            {STEPS.map((s) => (
              <div className="steps-item" key={s.n}>
                <span className="steps-num">{s.n}</span>
                <h3>{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight pricing-section">
        <div className="wrap">
          <h2 className="section-heading">Plans</h2>
          <div className="pricing-grid">
            {PLANS.map((p) => (
              <div className={`pricing-card ${p.featured ? "featured" : ""}`} key={p.name}>
                {p.featured && <span className="pricing-badge">Most popular</span>}
                <h3>{p.name}</h3>
                <div className="pricing-amount">{p.price}</div>
                <p className="text-muted" style={{ marginBottom: 16 }}>{p.tagline}</p>
                <ul className="pricing-features">
                  {p.features.map((f) => <li key={f}>{f}</li>)}
                </ul>
                <Link to="/register" className={`btn ${p.featured ? "btn-primary" : "btn-secondary"} btn-block`} style={{ marginTop: 18 }}>
                  Get started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="section-heading">Included with every plan</h2>
          <div className="highlight-grid">
            {ADDONS.map((a) => (
              <div className="highlight-card" key={a.title}>
                <span className="highlight-icon" aria-hidden="true"><a.Icon size={20} strokeWidth={2} /></span>
                <div>
                  <h3>{a.title}</h3>
                  <p className="text-muted">{a.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <h2 className="section-heading">Built for both sides of the counter</h2>
          <div className="dual-grid">
            <div className="dual-card">
              <span className="eyebrow">for retailers</span>
              <h3 style={{ marginTop: 8 }}>Order without a phone call</h3>
              <p className="text-muted" style={{ marginTop: 8 }}>
                Browse a wholesaler's live catalog, place an order, and track it from accepted to delivered — no
                back-and-forth needed to confirm what's in stock.
              </p>
            </div>
            <div className="dual-card">
              <span className="eyebrow">for wholesalers</span>
              <h3 style={{ marginTop: 8 }}>Fulfil orders on your terms</h3>
              <p className="text-muted" style={{ marginTop: 8 }}>
                Accept or reject incoming orders, control dispatch and delivery status yourself, and keep your
                catalog and pricing exactly as you set it.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section cta-section">
        <div className="wrap cta-box">
          <div>
            <h2>Ready to see it running your numbers?</h2>
            <p className="text-muted" style={{ marginTop: 8 }}>Set up your first product list in under ten minutes.</p>
          </div>
          <Link to="/register" className="btn btn-primary">Get started free</Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
