import { useState } from "react";
import { Mail, Phone, MapPin, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CHANNELS = [
  { title: "Email", value: "hello@smartbiz.app", Icon: Mail },
  { title: "Phone", value: "+254 700 000 000", Icon: Phone },
  { title: "Office", value: "Garissa, Kenya", Icon: MapPin },
  { title: "Live chat", value: "In-app, weekdays 8am–6pm", Icon: MessageCircle },
];

const FAQS = [
  { q: "How long does setup take?", a: "Most shops are recording their first sale within ten minutes of creating an account." },
  { q: "Can I switch between retailer and wholesaler?", a: "Each account has one role, but you can register a second account if your business does both." },
  { q: "Is my data visible to other businesses?", a: "No — every business only ever sees its own products, orders and ledger. Wholesaler catalogs are the only thing shared, and only when a retailer is placing an order." },
];

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Your name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!EMAIL_RE.test(form.email.trim())) e.email = "Enter a valid email address";
    if (!form.message.trim()) e.message = "Tell us a little about what you need";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setSent(true);
  }

  return (
    <>
      <Navbar />

      <section className="section contact-hero">
        <div className="wrap">
          <span className="eyebrow">get in touch</span>
          <h1 className="hero-title" style={{ marginTop: 14 }}>Talk to a real person, not a ticket queue.</h1>
          <p className="hero-sub">
            Whether you're piloting Smart Biz at one shop or rolling it out across branches, we're a message away.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <div className="highlight-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
            {CHANNELS.map((c) => (
              <div className="highlight-card" key={c.title}>
                <span className="highlight-icon" aria-hidden="true"><c.Icon size={20} strokeWidth={2} /></span>
                <div>
                  <h3>{c.title}</h3>
                  <p className="text-muted">{c.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap contact-grid">
          <div>
            <h2 className="section-heading">Send us a message</h2>
            {sent ? (
              <div className="card" style={{ padding: 28 }}>
                <h3 style={{ marginBottom: 8 }}>Thanks — message sent.</h3>
                <p className="text-muted">We'll get back to you within one business day.</p>
              </div>
            ) : (
              <form className="form-stack card" style={{ padding: 24 }} onSubmit={handleSubmit} noValidate>
                <div className={`field ${errors.name ? "field-error" : ""}`}>
                  <label htmlFor="c-name">Your name</label>
                  <input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
                  {errors.name && <span className="field-error-msg">{errors.name}</span>}
                </div>
                <div className={`field ${errors.email ? "field-error" : ""}`}>
                  <label htmlFor="c-email">Email</label>
                  <input id="c-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@business.com" />
                  {errors.email && <span className="field-error-msg">{errors.email}</span>}
                </div>
                <div className={`field ${errors.message ? "field-error" : ""}`}>
                  <label htmlFor="c-message">Message</label>
                  <textarea id="c-message" rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="What can we help with?" />
                  {errors.message && <span className="field-error-msg">{errors.message}</span>}
                </div>
                <button className="btn btn-primary" type="submit">Send message</button>
              </form>
            )}
          </div>

          <div className="hero-image-frame contact-image">
            <img
              src="https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=1000&q=80"
              alt="Small business owner working at a counter"
            />
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <h2 className="section-heading">Common questions</h2>
          <div className="faq-list">
            {FAQS.map((f) => (
              <div className="faq-item" key={f.q}>
                <h3>{f.q}</h3>
                <p className="text-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section cta-section">
        <div className="wrap cta-box">
          <div>
            <h2>Prefer to just dive in?</h2>
            <p className="text-muted" style={{ marginTop: 8 }}>Create an account and explore the dashboard for yourself.</p>
          </div>
          <Link to="/register" className="btn btn-primary">Get started free</Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
