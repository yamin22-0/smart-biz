import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import AppShell from "../components/AppShell.jsx";
import Badge from "../components/Badge.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import ProgressSteps from "../components/ProgressSteps.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";

const fmt = (n) => `KES ${Number(n || 0).toLocaleString()}`;
const STEPS = ["Basics", "Pricing", "Stock"];
const STATUS_MAP = { in_stock: "instock", low_stock: "lowstock", out_of_stock: "outofstock" };

export default function Inventory() {
  const { push } = useToast();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState({ name: "", category: "", sku: "", cost_price: "", sale_price: "", quantity: "", low_stock_threshold: "" });
  const [errors, setErrors] = useState({});
  const [repricing, setRepricing] = useState(null);
  const [repriceValue, setRepriceValue] = useState("");
  const [historyFor, setHistoryFor] = useState(null);
  const [history, setHistory] = useState({ price: [], stock: [] });

  const [restockTarget, setRestockTarget] = useState(null);
  const [restockMode, setRestockMode] = useState("quick");
  const [restockForm, setRestockForm] = useState({ qty: "20", newPrice: "", reason: "" });
  const [restockError, setRestockError] = useState("");
  const [restocking, setRestocking] = useState(false);

  async function loadProducts() {
    setLoading(true);
    try {
      const data = await api.get("/products?per_page=200");
      setProducts(data.items || []);
    } catch (err) {
      push(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadProducts(); }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const categories = ["All", ...new Set(products.map((p) => p.category).filter(Boolean))];

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (category === "All" || p.category === category) &&
          p.name.toLowerCase().includes(debouncedQuery.toLowerCase())
      ),
    [products, category, debouncedQuery]
  );

  const lowStockList = products.filter((p) => p.status !== "in_stock");
  const categoryBreakdown = categories
    .filter((c) => c !== "All")
    .map((c) => ({ name: c, count: products.filter((p) => p.category === c).length }));

  function toggleSelect(id) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function bulkRestock() {
    const ids = [...selected];
    setSelected([]);
    try {
      await Promise.all(ids.map((id) => api.post(`/products/${id}/restock`, { change_qty: 20, reason: "bulk restock" })));
      push(`Restocked ${ids.length} product(s) by 20 units`);
      loadProducts();
    } catch (err) {
      push(err.message);
    }
  }

  function openRestock(p) {
    setRestockTarget(p);
    setRestockMode("quick");
    setRestockForm({ qty: "20", newPrice: String(p.sale_price), reason: "" });
    setRestockError("");
  }

  async function submitRestock() {
    setRestockError("");
    const qty = Number(restockForm.qty);
    if (!qty || qty <= 0) {
      setRestockError("Enter a quantity greater than zero");
      return;
    }
    setRestocking(true);
    try {
      await api.post(`/products/${restockTarget.id}/restock`, {
        change_qty: qty,
        reason: restockMode === "detailed" ? (restockForm.reason || "restock + reprice") : "restock",
      });

      if (restockMode === "detailed") {
        const newPrice = Number(restockForm.newPrice);
        if (!newPrice || newPrice <= 0) {
          setRestockError("Enter a valid new price");
          setRestocking(false);
          return;
        }
        await api.post(`/products/${restockTarget.id}/reprice`, {
          new_price: newPrice,
          reason: restockForm.reason || "restock + reprice",
        });
      }

      push(
        restockMode === "detailed"
          ? `${restockTarget.name} restocked +${qty} and repriced to ${fmt(restockForm.newPrice)}`
          : `${restockTarget.name} restocked +${qty} unit(s)`
      );
      setRestockTarget(null);
      loadProducts();
    } catch (err) {
      setRestockError(err.message);
    } finally {
      setRestocking(false);
    }
  }

  function requestDelete(p) {
    setConfirmDelete(p);
  }

  function confirmDeleteNow() {
    const p = confirmDelete;
    setConfirmDelete(null);
    // Optimistic removal, real delete fires after the undo grace window unless cancelled.
    setProducts((prev) => prev.filter((x) => x.id !== p.id));
    let undone = false;
    push(`Deleted ${p.name}`, {
      actionLabel: "Undo",
      onAction: () => {
        undone = true;
        setProducts((prev) => [p, ...prev]);
      },
      duration: 5000,
    });
    setTimeout(async () => {
      if (undone) return;
      try {
        await api.del(`/products/${p.id}`);
      } catch (err) {
        push(err.message);
        loadProducts();
      }
    }, 5000);
  }

  function startReprice(p) {
    setRepricing(p.id);
    setRepriceValue(String(p.sale_price));
  }

  async function submitReprice(p) {
    try {
      await api.post(`/products/${p.id}/reprice`, { new_price: Number(repriceValue), reason: "manual reprice" });
      push(`${p.name} repriced to ${fmt(repriceValue)} — history kept for accurate past reports`);
      setRepricing(null);
      loadProducts();
    } catch (err) {
      push(err.message);
    }
  }

  async function viewHistory(p) {
    setHistoryFor(p);
    try {
      const [priceHist, stockHist] = await Promise.all([
        api.get(`/products/${p.id}/price-history`),
        api.get(`/products/${p.id}/stock-history`),
      ]);
      setHistory({ price: priceHist, stock: stockHist });
    } catch (err) {
      push(err.message);
    }
  }

  function validateStep() {
    const e = {};
    if (step === 0 && !draft.name.trim()) e.name = "Product name is required";
    if (step === 1) {
      if (!draft.cost_price || Number(draft.cost_price) <= 0) e.cost_price = "Enter a valid cost price";
      if (!draft.sale_price || Number(draft.sale_price) <= 0) e.sale_price = "Enter a valid sale price";
    }
    if (step === 2 && (draft.quantity === "" || Number(draft.quantity) < 0)) e.quantity = "Enter a starting quantity";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function nextStep() {
    if (!validateStep()) return;
    if (step < STEPS.length - 1) setStep(step + 1);
    else submitProduct();
  }

  async function submitProduct() {
    try {
      await api.post("/products", {
        name: draft.name,
        category: draft.category || undefined,
        sku: draft.sku || undefined,
        cost_price: Number(draft.cost_price),
        sale_price: Number(draft.sale_price),
        quantity: Number(draft.quantity),
        low_stock_threshold: Number(draft.low_stock_threshold) || 10,
      });
      push(`${draft.name} added to inventory`);
      setShowAdd(false);
      setStep(0);
      setDraft({ name: "", category: "", sku: "", cost_price: "", sale_price: "", quantity: "", low_stock_threshold: "" });
      loadProducts();
    } catch (err) {
      push(err.message);
    }
  }

  if (user && !["wholesaler", "admin"].includes(user.role)) {
    return <Navigate to="/orders" replace />;
  }

  return (
    <AppShell
      title="Inventory"
      subtitle={loading ? "Loading products…" : `${products.length} products across ${categories.length - 1} categories`}
      actions={
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
          + Add product
        </button>
      }
    >
      {/* Section 1: search / filter bar */}
      <section className="dash-section">
        <div className="inv-toolbar">
          <input
            className="inv-search"
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search products"
          />
          <div className="pill-select">
            {categories.map((c) => (
              <button key={c} className={category === c ? "active" : ""} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {selected.length > 0 && (
        <div className="bulk-bar">
          <span>{selected.length} selected</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setSelected([])}>Clear</button>
            <button className="btn btn-primary btn-sm" onClick={bulkRestock}>Restock +20 each</button>
          </div>
        </div>
      )}

      {/* Section 2: stock list / table */}
      <section className="dash-section">
        {loading ? (
          <div className="skel" style={{ height: 220 }} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={debouncedQuery ? "No products match your search" : "No products yet"}
            body={debouncedQuery ? "Try a different name or clear the filter." : "Add your first product to start tracking stock and margin."}
            actionLabel={debouncedQuery ? "Clear search" : "Add your first product"}
            onAction={() => (debouncedQuery ? setQuery("") : setShowAdd(true))}
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 32 }}></th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Cost</th>
                  <th>Price</th>
                  <th>Margin</th>
                  <th>Quantity</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const status = STATUS_MAP[p.status] || "instock";
                  return (
                    <tr key={p.id}>
                      <td>
                        <input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggleSelect(p.id)} aria-label={`Select ${p.name}`} />
                      </td>
                      <td><strong>{p.name}</strong></td>
                      <td className="text-muted">{p.category || "—"}</td>
                      <td className="num">{fmt(p.cost_price)}</td>
                      <td className="num">
                        {repricing === p.id ? (
                          <div style={{ display: "flex", gap: 4 }}>
                            <input
                              type="number"
                              autoFocus
                              style={{ width: 90 }}
                              value={repriceValue}
                              onChange={(e) => setRepriceValue(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && submitReprice(p)}
                            />
                            <button className="btn btn-primary btn-sm" onClick={() => submitReprice(p)}>Save</button>
                          </div>
                        ) : (
                          <button className="link-btn" onClick={() => startReprice(p)}>{fmt(p.sale_price)}</button>
                        )}
                      </td>
                      <td className="num text-profit">{fmt(p.margin)}</td>
                      <td className="num">{p.quantity}</td>
                      <td><Badge status={status} /></td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openRestock(p)}>Restock</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => viewHistory(p)}>History</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => requestDelete(p)} aria-label={`Delete ${p.name}`}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="dash-grid-2">
        {/* Section 3: low-stock section */}
        <section className="dash-section card">
          <div className="dash-section-head"><h2>Restock queue</h2></div>
          {lowStockList.length === 0 ? (
            <p className="text-muted">Nothing needs restocking right now.</p>
          ) : (
            <ul className="alert-list">
              {lowStockList.map((p) => (
                <li key={p.id}>
                  <div>
                    <strong>{p.name}</strong>
                    <span className="text-muted"> · {p.quantity} left, reorder at {p.low_stock_threshold}</span>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => openRestock(p)}>Restock +20</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Section 4: category breakdown */}
        <section className="dash-section card">
          <div className="dash-section-head"><h2>Category breakdown</h2></div>
          {categoryBreakdown.length === 0 ? (
            <p className="text-muted">Add a category to a product to see it here.</p>
          ) : (
            <ul className="rank-list">
              {categoryBreakdown.map((c) => (
                <li key={c.name}>
                  <span className="rank-name">{c.name}</span>
                  <span className="num text-muted">{c.count} product(s)</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Section 5: product activity / history */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Product activity{historyFor ? ` — ${historyFor.name}` : ""}</h2></div>
        {!historyFor ? (
          <p className="text-muted">Click "History" on any product to see its restock and price-change log here.</p>
        ) : (
          <>
            <p className="text-muted" style={{ fontSize: 13, marginBottom: 6 }}>Price changes</p>
            {history.price.length === 0 ? (
              <p className="text-muted">No price changes yet.</p>
            ) : (
              <ul className="alert-list">
                {history.price.map((h) => (
                  <li key={h.id}>
                    <span>{fmt(h.old_price)} → {fmt(h.new_price)}</span>
                    <span className="text-faint">{new Date(h.effective_date).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-muted" style={{ fontSize: 13, margin: "14px 0 6px" }}>Stock adjustments</p>
            {history.stock.length === 0 ? (
              <p className="text-muted">No stock adjustments yet.</p>
            ) : (
              <ul className="alert-list">
                {history.stock.map((h) => (
                  <li key={h.id}>
                    <span className={h.change_qty > 0 ? "text-profit" : "text-loss"}>{h.change_qty > 0 ? `+${h.change_qty}` : h.change_qty} ({h.reason || "adjustment"})</span>
                    <span className="text-faint">{new Date(h.created_at).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <ConfirmModal
        open={!!confirmDelete}
        title={`Delete ${confirmDelete?.name}?`}
        body="This removes the product from inventory. You'll have a few seconds to undo."
        confirmLabel="Delete product"
        onConfirm={confirmDeleteNow}
        onCancel={() => setConfirmDelete(null)}
      />

      {/* Restock modal — the two options requested: quick, or custom amount + reprice */}
      {restockTarget && (
        <div className="modal-overlay" onClick={() => setRestockTarget(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3>Restock {restockTarget.name}</h3>
            <p className="text-muted">Currently {restockTarget.quantity} unit(s) at {fmt(restockTarget.sale_price)} each.</p>

            <div className="restock-choice">
              <button type="button" className={`restock-choice-card ${restockMode === "quick" ? "active" : ""}`} onClick={() => setRestockMode("quick")}>
                <strong>Quick restock</strong>
                <span>Add 20 units automatically — price stays the same</span>
              </button>
              <button type="button" className={`restock-choice-card ${restockMode === "detailed" ? "active" : ""}`} onClick={() => setRestockMode("detailed")}>
                <strong>Custom amount + reprice</strong>
                <span>Choose exactly how much to add, and update the price</span>
              </button>
            </div>

            {restockError && <div className="form-banner-error" style={{ marginBottom: 14 }}>{restockError}</div>}

            <div className="form-stack">
              <div className="field">
                <label htmlFor="rs-qty">Quantity to add</label>
                <input
                  id="rs-qty"
                  type="number"
                  value={restockForm.qty}
                  onChange={(e) => setRestockForm({ ...restockForm, qty: e.target.value })}
                  disabled={restockMode === "quick"}
                />
                {restockMode === "quick" && <span className="field-hint">Switch to "Custom amount" to change this.</span>}
              </div>
              {restockMode === "detailed" && (
                <>
                  <div className="field">
                    <label htmlFor="rs-price">New sale price (KES)</label>
                    <input id="rs-price" type="number" value={restockForm.newPrice} onChange={(e) => setRestockForm({ ...restockForm, newPrice: e.target.value })} />
                    <span className="field-hint">Past sales keep the old price — this only applies going forward.</span>
                  </div>
                  <div className="field">
                    <label htmlFor="rs-reason">Reason (optional)</label>
                    <input id="rs-reason" value={restockForm.reason} onChange={(e) => setRestockForm({ ...restockForm, reason: e.target.value })} placeholder="e.g. Supplier price increase" />
                  </div>
                </>
              )}
            </div>

            <div className="modal-actions" style={{ marginTop: 20 }}>
              <button className="btn btn-secondary" onClick={() => setRestockTarget(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={submitRestock} disabled={restocking}>
                {restocking ? "Saving…" : "Confirm restock"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3>Add product</h3>
            <ProgressSteps steps={STEPS} current={step} />

            {step === 0 && (
              <div className="form-stack">
                <div className={`field ${errors.name ? "field-error" : ""}`}>
                  <label htmlFor="p-name">Product name</label>
                  <input id="p-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Rice 25kg" />
                  {errors.name && <span className="field-error-msg">{errors.name}</span>}
                </div>
                <div className="field">
                  <label htmlFor="p-cat">Category</label>
                  <input id="p-cat" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="e.g. Grains" />
                </div>
                <div className="field">
                  <label htmlFor="p-sku">SKU</label>
                  <input id="p-sku" value={draft.sku} onChange={(e) => setDraft({ ...draft, sku: e.target.value })} placeholder="Optional" />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="form-stack">
                <div className={`field ${errors.cost_price ? "field-error" : ""}`}>
                  <label htmlFor="p-cost">Cost price (KES)</label>
                  <input id="p-cost" type="number" value={draft.cost_price} onChange={(e) => setDraft({ ...draft, cost_price: e.target.value })} />
                  {errors.cost_price && <span className="field-error-msg">{errors.cost_price}</span>}
                </div>
                <div className={`field ${errors.sale_price ? "field-error" : ""}`}>
                  <label htmlFor="p-price">Sale price (KES)</label>
                  <input id="p-price" type="number" value={draft.sale_price} onChange={(e) => setDraft({ ...draft, sale_price: e.target.value })} />
                  {errors.sale_price && <span className="field-error-msg">{errors.sale_price}</span>}
                  <span className="field-hint">Margin updates automatically once both prices are set.</span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="form-stack">
                <div className={`field ${errors.quantity ? "field-error" : ""}`}>
                  <label htmlFor="p-qty">Starting quantity</label>
                  <input id="p-qty" type="number" value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: e.target.value })} />
                  {errors.quantity && <span className="field-error-msg">{errors.quantity}</span>}
                </div>
                <div className="field">
                  <label htmlFor="p-reorder">Reorder at</label>
                  <input id="p-reorder" type="number" value={draft.low_stock_threshold} onChange={(e) => setDraft({ ...draft, low_stock_threshold: e.target.value })} placeholder="10" />
                  <span className="field-hint">You'll get a low-stock alert once quantity drops to this level.</span>
                </div>
              </div>
            )}

            <div className="modal-actions" style={{ justifyContent: "space-between", marginTop: 24 }}>
              <button className="btn btn-secondary" onClick={() => (step === 0 ? setShowAdd(false) : setStep(step - 1))}>
                {step === 0 ? "Cancel" : "Back"}
              </button>
              <button className="btn btn-primary" onClick={nextStep}>
                {step === STEPS.length - 1 ? "Add product" : "Next"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
