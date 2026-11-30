import { useEffect, useMemo, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import Badge from "../components/Badge.jsx";
import ProgressSteps from "../components/ProgressSteps.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";

const fmt = (n) => `KES ${Number(n || 0).toLocaleString()}`;
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null);
const FLOW = ["pending", "approved", "in_transit", "delivered", "confirmed"];
const FLOW_LABELS = ["Pending", "Approved", "In transit", "Delivered", "Confirmed"];
const FILTERS = ["All", "pending", "approved", "in_transit", "delivered", "confirmed", "rejected", "cancelled"];
const badgeStatus = (s) => (s === "in_transit" ? "intransit" : s);

export default function Orders() {
  const { push } = useToast();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [openOrder, setOpenOrder] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [wholesalers, setWholesalers] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [form, setForm] = useState({ wholesaler_id: "", notes: "" });
  const [items, setItems] = useState([{ product_id: "", quantity: 1 }]);
  const [reassignOptions, setReassignOptions] = useState([]);
  const [paying, setPaying] = useState(false);

  async function loadOrders() {
    setLoading(true);
    try {
      const data = await api.get("/orders?per_page=200");
      setOrders(data.items || []);
    } catch (err) {
      push(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOrders(); }, []);

  const filtered = useMemo(
    () => orders.filter((o) => filter === "All" || o.status === filter),
    [orders, filter]
  );

  function partnerName(o) {
    return o.retailer_id === user?.id ? o.wholesaler_name : o.retailer_name;
  }

  async function setOrderStatus(order, status, successMsg) {
    try {
      const updated = await api.post(`/orders/${order.id}/status`, { status });
      setOpenOrder(updated);
      push(successMsg || `Order #${order.id} is now ${FLOW_LABELS[FLOW.indexOf(status)] || status}`);
      loadOrders();
    } catch (err) {
      push(err.message);
    }
  }

  async function payOrder(order) {
    setPaying(true);
    try {
      // A brief pause so the payment step feels like it's actually doing something.
      await new Promise((resolve) => setTimeout(resolve, 1100));
      const updated = await api.post(`/orders/${order.id}/pay`);
      setOpenOrder(updated);
      push(`Payment recorded for order #${order.id} (ref ${updated.payment_reference})`);
      loadOrders();
    } catch (err) {
      push(err.message);
    } finally {
      setPaying(false);
    }
  }

  async function rescheduleOrder(order, newDate) {
    try {
      const updated = await api.post(`/orders/${order.id}/reschedule`, { delivery_date: new Date(newDate).toISOString() });
      setOpenOrder(updated);
      push(`Order #${order.id} delivery date updated`);
      loadOrders();
    } catch (err) {
      push(err.message);
    }
  }

  async function openReassign(order) {
    try {
      const list = await api.get("/auth/businesses?role=wholesaler");
      setReassignOptions(list.filter((w) => w.id !== order.wholesaler_id));
    } catch (err) {
      push(err.message);
    }
  }

  async function reassignOrder(order, wholesalerId) {
    try {
      const updated = await api.post(`/orders/${order.id}/reassign`, { wholesaler_id: Number(wholesalerId) });
      setOpenOrder(updated);
      push(`Order #${order.id} reassigned`);
      loadOrders();
    } catch (err) {
      push(err.message);
    }
  }

  async function openCreateModal() {
    setShowCreate(true);
    try {
      const list = await api.get("/auth/businesses?role=wholesaler");
      setWholesalers(list.filter((w) => w.id !== user?.id));
    } catch (err) {
      push(err.message);
    }
  }

  async function pickWholesaler(id) {
    setForm({ ...form, wholesaler_id: id });
    setItems([{ product_id: "", quantity: 1 }]);
    if (!id) { setCatalog([]); return; }
    try {
      const products = await api.get(`/products/by-owner/${id}`);
      setCatalog(products);
    } catch (err) {
      push(err.message);
    }
  }

  function updateItem(idx, patch) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  async function createOrder() {
    const validItems = items.filter((it) => it.product_id).map((it) => ({ product_id: Number(it.product_id), quantity: Number(it.quantity) || 1 }));
    if (!form.wholesaler_id || validItems.length === 0) {
      push("Choose a wholesaler and at least one product.");
      return;
    }
    try {
      await api.post("/orders", { wholesaler_id: Number(form.wholesaler_id), items: validItems, notes: form.notes });
      push("Order placed.");
      setShowCreate(false);
      setForm({ wholesaler_id: "", notes: "" });
      setItems([{ product_id: "", quantity: 1 }]);
      loadOrders();
    } catch (err) {
      push(err.message);
    }
  }

  return (
    <AppShell
      title="Orders"
      subtitle="Orders you're buying, and orders others are placing with you."
      actions={user?.role === "retailer" ? (
        <button className="btn btn-primary btn-sm" onClick={openCreateModal}>+ Create order</button>
      ) : null}
    >
      {/* Section 1: status filters */}
      <section className="dash-section">
        <div className="filter-row">
          {FILTERS.map((f) => (
            <button key={f} className={`filter-chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>
              {f === "All" ? "All" : <Badge status={badgeStatus(f)} />}
            </button>
          ))}
        </div>
      </section>

      {/* Section 2: order list */}
      <section className="dash-section">
        {loading ? (
          <div className="skel" style={{ height: 220 }} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No orders here" body="Orders matching this filter will show up here." actionLabel="Clear filter" onAction={() => setFilter("All")} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Order</th><th>Trading partner</th><th>Total</th><th>Delivery</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td><strong>#{o.id}</strong></td>
                    <td>{partnerName(o)}</td>
                    <td className="num">{fmt(o.total_amount)}</td>
                    <td className="text-muted">{o.delivery_date ? new Date(o.delivery_date).toLocaleDateString() : "Not set"}</td>
                    <td><Badge status={badgeStatus(o.status)} /></td>
                    <td><button className="btn btn-ghost btn-sm" onClick={async () => { const full = await api.get(`/orders/${o.id}`); setOpenOrder(full); setReassignOptions([]); }}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 3: delivery tracking summary */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Delivery tracking</h2></div>
        {orders.filter((o) => o.status === "in_transit" || o.status === "approved").length === 0 ? (
          <p className="text-muted">Nothing on the road right now.</p>
        ) : (
          <ul className="alert-list">
            {orders.filter((o) => o.status === "in_transit" || o.status === "approved").map((o) => (
              <li key={o.id}>
                <button className="link-btn" onClick={async () => { const full = await api.get(`/orders/${o.id}`); setOpenOrder(full); setReassignOptions([]); }}>
                  #{o.id} — {partnerName(o)}
                </button>
                <Badge status={badgeStatus(o.status)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Section 4: order history */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Order history</h2></div>
        {orders.filter((o) => ["delivered", "confirmed", "cancelled", "rejected"].includes(o.status)).length === 0 ? (
          <p className="text-muted">Completed and cancelled orders will show up here.</p>
        ) : (
          <ul className="rank-list">
            {orders.filter((o) => ["delivered", "confirmed", "cancelled", "rejected"].includes(o.status)).map((o) => (
              <li key={o.id}>
                <button className="link-btn" onClick={async () => { const full = await api.get(`/orders/${o.id}`); setOpenOrder(full); setReassignOptions([]); }}>
                  #{o.id} — {partnerName(o)}
                </button>
                <Badge status={badgeStatus(o.status)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Order detail modal — actions are gated by role and current status */}
      {openOrder && (() => {
        const isWholesaler = user?.id === openOrder.wholesaler_id;
        const isRetailer = user?.id === openOrder.retailer_id;
        const isTerminal = ["cancelled", "rejected", "confirmed"].includes(openOrder.status);
        const showProgress = FLOW.includes(openOrder.status);

        return (
          <div className="modal-overlay" onClick={() => setOpenOrder(null)}>
            <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
              <h3>Order #{openOrder.id}</h3>
              <p>{partnerName(openOrder)} · {fmt(openOrder.total_amount)}</p>

              {openOrder.items?.length > 0 && (
                <div className="table-wrap" style={{ border: "none", marginBottom: 14 }}>
                  <table>
                    <thead><tr><th>Product</th><th>Qty</th><th>Subtotal</th></tr></thead>
                    <tbody>
                      {openOrder.items.map((it) => (
                        <tr key={it.id}><td>{it.product_name}</td><td className="num">{it.quantity}</td><td className="num">{fmt(it.subtotal)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {showProgress ? (
                <ProgressSteps steps={FLOW_LABELS} current={FLOW.indexOf(openOrder.status)} />
              ) : (
                <Badge status={badgeStatus(openOrder.status)} />
              )}

              {/* Role-aware status note — makes it clear whose turn it is */}
              {openOrder.status === "pending" && isRetailer && (
                <p className="order-flow-note">Waiting for {openOrder.wholesaler_name} to accept this order.</p>
              )}
              {openOrder.status === "approved" && isRetailer && (
                <p className="order-flow-note">Accepted — waiting for {openOrder.wholesaler_name} to dispatch it.</p>
              )}
              {openOrder.status === "in_transit" && isRetailer && (
                <p className="order-flow-note">On its way from {openOrder.wholesaler_name}.</p>
              )}
              {openOrder.status === "delivered" && isWholesaler && (
                <p className="order-flow-note">Delivered — waiting for {openOrder.retailer_name} to confirm receipt.</p>
              )}
              {openOrder.status === "confirmed" && (
                <p className="order-flow-note">Order complete — receipt confirmed by {openOrder.retailer_name}.</p>
              )}
              {openOrder.status === "rejected" && (
                <p className="order-flow-note">This order was rejected by {openOrder.wholesaler_name}.</p>
              )}
              {openOrder.status === "cancelled" && (
                <p className="order-flow-note">This order was cancelled by {openOrder.retailer_name}.</p>
              )}

              {/* Full journey — when it was ordered, accepted, shipped, delivered, paid, confirmed */}
              <ul className="order-journey">
                <li><span>Ordered</span><span>{fmtDate(openOrder.created_at)}</span></li>
                {openOrder.approved_at && <li><span>Accepted</span><span>{fmtDate(openOrder.approved_at)}</span></li>}
                {openOrder.shipped_at && <li><span>Shipped</span><span>{fmtDate(openOrder.shipped_at)}</span></li>}
                {openOrder.delivered_at && <li><span>Delivered</span><span>{fmtDate(openOrder.delivered_at)}</span></li>}
                {openOrder.paid_at && <li><span>Paid</span><span>{fmtDate(openOrder.paid_at)}</span></li>}
                {openOrder.confirmed_at && <li><span>Confirmed</span><span>{fmtDate(openOrder.confirmed_at)}</span></li>}
              </ul>

              {/* Payment — opens once the order has arrived */}
              {["delivered", "confirmed"].includes(openOrder.status) && (
                <div className="order-payment-row">
                  <span className="text-muted">Payment</span>
                  {openOrder.payment_status === "paid" ? (
                    <Badge status="paid">Paid · {openOrder.payment_reference}</Badge>
                  ) : isRetailer ? (
                    <button className="btn btn-primary btn-sm" onClick={() => payOrder(openOrder)} disabled={paying}>
                      {paying ? "Processing…" : `Pay ${fmt(openOrder.total_amount)}`}
                    </button>
                  ) : (
                    <Badge status="pending">Awaiting payment</Badge>
                  )}
                </div>
              )}

              {/* QR code — scans through to a public, no-login tracking page */}
              <div className="order-qr-row">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(`${window.location.origin}/track/${openOrder.tracking_code}`)}`}
                  alt="Scan to track this order"
                  width={90}
                  height={90}
                />
                <div>
                  <strong>Scan to track</strong>
                  <p className="text-muted">Anyone with this code can check the order's status without logging in.</p>
                </div>
              </div>

              {/* Wholesaler sets the delivery date once they've accepted */}
              {isWholesaler && ["approved", "in_transit"].includes(openOrder.status) && (
                <div className="form-stack" style={{ marginTop: 16 }}>
                  <div className="field">
                    <label>Delivery date</label>
                    <input type="date" defaultValue={openOrder.delivery_date ? openOrder.delivery_date.slice(0, 10) : ""} onChange={(e) => e.target.value && rescheduleOrder(openOrder, e.target.value)} />
                  </div>
                </div>
              )}

              {/* Retailer can reassign to a different wholesaler while it's still pending */}
              {isRetailer && openOrder.status === "pending" && (
                <div className="form-stack" style={{ marginTop: 16 }}>
                  <div className="field">
                    <label>Reassign to a different wholesaler</label>
                    <select defaultValue="" onFocus={() => openReassign(openOrder)} onChange={(e) => e.target.value && reassignOrder(openOrder, e.target.value)}>
                      <option value="">Choose a wholesaler…</option>
                      {reassignOptions.map((w) => <option key={w.id} value={w.id}>{w.business_name}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div className="modal-actions" style={{ justifyContent: "space-between", marginTop: 20 }}>
                <div>
                  {isWholesaler && openOrder.status === "pending" && (
                    <button className="btn btn-danger" onClick={() => setOrderStatus(openOrder, "rejected", `Order #${openOrder.id} rejected`)}>Reject</button>
                  )}
                  {isRetailer && openOrder.status === "pending" && (
                    <button className="btn btn-danger" onClick={() => setOrderStatus(openOrder, "cancelled", `Order #${openOrder.id} cancelled`)}>Cancel order</button>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-secondary" onClick={() => setOpenOrder(null)}>Close</button>
                  {isWholesaler && openOrder.status === "pending" && (
                    <button className="btn btn-primary" onClick={() => setOrderStatus(openOrder, "approved")}>Accept order</button>
                  )}
                  {isWholesaler && openOrder.status === "approved" && (
                    <button className="btn btn-primary" onClick={() => setOrderStatus(openOrder, "in_transit")}>Mark in transit</button>
                  )}
                  {isWholesaler && openOrder.status === "in_transit" && (
                    <button className="btn btn-primary" onClick={() => setOrderStatus(openOrder, "delivered")}>Mark delivered</button>
                  )}
                  {isRetailer && openOrder.status === "delivered" && (
                    <button className="btn btn-primary" onClick={() => setOrderStatus(openOrder, "confirmed", `Order #${openOrder.id} confirmed`)}>Confirm receipt</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Create order modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <h3>Create order</h3>
            <div className="form-stack">
              <div className="field">
                <label htmlFor="ord-wholesaler">Order from</label>
                <select id="ord-wholesaler" value={form.wholesaler_id} onChange={(e) => pickWholesaler(e.target.value)}>
                  <option value="">Select a wholesaler…</option>
                  {wholesalers.map((w) => <option key={w.id} value={w.id}>{w.business_name}</option>)}
                </select>
              </div>

              {items.map((it, idx) => (
                <div key={idx} style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8, alignItems: "end" }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Product</label>
                    <select value={it.product_id} onChange={(e) => updateItem(idx, { product_id: e.target.value })}>
                      <option value="">Select a product…</option>
                      {catalog.map((p) => <option key={p.id} value={p.id}>{p.name} — {fmt(p.sale_price)}</option>)}
                    </select>
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Qty</label>
                    <input type="number" min="1" value={it.quantity} onChange={(e) => updateItem(idx, { quantity: e.target.value })} />
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={items.length === 1}
                  >✕</button>
                </div>
              ))}
              <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => setItems((prev) => [...prev, { product_id: "", quantity: 1 }])}>
                + Add another item
              </button>

              <div className="field">
                <label htmlFor="ord-notes">Notes</label>
                <input id="ord-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" />
              </div>
            </div>
            <div className="modal-actions" style={{ marginTop: 20 }}>
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={createOrder}>Place order</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
