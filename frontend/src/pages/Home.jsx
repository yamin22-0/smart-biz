import { Link } from "react-router-dom";
import {
  BookText, PieChart, Boxes, ArrowLeftRight, ReceiptText, LayoutDashboard,
  ClipboardList, PencilLine, Gauge, ShieldCheck, Smartphone, Zap,
} from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Badge from "../components/Badge.jsx";
import TrendChart from "../components/TrendChart.jsx";
import { revenueTrend } from "../data/mockData.js";

const FEATURES = [
  { title: "Online ledger", body: "Every sale, purchase and shilling of credit lands in one running balance per customer — no more torn debt books.", Icon: BookText },
  { title: "Profit & loss, done for you", body: "Cost and sale price meet automatically. See what you kept, not just what you sold.", Icon: PieChart },
  { title: "Stock that warns you first", body: "Reorder points, restock history and per-product margin, so you're never caught out of your best seller.", Icon: Boxes },
  { title: "Orders between real businesses", body: "Retailers order, wholesalers approve and fulfil, both sides track the same delivery in real time.", Icon: ArrowLeftRight },
  { title: "Invoicing in one tap", body: "Generate an invoice straight from a sale — it deducts stock and updates the ledger by itself.", Icon: ReceiptText },
  { title: "A dashboard that answers 'so what'", body: "Top sellers, slow movers, and who owes you money — the three questions every owner asks each morning.", Icon: LayoutDashboard },
];

const STEPS = [
  { n: "1", title: "Set up your shop", body: "Add your products, opening stock and starting balances — takes one sitting.", Icon: ClipboardList },
  { n: "2", title: "Record as you go", body: "Every sale, restock and payment gets logged where it happens, not written up later.", Icon: PencilLine },
  { n: "3", title: "Know your numbers", body: "Profit, debt and stock health update themselves — check the dashboard, not the drawer.", Icon: Gauge },
];

const HIGHLIGHTS = [
  { title: "Built for slow connections", body: "Every screen stays fast even on a patchy signal or an older phone.", Icon: Zap },
  { title: "Your business, your data", body: "Role-based access keeps every business seeing only its own numbers.", Icon: ShieldCheck },
  { title: "Works from any device", body: "Check the ledger from your phone at the counter, or a laptop in the back office.", Icon: Smartphone },
];

export default function Home() {
  return (
    <>
      <Navbar />

      <section className="section hero">
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow">for wholesalers &amp; retailers</span>
            <h1 className="hero-title">The ledger, the stock book, and the order pad — finally in one place.</h1>
            <p className="hero-sub">
              Smart Biz replaces the paper you carry between counter and warehouse with one system that tracks debt,
              stock and profit for you, and connects you directly to the businesses you trade with.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary">Get started free</Link>
              <a href="#how" className="btn btn-secondary">See how it works</a>
            </div>
            <div className="hero-proof">
              <span>500+ businesses</span>
              <span className="divider-dot" />
              <span>KES 2.1B tracked in ledgers</span>
            </div>
          </div>
          <div className="hero-visual card">
            <div className="hero-visual-head">
              <span>This month</span>
              <Badge status="profit">+14.7%</Badge>
            </div>
            <TrendChart data={revenueTrend} />
          </div>
        </div>
      </section>

      <section className="section-tight hero-image-section">
        <div className="wrap">
          <div className="hero-image-frame">
            <img
              src="https://images.unsplash.com/photo-1601598851547-4302969d0614?auto=format&fit=crop&w=1400&q=80"
              alt="Shop shelves stocked with packaged goods"
            />
          </div>
        </div>
      </section>

      <section className="section-tight problem">
        <div className="wrap problem-grid">
          <div>
            <h2>Paper books don't scale past one till.</h2>
            <p className="text-muted" style={{ marginTop: 12 }}>
              Most Kenyan wholesalers and retailers still run credit on a notebook, count stock by eye, and take
              orders over a phone call. It works, until a page goes missing, a shelf runs quietly dry, or a debtor
              disputes what they owe.
            </p>
          </div>
          <ul className="problem-list">
            <li>Debt tracked across three different notebooks, none of which agree</li>
            <li>Stock counted only when something has already run out</li>
            <li>Orders between shop and supplier settled by memory and trust</li>
          </ul>
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <h2 className="section-heading">How it works</h2>
          <div className="steps-row">
            {STEPS.map((s) => (
              <div className="steps-item" key={s.n}>
                <span className="steps-icon"><s.Icon size={18} strokeWidth={2} /></span>
                <span className="steps-num">{s.n}</span>
                <h3>{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight features-section">
        <div className="wrap">
          <h2 className="section-heading">Everything the counter and the warehouse need</h2>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <div className="feature-card" key={f.title}>
                <span className="feature-icon" aria-hidden="true"><f.Icon size={18} strokeWidth={2} /></span>
                <h3>{f.title}</h3>
                <p className="text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight highlight-section">
        <div className="wrap">
          <div className="highlight-grid">
            {HIGHLIGHTS.map((h) => (
              <div className="highlight-card" key={h.title}>
                <span className="highlight-icon" aria-hidden="true"><h.Icon size={20} strokeWidth={2} /></span>
                <div>
                  <h3>{h.title}</h3>
                  <p className="text-muted">{h.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section testimonial-section">
        <div className="wrap">
          <h2 className="section-heading">Trusted at the counter</h2>
          <div className="testimonial-grid">
            <blockquote className="testimonial">
              <p>"I used to close the shop for an hour every Sunday just to add up the week's debt book. Now I check it between customers."</p>
              <footer>Fatuma A. — Retailer, Garissa</footer>
            </blockquote>
            <blockquote className="testimonial">
              <p>"My retailers place orders themselves now. I approve from my phone before I've even opened the warehouse."</p>
              <footer>Yusuf M. — Wholesaler, Eastleigh</footer>
            </blockquote>
            <blockquote className="testimonial">
              <p>"The low-stock alert alone paid for the subscription — I stopped running out of my best-selling flour."</p>
              <footer>Hodan I. — Retailer, Wajir</footer>
            </blockquote>
          </div>
        </div>
      </section>

      <section className="section-tight stats-section">
        <div className="wrap stats-grid">
          <div><strong>500+</strong><span>businesses on Smart Biz</span></div>
          <div><strong>KES 2.1B</strong><span>moved through ledgers to date</span></div>
          <div><strong>38%</strong><span>average drop in stockouts</span></div>
          <div><strong>4.8/5</strong><span>average owner rating</span></div>
        </div>
      </section>

      <section className="section cta-section">
        <div className="wrap cta-box">
          <div>
            <h2>Put the notebook down.</h2>
            <p className="text-muted" style={{ marginTop: 8 }}>Set up your first product list in under ten minutes.</p>
          </div>
          <Link to="/register" className="btn btn-primary">Get started free</Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
