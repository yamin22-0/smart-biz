import { Compass, ShieldCheck, Wifi } from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const TEAM = [
  { name: "Binyamin Yamin", role: "Founder & Engineer", note: "Builds the platform end to end — frontend, backend and the pitch." },
  { name: "Amina Hassan", role: "Field Operations", note: "Onboards wholesalers and retailers, and shapes the product from the counter up." },
  { name: "Yusuf Noor", role: "Design Advisor", note: "Keeps the interface usable for owners who've never used business software before." },
];

const TIMELINE = [
  { year: "2025", text: "Started as a class project after watching a retailer lose a week of debt records to a torn notebook." },
  { year: "2026 Q1", text: "First pilot with three shops in Garissa, tracking ledger and stock only." },
  { year: "2026 Q2", text: "Added the wholesaler-retailer order flow after pilot shops asked to connect with their suppliers." },
  { year: "2026 Q3", text: "Profit & loss dashboard and low-stock alerts shipped; onboarding first paying businesses." },
];

const VALUES = [
  { title: "Built from the counter, not the boardroom", body: "Every feature traces back to something an actual shop owner asked for.", Icon: Compass },
  { title: "Numbers you can trust", body: "If Smart Biz shows a balance, it should match what's owed — no rounding, no guesswork.", Icon: ShieldCheck },
  { title: "Works on a bad connection", body: "Local businesses don't always have fast internet; the app is built to stay usable anyway.", Icon: Wifi },
];

export default function About() {
  return (
    <>
      <Navbar />

      <section className="section about-hero">
        <div className="wrap about-hero-grid">
          <div>
            <span className="eyebrow">about smart biz</span>
            <h1 className="hero-title" style={{ marginTop: 14 }}>Software for the business, not just the till.</h1>
            <p className="hero-sub">
              We build for the wholesaler counting stock by torchlight and the retailer who owes them for last week's
              delivery — two sides of the same trade that no notebook connects.
            </p>
          </div>
          <div className="hero-image-frame about-hero-image">
            <img
              src="https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1000&q=80"
              alt="Shop owner reviewing stock in a small store"
            />
          </div>
        </div>
      </section>

      <section className="section-tight problem">
        <div className="wrap problem-grid">
          <div>
            <h2>The gap we saw locally</h2>
            <p className="text-muted" style={{ marginTop: 12 }}>
              In Garissa and towns like it, most trade between wholesalers and retailers still runs on trust, phone
              calls and handwritten books. It works until it doesn't — a missing page, a disputed balance, a shelf
              nobody noticed had gone empty.
            </p>
          </div>
          <p className="text-muted">
            Smart Biz started as an answer to that specific gap: one system both sides of a trade can see, instead of
            two notebooks that never quite match.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="section-heading">Our team</h2>
          <div className="team-grid">
            {TEAM.map((t) => (
              <div className="team-card" key={t.name}>
                <div className="team-avatar">{t.name.split(" ").map((w) => w[0]).join("")}</div>
                <h3>{t.name}</h3>
                <span className="team-role">{t.role}</span>
                <p className="text-muted">{t.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <h2 className="section-heading">How we got here</h2>
          <ol className="timeline">
            {TIMELINE.map((t) => (
              <li key={t.year}>
                <span className="timeline-year">{t.year}</span>
                <span className="timeline-text">{t.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="section-heading">What we hold onto</h2>
          <div className="feature-grid">
            {VALUES.map((v) => (
              <div className="feature-card" key={v.title}>
                <span className="feature-icon" aria-hidden="true"><v.Icon size={18} strokeWidth={2} /></span>
                <h3>{v.title}</h3>
                <p className="text-muted">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <h2 className="section-heading">Built to stay usable</h2>
          <p className="text-muted" style={{ maxWidth: 640 }}>
            Every screen is built to load fast and work smoothly on modest hardware and slower connections — because
            that's exactly where it needs to run. Roles for retailers, wholesalers and admins keep each business
            seeing only its own numbers, with access secured behind every request.
          </p>
        </div>
      </section>

      <section className="section cta-section" id="contact">
        <div className="wrap cta-box">
          <div>
            <h2>Want to pilot Smart Biz at your shop?</h2>
            <p className="text-muted" style={{ marginTop: 8 }}>We're onboarding a handful of businesses this quarter.</p>
          </div>
          <a href="mailto:hello@smartbiz.app" className="btn btn-primary">Get in touch</a>
        </div>
      </section>

      <Footer />
    </>
  );
}
