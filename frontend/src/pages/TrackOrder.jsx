import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { PackageCheck } from "lucide-react";
import Badge from "../components/Badge.jsx";
import ProgressSteps from "../components/ProgressSteps.jsx";
import { api } from "../lib/api.js";

const fmt = (n) => `KES ${Number(n || 0).toLocaleString()}`;
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null);
const FLOW = ["pending", "approved", "in_transit", "delivered", "confirmed"];
const FLOW_LABELS = ["Pending", "Approved", "In transit", "Delivered", "Confirmed"];
const badgeStatus = (s) => (s === "in_transit" ? "intransit" : s);

export default function TrackOrder() {
  const { code } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/orders/track/${code}`)
      .then(setOrder)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [code]);

  return (
    <div className="track-page">
      <div className="track-card">
        <Link to="/" className="marketing-logo" style={{ marginBottom: 24 }}>
          <span className="marketing-logo-mark" aria-hidden="true" />
          Smart Biz
        </Link>

        {loading && <p className="text-muted">Looking up this order…</p>}

        {!loading && error && (
          <div className="empty-state">
            <strong>Order not found</strong>
            <p>That tracking code doesn't match any order. Double-check the link and try again.</p>
          </div>
        )}

        {!loading && order && (
          <>
            <div className="track-head">
              <span className="track-icon"><PackageCheck size={22} /></span>
              <div>
                <h1>Order #{order.id}</h1>
                <p className="text-muted">{order.wholesaler_name} → {order.retailer_name}</p>
              </div>
            </div>

            {FLOW.includes(order.status) ? (
              <ProgressSteps steps={FLOW_LABELS} current={FLOW.indexOf(order.status)} />
            ) : (
              <Badge status={badgeStatus(order.status)} />
            )}

            <div className="track-summary">
              <div><span className="text-muted">Total</span><strong>{fmt(order.total_amount)}</strong></div>
              <div><span className="text-muted">Payment</span><strong>{order.payment_status === "paid" ? "Paid" : "Unpaid"}</strong></div>
            </div>

            <ul className="order-journey" style={{ marginTop: 20 }}>
              <li><span>Ordered</span><span>{fmtDate(order.created_at)}</span></li>
              {order.approved_at && <li><span>Accepted</span><span>{fmtDate(order.approved_at)}</span></li>}
              {order.shipped_at && <li><span>Shipped</span><span>{fmtDate(order.shipped_at)}</span></li>}
              {order.delivered_at && <li><span>Delivered</span><span>{fmtDate(order.delivered_at)}</span></li>}
              {order.paid_at && <li><span>Paid</span><span>{fmtDate(order.paid_at)}</span></li>}
              {order.confirmed_at && <li><span>Confirmed</span><span>{fmtDate(order.confirmed_at)}</span></li>}
            </ul>

            {order.items?.length > 0 && (
              <div className="table-wrap" style={{ marginTop: 20 }}>
                <table>
                  <thead><tr><th>Product</th><th>Qty</th><th>Subtotal</th></tr></thead>
                  <tbody>
                    {order.items.map((it) => (
                      <tr key={it.id}><td>{it.product_name}</td><td className="num">{it.quantity}</td><td className="num">{fmt(it.subtotal)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
